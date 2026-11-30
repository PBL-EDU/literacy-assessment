import type { AssessmentSettings, FrameworkDefinition, FrameworkRef, TargetRef, TargetSource } from "./types";
import { chatJson } from "./ai";

export interface ProjectDesignBrief {
  title: string;
  studentWishes: string;
  teacherIntent: string;
  ageOrGrade: string;
  duration: string;
  focusDirections: string;
  materials: string;
  desiredOutcome: string;
}

export interface DesignTarget {
  frameworkId: string;
  source?: TargetSource;
  goalId: string;
  title: string;
  path: string;
  expectedLevel?: string;
  expectedText: string;
  rationale: string;
  role: "primary" | "supplementary";
}

export interface DesignActivity {
  title: string;
  type: "课堂" | "行动" | "其他";
  date: string;
  duration: string;
  goalIds: string[];
  flow: string[];
  teacherMoves: string[];
  studentTasks: string[];
  materials: string[];
  observationFocus: string[];
  evidencePlan: string[];
  differentiation: string[];
  risks: string[];
}

export interface ProjectDesignDraft {
  title: string;
  type: "项目" | "课程" | "其他";
  source: string;
  drivingQuestion: string;
  targets: DesignTarget[];
  outcomes: string;
  duration: string;
  assessmentPlan: string;
  observationPlan: string;
  activities: DesignActivity[];
  warnings: string[];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string") return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return [];
}

function targetKey(target: Pick<DesignTarget, "frameworkId" | "goalId" | "source">): string {
  return `${target.source ?? "tenant"}::${target.frameworkId}::${target.goalId}`;
}

function frameworkSource(framework: FrameworkDefinition): TargetSource {
  const source = framework.source ?? "tenant";
  return source === "personal" ? "personal" : source === "team" ? "team" : "tenant";
}

export function designTargetKey(target: Pick<DesignTarget, "frameworkId" | "goalId" | "source">): string {
  return targetKey(target);
}

function targetLabel(target: DesignTarget): string {
  const expected = (target.expectedText || target.expectedLevel || "未设置").replace(/[；;]/g, "，");
  return `${target.goalId} ${target.title}（预期成果：${expected}）`;
}

export function targetRefFromDesign(target: DesignTarget): TargetRef {
  return {
    kind: "framework",
    source: target.source ?? "tenant",
    frameworkId: target.frameworkId,
    frameworkName: "",
    frameworkVersion: "",
    goalId: target.goalId,
    path: target.path || target.title,
    title: target.title,
    expectedLevel: target.expectedLevel,
  };
}

export function frameworkCatalog(frameworks: FrameworkDefinition[]): string {
  const lines: string[] = [];
  for (const framework of frameworks) {
    if (framework.errors.length) continue;
    lines.push(
      `## ${framework.name}（framework_id=${framework.id}，source=${frameworkSource(framework)}，version=${framework.version}）`,
    );
    for (const goal of framework.goals) {
      const levels = Object.entries(goal.levels)
        .map(([key, value]) => `${key}=${value}`)
        .join("；");
      lines.push(`- ${goal.id} | ${goal.title} | 路径：${goal.path || goal.title} | ${levels}`);
    }
  }
  return lines.join("\n") || "（当前没有可用框架）";
}

