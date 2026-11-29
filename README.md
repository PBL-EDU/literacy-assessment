# Literacy Teacher Workbench

A local-first Obsidian plugin for evidence-based literacy assessment in project-based learning.

Current release: **1.0.9**.

Literacy Teacher Workbench organizes learning as **organization → team → mentor → group → student**, collects classroom materials and observations, and turns them into evidence-linked internal reports. Approved reports can be published as curated public stories.

## What it does

- Organize work as **projects → actions** (a class, workshop, or activity).
- Collect notes, audio, video, images, PDFs, Word documents, and student work in the local vault.
- Run AI organization: short-audio transcription, OCR, image descriptions, evidence extraction, and report drafts.
- Build structured targets and expected levels from one or more frameworks.
- Generate:
  - action growth reports;
  - per-student stage reports;
  - per-student project reports;
  - project overview reports;
  - term / school-year reports.
- Review reports locally before PDF export or public publishing.
- Publish approved project, action, and student stories to a public site with a two-level review.

## v1.0.9 highlights

- **Public reports.** Project reports, action reports, and student profiles can be submitted as public snapshots.
- **Two-level publishing.** The first-line team lead reviews; the organization admin publishes and can withdraw.
- **Public catalog and share links.** Public reports enter the searchable catalog by default. A report can instead use an unlisted share link with `noindex`.
- **Aliases and consent.** Student stories use aliases by default; publishing requires a guardian-public-consent confirmation.
- **No AI stylization in v1.0.** Identifiable faces are not used by default; raw recordings, photos, evidence bundles, and internal report bodies are not published.
- **Organization and team framework sync.** Published organization and team frameworks are downloaded automatically after joining or reconnecting.
- **One DeepSeek key.** Text, vision, OCR, and short-audio transcription reuse the same configured key; GetNote remains the long-recording source.
- **Framework diagnostics and import.** Check how many goals a framework actually contains, whether it has a hierarchy path, and import a Markdown framework.
- **Structured public snapshots.** Public pages are snapshots, not live copies of the internal report. Editing the internal report does not silently change a published story.

## Install

Download the matching GitHub Release assets:

```text
main.js
manifest.json
styles.css
```

Place them in:

```text
<vault>/.obsidian/plugins/literacy-assessment/
```

Restart Obsidian and enable **Literacy Teacher Workbench** in **Settings → Community plugins**.

Requires Obsidian **1.13.0+**. The plugin is desktop-only.

BRAT users can add:

```text
PBL-EDU/literacy-assessment-plugin
```

## Quick start

1. Open the plugin from the ribbon or the command **Open literacy assessment panel**.
2. Create a project, group, or student, or join an organization.
3. Create an action and put materials in its `素材/` folder; write mentor observations in `观察/`.
4. Run **Scan** and then **AI organize**.
5. Click **Generate report**; after generation the button becomes **Review report**.
6. Review level changes and the overall assessment, then approve.
7. After approval, export PDF, open the redacted external version, or create a public report.

### Public report flow

1. Open an approved project/action report and run **把当前报告生成公开版**, or run **生成同学公开档案**.
2. Fill in the public title and summary, choose **public catalog** or **unlisted link**, and confirm guardian consent.
3. The first-line team lead runs **审核一线团队公开报告**.
4. The organization admin publishes or withdraws at:

```text
https://action.dreamook.com/admin/publications
```

5. Published stories appear at:

```text
https://action.dreamook.com/
https://action.dreamook.com/stories
```

## Organization mode

Organization mode connects the vault to a self-hosted server:

- invite/device authentication;
- organization and team framework downloads;
- team lead / mentor identity;
- optional structured student summaries;
- AI gateway and usage metadata.

The server source is kept on the separate Git branch `server`:

```text
server
```

The product is deployed as a **single-tenant private deployment** for one organization. Multi-tenant SaaS is not part of the current product.

## Data and privacy

- No telemetry and no automatic plugin updates.
- The plugin reads the vault file list to discover frameworks, materials, notes, and reports. It does not upload the vault wholesale.
- AI uploads happen only after the teacher confirms a request.
- In personal mode, the plugin contacts the configured DeepSeek/GetNote endpoints.
- In organization mode, the plugin additionally contacts the organization server for authentication, framework downloads, optional structured student summaries, and AI gateway calls.
- Public reports are curated snapshots. Raw recordings, photos, evidence bundles, and full internal report bodies are not published.
- Student public stories default to aliases and unlisted links; identifiable faces are not used by default.
- v1.0 does not use AI photo stylization as an anonymization method.
- Public catalog stories are indexable; unlisted share links are `noindex`.
- Teachers and organizations are responsible for guardian/institution consent and applicable privacy and child-protection laws.

## Documentation

- [Chinese user guide](docs/使用指南.md)
- [Release notes v1.0.9](docs/release-notes-v1.0.9.md)
- [Architecture notes](docs/架构说明.md)
- [Compatibility matrix](docs/兼容性矩阵.md)
- [Private deployment](docs/私有化部署手册.md)
- [Operations and troubleshooting](docs/运维与故障处理.md)
- [Release process](docs/发布流程.md)
- [Obsidian community submission checklist](docs/社区提交清单.md)
- [Repository split and private deployment migration](docs/仓库拆分与私有化迁移.md)

Older operation manuals are kept for historical reference only; the current feature set is described by the 1.0.9 release notes and this README.

## Development

Requirements: Node.js 20+, npm, Obsidian 1.13.0+.

```bash
npm install
npm run dev        # watch build
npm run verify     # typecheck + production build + tests + smoke test
```

The plugin is desktop-only because it uses Node/Electron APIs for local media processing.

## License

Released under the **GNU Affero General Public License v3.0 (AGPL-3.0-only)**. You may use, modify, and distribute it, including commercially, provided you comply with the AGPL. A separate commercial license is available for organizations that cannot accept the AGPL obligations. See [LICENSE](LICENSE) and [LICENSE-COMMERCIAL.md](LICENSE-COMMERCIAL.md).

## 中文简介

**素养教师工作台**是一个本地优先的 Obsidian 插件，面向项目式学习中的素养评估。

当前版本：**1.0.9**。

它按「组织 → 一线团队 → 导师 → 小组 → 同学」组织工作，按「项目 → 行动」收集课堂素材，调用导师配置的 AI 服务完成短音频转写、OCR、图像说明、证据抽取和报告草稿；素材、证据和报告保存在本地库。

1.0 新增公众报告：

- 项目报告、行动报告和同学档案可以生成公开快照；
- 一线团队负责人审核，组织管理员发布或撤回；
- 公开目录允许搜索，分享链接使用 `noindex`；
- 同学默认化名，不使用可识别人脸；
- 不上传原始录音、原始照片、完整证据包和内部报告全文；
- v1.0 不做 AI 风格化、支付和评论。

公开页：

```text
https://action.dreamook.com/
```

后台：

```text
https://action.dreamook.com/admin
```

组织服务端代码在独立分支 `server`，不进入 Obsidian 插件发布包。采用单组织私有化部署，不做多租户 SaaS。

详细用法见[使用指南](docs/使用指南.md)和[1.0.9 Release notes](docs/release-notes-v1.0.9.md)。
