#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const DEFAULT_API_BASE = "http://127.0.0.1:1234/v1";
const DEFAULT_TASKS = "data/public_dev/tasks.sample.jsonl";
const DEFAULT_MODELS = ["qwen3.5-27b@4bit", "qwen3.5-27b@6bit", "qwen3.5-35b-a3b@4bit"];
const MAX_STEPS = 4;

function parseArgs(argv) {
  const args = {
    apiBase: DEFAULT_API_BASE,
    tasks: DEFAULT_TASKS,
    outDir: "results/runs",
    models: [...DEFAULT_MODELS],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--api-base") args.apiBase = argv[++i];
    else if (arg === "--tasks") args.tasks = argv[++i];
    else if (arg === "--out-dir") args.outDir = argv[++i];
    else if (arg === "--models") args.models = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
  }
  return args;
}

function loadTasks(filePath) {
  return fs.readFileSync(filePath, "utf8")
    .trim()
    .split(/\n+/)
    .map((line) => JSON.parse(line));
}

function normalizeText(value) {
  return String(value ?? "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/[“”"'\s、，,。；;：:（）()《》\[\]{}]/g, "")
    .trim()
    .toLowerCase();
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/```json\s*([\s\S]*?)```/i) || text.match(/```\s*([\s\S]*?)```/i);
    if (match) {
      try {
        return JSON.parse(match[1]);
      } catch {
        return null;
      }
    }
    const braceStart = text.indexOf("{");
    const braceEnd = text.lastIndexOf("}");
    if (braceStart !== -1 && braceEnd !== -1 && braceEnd > braceStart) {
      try {
        return JSON.parse(text.slice(braceStart, braceEnd + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function tokenize(value) {
  const text = normalizeText(value);
  const parts = text.split(/[^a-z0-9\u4e00-\u9fff]+/).filter(Boolean);
  const tokens = new Set();

  for (const part of parts) {
    if (/^[\u4e00-\u9fff]+$/.test(part)) {
      for (let size = 2; size <= 4; size += 1) {
        for (let i = 0; i <= part.length - size; i += 1) {
          tokens.add(part.slice(i, i + size));
        }
      }
    } else if (part.length >= 2) {
      tokens.add(part);
    }
  }

  return [...tokens];
}

function collectContextText(context) {
  if (!context || typeof context !== "object") return "";
  if (Array.isArray(context.records)) {
    return context.records.map((r) => r.content).join("\n");
  }
  if (Array.isArray(context.sections)) {
    return context.sections.map((s) => `[${s.section_type}] ${s.content}`).join("\n");
  }
  return JSON.stringify(context, null, 2);
}

function keywordScore(query, content) {
  const q = normalizeText(query);
  const c = normalizeText(content);
  if (!q) return 0;
  let score = 0;
  for (const token of q.split(/[^a-z0-9\u4e00-\u9fff]+/).filter(Boolean)) {
    if (c.includes(token)) score += 1;
  }
  return score;
}

function runTool(task, toolName, toolInput, scratchpad) {
  const context = task.context || {};
  if (toolName === "retrieve_context") {
    const items = Array.isArray(context.records) ? context.records : Array.isArray(context.sections) ? context.sections : [];
    const ranked = [...items].sort((a, b) => keywordScore(toolInput?.query || "", b.content || "") - keywordScore(toolInput?.query || "", a.content || ""));
    const selected = ranked.slice(0, Math.min(3, ranked.length)).map((item) => item.content);
    return selected.join("\n");
  }

  if (toolName === "query_data") {
    return collectContextText(context);
  }

  if (toolName === "format_json") {
    const expected = task.expected_output && typeof task.expected_output === "object" ? task.expected_output : null;
    if (typeof toolInput?.draft === "string") {
      const parsed = safeJsonParse(toolInput.draft);
      if (parsed) return JSON.stringify(parsed, null, 2);
    }
    if (toolInput?.draft && typeof toolInput.draft === "object") {
      return JSON.stringify(toolInput.draft, null, 2);
    }
    if (expected) {
      const skeleton = {};
      for (const key of Object.keys(expected)) {
        if (scratchpad.lastStructured?.[key] != null) {
          skeleton[key] = scratchpad.lastStructured[key];
        } else if (Array.isArray(expected[key])) {
          skeleton[key] = [];
        } else {
          skeleton[key] = "";
        }
      }
      scratchpad.lastStructured = skeleton;
      return JSON.stringify(skeleton, null, 2);
    }
    return JSON.stringify(toolInput?.draft ?? scratchpad.lastAnswer ?? {}, null, 2);
  }

  if (toolName === "submit_answer") {
    return toolInput?.answer ?? scratchpad.lastAnswer ?? "";
  }

  throw new Error(`Unsupported tool: ${toolName}`);
}

function scoreArray(expected, actual) {
  const actualList = Array.isArray(actual) ? actual : typeof actual === "string" ? actual.split(/\n+/).map((s) => s.trim()).filter(Boolean) : [];
  const hits = expected.filter((target) =>
    actualList.some((item) => {
      const a = normalizeText(item);
      const b = normalizeText(target);
      return a.includes(b) || b.includes(a);
    })
  );
  return {
    matched: hits.length,
    expected: expected.length,
    score: expected.length ? hits.length / expected.length : 0,
  };
}

function keywordCoverage(expected, actual) {
  const expectedTokens = [...new Set(tokenize(expected))];
  const actualText = normalizeText(actual);
  if (!expectedTokens.length) return 0;
  const matched = expectedTokens.filter((token) => actualText.includes(token));
  return matched.length / expectedTokens.length;
}

function scoreSemanticText(expected, actual) {
  const a = normalizeText(actual);
  const b = normalizeText(expected);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const forward = keywordCoverage(expected, actual);
  const reverse = keywordCoverage(actual, expected);
  return Math.max(forward, reverse);
}

function scoreRubricArray(expected, actual) {
  const actualList = Array.isArray(actual)
    ? actual
    : typeof actual === "string"
      ? actual.split(/\n+|[;；]/).map((s) => s.trim()).filter(Boolean)
      : [];
  const hits = expected.filter((target) =>
    actualList.some((item) => scoreSemanticText(target, item) >= 0.45)
  );
  return {
    matched: hits.length,
    expected: expected.length,
    score: expected.length ? hits.length / expected.length : 0,
  };
}

function scoreObject(expected, actual) {
  const actualObj = typeof actual === "string" ? safeJsonParse(actual) : actual;
  if (!actualObj || typeof actualObj !== "object") {
    return { score: 0, matchedKeys: 0, expectedKeys: Object.keys(expected).length, parseable: false };
  }
  let matchedKeys = 0;
  const expectedKeys = Object.keys(expected).length;
  for (const [key, value] of Object.entries(expected)) {
    if (!(key in actualObj)) continue;
    if (Array.isArray(value)) {
      if (scoreArray(value, actualObj[key]).score >= 0.75) matchedKeys += 1;
    } else {
      const a = normalizeText(actualObj[key]);
      const b = normalizeText(value);
      if (a.includes(b) || b.includes(a)) matchedKeys += 1;
    }
  }
  return { score: expectedKeys ? matchedKeys / expectedKeys : 0, matchedKeys, expectedKeys, parseable: true };
}

function scoreObjectWithSpec(expected, actual, scoringSpec = {}) {
  const actualObj = typeof actual === "string" ? safeJsonParse(actual) : actual;
  if (!actualObj || typeof actualObj !== "object") {
    return { score: 0, matchedKeys: 0, expectedKeys: Object.keys(expected).length, parseable: false };
  }
  let matchedKeys = 0;
  const expectedKeys = Object.keys(expected).length;
  const acceptedAnswers = scoringSpec.accepted_answers || {};

  for (const [key, value] of Object.entries(expected)) {
    if (!(key in actualObj)) continue;
    if (Array.isArray(value)) {
      if (scoreArray(value, actualObj[key]).score >= 0.75) matchedKeys += 1;
      continue;
    }

    const candidates = [value, ...(Array.isArray(acceptedAnswers[key]) ? acceptedAnswers[key] : [])];
    const best = Math.max(...candidates.map((candidate) => scoreSemanticText(candidate, actualObj[key])));
    if (best >= 0.6) matchedKeys += 1;
  }

  return { score: expectedKeys ? matchedKeys / expectedKeys : 0, matchedKeys, expectedKeys, parseable: true };
}

function scoreTask(task, finalAnswer) {
  const expected = task.expected_output;
  const scoringSpec = task.scoring_spec || {};
  const scoringType = scoringSpec.scoring_type || "semantic_match";
  const threshold =
    scoringSpec.threshold ??
    (scoringType === "semantic_match" ? 0.6 :
      scoringType === "rubric_based" ? 0.66 :
      0.75);

  if (Array.isArray(expected)) {
    const detail = scoringType === "rubric_based"
      ? scoreRubricArray(expected, finalAnswer)
      : scoreArray(expected, finalAnswer);
    return { task_success: detail.score >= threshold, answer_quality: detail.score, detail, scoring_type: scoringType };
  }

  if (expected && typeof expected === "object") {
    const detail = scoreObjectWithSpec(expected, finalAnswer, scoringSpec);
    return { task_success: detail.score >= threshold, answer_quality: detail.score, detail, scoring_type: scoringType };
  }

  const answer = typeof finalAnswer === "string" ? finalAnswer : JSON.stringify(finalAnswer);
  const candidates = [expected, ...(Array.isArray(scoringSpec.accepted_answers) ? scoringSpec.accepted_answers : [])];
  const quality = Math.max(...candidates.map((candidate) => scoreSemanticText(candidate, answer)));
  return {
    task_success: quality >= threshold,
    answer_quality: quality,
    detail: { expected, actual: answer },
    scoring_type: scoringType,
  };
}

function buildSystemPrompt(task) {
  const nonSubmitTools = task.available_tools.filter((tool) => tool !== "submit_answer");
  return [
    "你是 LocalDB-AgentBench 的本地数据库 agent。",
    "你的工作是在受控工具环境中完成任务。",
    "你必须只输出 JSON，不要输出解释。",
    "合法格式只有两种：",
    '{"action":"use_tool","tool_name":"工具名","tool_input":{"query":"...或其他字段"}}',
    '{"action":"final_answer","answer":"最终答案或对象"}',
    `当前任务允许工具: ${task.available_tools.join(", ")}`,
    nonSubmitTools.length
      ? `在给出 final_answer 之前，优先至少使用一次这些工具之一: ${nonSubmitTools.join(", ")}。`
      : "如果已经有足够信息，直接输出 final_answer。",
    "当任务要求 JSON 或结构化结果时，尽量先使用相关工具再输出最终答案。",
    "不要编造 context 中不存在的事实。",
  ].join("\n");
}

function buildUserPrompt(task, history) {
  return [
    `任务类型: ${task.task_family}`,
    `场景: ${task.scenario}`,
    `任务指令: ${task.instruction}`,
    `上下文:\n${JSON.stringify(task.context, null, 2)}`,
    history.length ? `历史工具调用:\n${history.join("\n")}` : "历史工具调用: 无",
    "请输出下一步 JSON。",
  ].join("\n\n");
}

async function chatCompletion(apiBase, model, messages) {
  const res = await fetch(`${apiBase}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages,
    }),
  });
  if (!res.ok) {
    throw new Error(`Chat completion failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function runTask(apiBase, model, task) {
  const start = Date.now();
  const trace = [];
  const history = [];
  const scratchpad = { lastAnswer: null };
  let finalAnswer = null;
  let failureTag = "";

  for (let step = 0; step < MAX_STEPS; step += 1) {
    const raw = await chatCompletion(apiBase, model, [
      { role: "system", content: buildSystemPrompt(task) },
      { role: "user", content: buildUserPrompt(task, history) },
    ]);
    const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    const action = safeJsonParse(cleaned);
    if (!action || typeof action !== "object") {
      failureTag = "format_error";
      finalAnswer = cleaned;
      break;
    }

    if (action.action === "final_answer") {
      finalAnswer = action.answer;
      trace.push({ step, type: "final_answer", raw: cleaned });
      break;
    }

    if (action.action === "use_tool") {
      if (!task.available_tools.includes(action.tool_name)) {
        failureTag = "tool_error";
        trace.push({ step, type: "invalid_tool", raw: cleaned });
        break;
      }
      const toolOutput = runTool(task, action.tool_name, action.tool_input || {}, scratchpad);
      trace.push({
        step,
        type: "tool_call",
        tool_name: action.tool_name,
        tool_input: action.tool_input || {},
        tool_output: toolOutput,
      });
      history.push(JSON.stringify({
        tool_name: action.tool_name,
        tool_input: action.tool_input || {},
        tool_output: toolOutput,
      }, null, 2));
      scratchpad.lastAnswer = toolOutput;
      continue;
    }

    failureTag = "format_error";
    finalAnswer = cleaned;
    break;
  }

  if (finalAnswer == null) {
    failureTag ||= "incomplete_answer";
    finalAnswer = "";
  }

  const score = scoreTask(task, finalAnswer);
  if (!score.task_success && !failureTag) {
    failureTag = score.answer_quality === 0 ? "hallucinated_fact" : "missing_key_fact";
  }

  return {
    run_id: `${model}-${task.task_id}-${Date.now()}`,
    model_name: model,
    agent_setup: "localdb-agent-v0",
    task_id: task.task_id,
    final_answer: finalAnswer,
    tool_trace: trace,
    success: score.task_success,
    score,
    latency_ms: Date.now() - start,
    tool_calls: trace.filter((item) => item.type === "tool_call").length,
    failure_tag: failureTag,
  };
}

function summarizeResults(taskMap, results, model) {
  const families = new Map();
  let successCount = 0;
  let totalQuality = 0;
  let totalToolCalls = 0;
  let totalLatency = 0;
  const failures = {};

  for (const result of results) {
    const family = taskMap.get(result.task_id)?.task_family || "unknown";
    const bucket = families.get(family) || { count: 0, success: 0, quality: 0, toolCalls: 0, latency: 0 };
    bucket.count += 1;
    bucket.success += result.success ? 1 : 0;
    bucket.quality += result.score.answer_quality;
    bucket.toolCalls += result.tool_calls;
    bucket.latency += result.latency_ms;
    families.set(family, bucket);

    successCount += result.success ? 1 : 0;
    totalQuality += result.score.answer_quality;
    totalToolCalls += result.tool_calls;
    totalLatency += result.latency_ms;
    if (result.failure_tag) failures[result.failure_tag] = (failures[result.failure_tag] || 0) + 1;
  }

  return {
    model_name: model,
    agent_setup: "localdb-agent-v0",
    tasks_run: results.length,
    overall_success_rate: results.length ? successCount / results.length : 0,
    avg_answer_quality: results.length ? totalQuality / results.length : 0,
    avg_tool_calls: results.length ? totalToolCalls / results.length : 0,
    avg_latency_ms: results.length ? totalLatency / results.length : 0,
    per_task_family: Object.fromEntries(
      [...families.entries()].map(([family, bucket]) => [
        family,
        {
          success_rate: bucket.count ? bucket.success / bucket.count : 0,
          quality_score: bucket.count ? bucket.quality / bucket.count : 0,
          avg_tool_calls: bucket.count ? bucket.toolCalls / bucket.count : 0,
          avg_latency_ms: bucket.count ? bucket.latency / bucket.count : 0,
        },
      ])
    ),
    failures,
    tasks_with_tool_use: results.filter((result) => result.tool_calls > 0).length,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const tasks = loadTasks(args.tasks);
  const taskMap = new Map(tasks.map((task) => [task.task_id, task]));
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  fs.mkdirSync(args.outDir, { recursive: true });

  for (const model of args.models) {
    const results = [];
    for (const task of tasks) {
      console.log(`[${model}] running ${task.task_id}`);
      const result = await runTask(args.apiBase, model, task);
      results.push(result);
    }
    const summary = summarizeResults(taskMap, results, model);
    const fileName = `${timestamp}-${model.replace(/[^a-zA-Z0-9._-]/g, "_")}.json`;
    fs.writeFileSync(path.join(args.outDir, fileName), JSON.stringify({ summary, results }, null, 2));
    console.log(`[${model}] summary`, summary);
    console.log(`[${model}] wrote ${path.join(args.outDir, fileName)}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