function normalizeTargets(raw: unknown, frameworks: FrameworkDefinition[]): { targets: DesignTarget[]; warnings: string[] } {
  const warnings: string[] = [];
  const targets: DesignTarget[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const record = asRecord(item);
    const frameworkId = asString(record.frameworkId);
    const goalId = asString(record.goalId);
    if (!frameworkId || !goalId) {
      warnings.push(`跳过无效目标：${goalId || "缺少目标 ID"}`);
      continue;
    }
    const framework = frameworks.find((item) => item.id === frameworkId);
    const goal = framework?.goals.find((item) => item.id === goalId);
    if (!framework || !goal) {
      warnings.push(`框架中找不到目标：${frameworkId}/${goalId}`);
      continue;
    }
    const expectedLevel = asString(record.expectedLevel);
    const validLevel = framework.levels.some((level) => level.key === expectedLevel) ? expectedLevel : undefined;
    targets.push({
      frameworkId,
      source: frameworkSource(framework),
      goalId,
      title: goal.title,
      path: goal.path || goal.title,
      expectedLevel: validLevel,
      expectedText: validLevel ? goal.levels[validLevel] ?? "" : "",
      rationale: asString(record.rationale),
      role: record.role === "supplementary" ? "supplementary" : "primary",
    });
  }
  if (!targets.length) warnings.push("AI 没有返回可用目标，请手动补充目标。");
  return { targets, warnings };
}

function normalizeActivities(raw: unknown, targets: DesignTarget[]): DesignActivity[] {
  const allowedGoalIds = new Set(targets.map((target) => target.goalId));
  const activities: DesignActivity[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const record = asRecord(item);
    const title = asString(record.title);
    if (!title) continue;
    const typeRaw = asString(record.type);
    const type = typeRaw === "行动" || typeRaw === "其他" ? typeRaw : "课堂";
    const goalIds = asStringArray(record.goalIds ?? record.goals).filter((id) => allowedGoalIds.has(id));
    activities.push({
      title,
      type,
      date: asString(record.date),
      duration: asString(record.duration),
      goalIds: (goalIds.length ? goalIds : targets[0] ? [targets[0].goalId] : []).slice(0, 2),
      flow: asStringArray(record.flow),
      teacherMoves: asStringArray(record.teacherMoves),
      studentTasks: asStringArray(record.studentTasks),
      materials: asStringArray(record.materials),
      observationFocus: asStringArray(record.observationFocus),
      evidencePlan: asStringArray(record.evidencePlan),
      differentiation: asStringArray(record.differentiation),
      risks: asStringArray(record.risks),
    });
  }
  return activities.slice(0, 8);
}

function normalizeDraft(raw: unknown, frameworks: FrameworkDefinition[], brief: ProjectDesignBrief): ProjectDesignDraft {
  const root = asRecord(raw);
  const project = asRecord(root.project);
  const targetResult = normalizeTargets(project.targets, frameworks);
  const typeRaw = asString(project.type);
  const type = typeRaw === "课程" || typeRaw === "其他" ? typeRaw : "项目";
  const activities = normalizeActivities(root.activities, targetResult.targets);
  return {
    title: asString(project.title, brief.title || "未命名项目"),
    type,
    source: asString(project.source, brief.studentWishes || brief.teacherIntent),
    drivingQuestion: asString(project.drivingQuestion),
    targets: targetResult.targets,
    outcomes: asString(project.outcomes),
    duration: asString(project.duration),
    assessmentPlan: asString(project.assessmentPlan),
    observationPlan: asString(root.observationPlan ?? project.observationPlan),
    activities: activities.length
      ? activities
      : [
          {
            title: "第一次行动",
            type: "课堂",
            date: "",
            duration: "",
            goalIds: targetResult.targets[0] ? [targetResult.targets[0].goalId] : [],
            flow: [],
            teacherMoves: [],
            studentTasks: [],
            materials: [],
            observationFocus: [],
            evidencePlan: [],
            differentiation: [],
            risks: [],
          },
        ],
    warnings: targetResult.warnings,
  };
}

function briefText(brief: ProjectDesignBrief): string {
  return [
    `项目名称：${brief.title}`,
    `学生愿望/兴趣：${brief.studentWishes}`,
    `教师希望：${brief.teacherIntent}`,
    `年龄/年级：${brief.ageOrGrade}`,
    `时间：${brief.duration}`,
    `希望重点关注的素养方向：${brief.focusDirections}`,
    `材料/条件：${brief.materials}`,
    `期望成果：${brief.desiredOutcome}`,
  ].join("\n");
}

