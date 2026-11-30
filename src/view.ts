/**
 * 右侧栏：待办行动（按项目分组）+ 操作流程。
 */
import { ItemView, WorkspaceLeaf } from "obsidian";
import type { ActivityRecord, ArtifactKind } from "./types";
import { SUBFOLDERS } from "./types";
import { kindLabel } from "./core";
import { findActivityReportPath, listArtifacts, pathExists } from "./vault";
import { isApproved, readReview } from "./review";
import type LiteracyAssessmentPlugin from "./main";

export const LITERACY_VIEW_TYPE = "literacy-assessment-view";

const ARCHIVED = "已归档";
const ORGANIZED_STATUSES = new Set(["已整理", "部分整理", "已生成报告"]);

export class LiteracyView extends ItemView {
  constructor(
    leaf: WorkspaceLeaf,
    private readonly plugin: LiteracyAssessmentPlugin,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return LITERACY_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "素养评估";
  }

  getIcon(): string {
    return "clipboard-check";
  }

  async onOpen(): Promise<void> {
    await this.render();
  }

  async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  async render(): Promise<void> {
    const container = this.contentEl;
    container.empty();
    container.addClass("la-view");

    this.renderHeader(container);

    const [activities, seriesRecords] = await Promise.all([
      this.plugin.getActivities(),
      this.plugin.getSeries(),
    ]);
    const activeActivities = activities.filter((activity) => activity.meta.status !== ARCHIVED);
    const projects = new Map<string, ActivityRecord[]>();
    for (const series of seriesRecords) {
      projects.set(series.meta.title, []);
    }
    for (const activity of activeActivities) {
      const project = activity.meta.series.trim() || "暂不归属";
      const list = projects.get(project) ?? [];
      list.push(activity);
      projects.set(project, list);
    }

    if (!projects.size) {
      const empty = container.createDiv({ cls: "la-empty" });
      empty.setText("还没有项目或行动。点「新建项目」创建项目，再新建行动。");
      return;
    }

    const projectNames = [...projects.keys()].sort((a, b) => {
      if (a === "暂不归属") return 1;
      if (b === "暂不归属") return -1;
      return a.localeCompare(b, "zh");
    });

    for (const [index, projectName] of projectNames.entries()) {
      await this.renderProject(container, projectName, projects.get(projectName) ?? [], index + 1);
    }
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: "la-header" });
    const titleBox = header.createDiv({ cls: "la-title-box" });
    titleBox.createDiv({ cls: "la-title", text: "素养评估" });
    titleBox.createDiv({ cls: "la-sub", text: "项目 → 行动 → 素材与报告" });

    const refresh = header.createEl("button", { cls: "la-icon-btn", text: "↻" });
    refresh.title = "刷新";
    refresh.onclick = () => void this.render();

    const toolbar = container.createDiv({ cls: "la-toolbar" });
    const actionGroup = this.createToolGroup(toolbar, "行动");
    const newProject = actionGroup.createEl("button", { cls: "la-btn", text: "新建项目" });
    newProject.onclick = () => this.plugin.openCreateSeries();
    const newAction = actionGroup.createEl("button", { cls: "la-btn primary", text: "新建行动" });
    newAction.onclick = () => this.plugin.openCreateActivity();
    const aiDesign = actionGroup.createEl("button", { cls: "la-btn", text: "✦ AI 设计项目" });
    aiDesign.onclick = () => void this.plugin.openAiProjectDesign();

    const peopleGroup = this.createToolGroup(toolbar, "人");
    const newGroup = peopleGroup.createEl("button", { cls: "la-btn", text: "新建小组" });
    newGroup.onclick = () => this.plugin.openCreateGroup();
    const newStudent = peopleGroup.createEl("button", { cls: "la-btn", text: "新建同学" });
    newStudent.onclick = () => this.plugin.openCreateStudent();

    const manageGroup = this.createToolGroup(toolbar, "管理");
    const sync = manageGroup.createEl("button", { cls: "la-btn", text: "同步得到" });
    sync.onclick = () => void this.plugin.runGetnoteSync();
    const catalog = manageGroup.createEl("button", { cls: "la-btn", text: "查看导入" });
    catalog.onclick = () => void this.plugin.openGetnoteCatalog();
    const reviewQueue = manageGroup.createEl("button", { cls: "la-btn", text: "待我审核" });
    reviewQueue.onclick = () => void this.plugin.openPendingReviews();
    const profiles = manageGroup.createEl("button", { cls: "la-btn", text: "素养档案" });
    profiles.onclick = () => void this.plugin.syncStudentProfiles();
    const termReport = manageGroup.createEl("button", { cls: "la-btn", text: "学期总报告" });
    termReport.onclick = () => void this.plugin.runTermOverview();

    container.createDiv({
      cls: "la-sub",
      text: "只显示进行中的行动；归档后从列表隐藏。",
    });
  }

  private createToolGroup(parent: HTMLElement, label: string): HTMLElement {
    const group = parent.createDiv({ cls: "la-tool-group" });
    group.createDiv({ cls: "la-tool-label", text: label });
    const buttons = group.createDiv({ cls: "la-tool-buttons" });
    return buttons;
  }

  private async renderProject(
    container: HTMLElement,
    projectName: string,
    activities: ActivityRecord[],
    projectIndex: number,
  ): Promise<void> {
    const section = container.createDiv({ cls: "la-project" });
    const header = section.createDiv({ cls: "la-project-header" });
    const titleBox = header.createDiv({ cls: "la-project-title-box" });
    const indexLabel = projectName === "暂不归属" ? "—" : String(projectIndex).padStart(2, "0");
    titleBox.createDiv({ cls: "la-project-index", text: indexLabel });
    titleBox.createDiv({ cls: "la-project-title", text: projectName });
    titleBox.createDiv({
      cls: "la-project-meta",
      text: `${activities.length} 个进行中的行动`,
    });

    if (projectName !== "暂不归属") {
      const report = header.createEl("button", { cls: "la-btn", text: "项目报告" });
      report.onclick = () => void this.plugin.runSeriesReport(projectName);
      const overview = header.createEl("button", { cls: "la-btn", text: "项目总览" });
      overview.onclick = () => void this.plugin.runProjectOverview(projectName);
    }

    const body = section.createDiv({ cls: "la-project-body" });
    for (const [index, activity] of activities.entries()) {
      await this.renderAction(body, activity, `${indexLabel}.${index + 1}`);
    }
  }

  private async renderAction(container: HTMLElement, activity: ActivityRecord, sequence: string): Promise<void> {
    const card = container.createDiv({ cls: "la-card la-action-card" });
    card.createDiv({ cls: "la-action-seq", text: sequence });
    const title = card.createDiv({ cls: "la-card-title", text: activity.meta.title });
    title.onclick = () => void this.plugin.openActivity(activity);

    card.createDiv({
      cls: "la-meta",
      text: `${activity.meta.type} · ${activity.meta.date} · ${activity.meta.mentor || "未填导师"}`,
    });

    const artifacts = await listArtifacts(this.app, activity.folder);
    const reportPath = (await findActivityReportPath(this.app, activity)) ?? "";
    const manifestPath = `${activity.folder}/素材清单.md`;
    const pdfMarkerPath = `${activity.folder}/${SUBFOLDERS.reports}/.pdf-exported`;
    const externalReportPath = reportPath ? reportPath.replace(/\.md$/i, "_对外.md") : "";
    const [hasReport, hasManifest, pdfExported, hasExternalReport, review] = await Promise.all([
      Promise.resolve(Boolean(reportPath)),
      pathExists(this.app, manifestPath),
      pathExists(this.app, pdfMarkerPath),
      externalReportPath ? pathExists(this.app, externalReportPath) : Promise.resolve(false),
      reportPath ? readReview(this.app, reportPath) : Promise.resolve(null),
    ]);
    const pendingReview = review?.status === "pending_review";
    const changesRequested = review?.status === "changes_requested";
    const approved = !review || isApproved(review);
    const reviewLabel = pendingReview || changesRequested
      ? "4 审核报告"
      : !review
        ? (hasReport ? "4 重新生成报告" : "4 生成报告")
        : "4 审核记录";

    const countByKind = new Map<ArtifactKind, number>();
    for (const artifact of artifacts) {
      countByKind.set(artifact.kind, (countByKind.get(artifact.kind) ?? 0) + 1);
    }
    const kindText = [...countByKind.entries()]
      .map(([kind, count]) => `${kindLabel(kind)} ${count}`)
      .join(" · ");

    const chips = card.createDiv({ cls: "la-chips" });
    if (activity.meta.groups.length) {
      chips.createSpan({ cls: "la-chip", text: `小组 ${activity.meta.groups.length}` });
    }
    chips.createSpan({ cls: "la-chip", text: `素材 ${artifacts.length}` });
    if (kindText) chips.createSpan({ cls: "la-chip", text: kindText });
    chips.createSpan({ cls: "la-chip", text: `同学 ${activity.meta.participants.length}` });
    chips.createSpan({ cls: "la-chip", text: `目标 ${activity.meta.goals.length}` });
    chips.createSpan({
      cls: hasReport ? "la-chip ok" : "la-chip warn",
      text: hasReport ? "报告 ✓" : "未生成报告",
    });
    if (review) {
      chips.createSpan({
        cls: review.status === "approved" ? "la-chip ok" : review.status === "pending_review" ? "la-chip warn" : "la-chip",
        text:
          review.status === "approved"
            ? "已批准"
            : review.status === "pending_review"
              ? "待审核"
              : review.status === "changes_requested"
                ? "需修改"
                : "旧报告",
      });
    }
    if (pdfExported) chips.createSpan({ cls: "la-chip ok", text: "PDF ✓" });
    if (hasExternalReport) {
      const externalChip = chips.createSpan({ cls: "la-chip ok la-chip-link", text: "对外版 ✓" });
      externalChip.onclick = () => void this.plugin.openPath(externalReportPath);
    }

    const hasMedia = artifacts.some((artifact) =>
      artifact.kind === "audio" || artifact.kind === "video" || artifact.kind === "image" || artifact.kind === "document",
    );
    const organized = ORGANIZED_STATUSES.has(activity.meta.status) || hasReport;
    const canOrganize = hasManifest && hasMedia;
    const canReport = hasManifest && (!hasMedia || organized);
    const canArchive = hasReport && pdfExported && approved;

    const actions = card.createDiv({ cls: "la-row-actions" });
    this.addStepButton(actions, "1 查看", true, "打开行动笔记", () => void this.plugin.openActivity(activity));
    this.addStepButton(actions, "2 扫描", true, "扫描素材，生成素材清单", () => void this.plugin.runScan(activity));
    this.addStepButton(
      actions,
      "3 AI 整理",
      canOrganize,
      hasManifest ? (hasMedia ? "待整理素材" : "没有需要整理的素材") : "先完成第 2 步：扫描",
      () => void this.plugin.runOrganize(activity),
    );
    this.addStepButton(
      actions,
      reviewLabel,
      hasReport || canReport,
      hasReport
        ? "打开审核面板；未批准前 PDF 不可导出"
        : hasMedia
          ? "先完成第 3 步：AI 整理"
          : "先完成第 2 步：扫描",
      () => {
        if (hasReport && review) void this.plugin.openReview(activity);
        else void this.plugin.runReport(activity);
      },
    );
    this.addStepButton(
      actions,
      "5 PDF",
      hasReport && approved,
      !hasReport ? "先完成第 4 步：生成报告" : !approved ? "先通过本地导师审核" : "导出报告 PDF",
      () => {
        if (reportPath) void this.plugin.exportPdf(reportPath);
      },
    );
    this.addStepButton(
      actions,
      "6 归档",
      canArchive,
      canArchive ? "归档后从列表中隐藏" : !approved ? "先通过本地导师审核" : "先导出 PDF",
      () => void this.plugin.archiveActivity(activity),
    );
  }

  private addStepButton(
    parent: HTMLElement,
    label: string,
    enabled: boolean,
    hint: string,
    onClick: () => void,
  ): void {
    const button = parent.createEl("button", { cls: "la-btn la-step", text: label });
    button.disabled = !enabled;
    button.title = hint;
    if (enabled) button.onclick = onClick;
  }
}