const SYSTEM_PROMPT = `你是「白日梦行动」的项目设计助手，服务一线导师。
你的任务是把行动想法转成可执行的素养项目草案。

必须遵守：
1. 先理解学生愿望和教师意图，再设计行动；
2. 使用逆向设计：目标 → 具体行为表现 → 证据 → 行动；
3. 只能使用提供的框架目标 ID 和 level，不得编造；
4. 项目目标 2–4 个主目标，1–2 个补充目标；
5. 设计 3–6 个连续行动；每个行动聚焦 1–2 个项目目标；
6. 每个行动要有流程、教师引导、学生任务、材料、观察点、证据计划；
7. 观察点必须具体可执行，不写“观察合作能力”这类空话；
8. 不评价学生，不写学生姓名、负面标签或诊断；
9. 行动要符合给定年龄、时间和材料条件；
10. 只输出一个 JSON 对象，不要 Markdown 代码围栏。

JSON 结构：
{
  "project": {
    "title": "",
    "type": "项目|课程|其他",
    "source": "",
    "drivingQuestion": "",
    "targets": [
      {"frameworkId": "", "goalId": "", "expectedLevel": "", "rationale": "", "role": "primary|supplementary"}
    ],
    "outcomes": "",
    "duration": "",
    "assessmentPlan": ""
  },
  "activities": [
    {
      "title": "",
      "type": "课堂|行动|其他",
      "date": "",
      "duration": "",
      "goalIds": [],
      "flow": [],
      "teacherMoves": [],
      "studentTasks": [],
      "materials": [],
      "observationFocus": [],
      "evidencePlan": [],
      "differentiation": [],
      "risks": []
    }
  ],
  "observationPlan": "",
  "studentSelfAssessment": ""
}`;

function userPrompt(brief: ProjectDesignBrief, frameworks: FrameworkDefinition[], current?: ProjectDesignDraft, instruction?: string): string {
  return [
    "【项目简报】",
    briefText(brief),
    "",
    "【可用框架与目标】",
    frameworkCatalog(frameworks),
    current ? "\n【当前草案】\n" + JSON.stringify(current, null, 2) : "",
    instruction ? "\n【导师修改要求】\n" + instruction : "",
    "",
    "请生成完整项目草案。目标必须来自上面的框架 ID；每个行动选择 1–2 个项目目标。",
  ].join("\n");
}

export async function generateProjectDesign(
  settings: AssessmentSettings,
  frameworks: FrameworkDefinition[],
  brief: ProjectDesignBrief,
): Promise<ProjectDesignDraft> {
  const raw = await chatJson(
    settings,
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt(brief, frameworks) },
    ],
    { temperature: 0.35, maxTokens: 6000 },
  );
  return normalizeDraft(raw, frameworks, brief);
}

export async function refineProjectDesign(
  settings: AssessmentSettings,
  frameworks: FrameworkDefinition[],
  brief: ProjectDesignBrief,
  current: ProjectDesignDraft,
  instruction: string,
): Promise<ProjectDesignDraft> {
  const raw = await chatJson(
    settings,
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt(brief, frameworks, current, instruction) },
    ],
    { temperature: 0.3, maxTokens: 6000 },
  );
  const next = normalizeDraft(raw, frameworks, brief);
  next.warnings = [...current.warnings, ...next.warnings];
  return next;
}

export function designTargetsRefs(targets: DesignTarget[]): FrameworkRef[] {
  const refs: FrameworkRef[] = [];
  for (const target of targets) {
    if (refs.some((ref) => ref.id === target.frameworkId && ref.source === target.source)) continue;
    refs.push({
      id: target.frameworkId,
      role: refs.length ? "supplementary" : "primary",
      source: target.source,
    });
  }
  return refs;
}

export function designGoalText(targets: DesignTarget[], goalIds: string[]): string {
  const selected = new Set(goalIds);
  return targets
    .filter((target) => selected.has(target.goalId))
    .map((target) => targetLabel(target))
    .join("\n");
}
