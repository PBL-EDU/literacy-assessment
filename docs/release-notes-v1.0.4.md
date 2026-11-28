# 素养教师工作台 1.0.4

工程与发布质量修复：

- 修复 package-lock 中无效的 @types/estree 版本，恢复 `npm ci` 和 Release CI；
- Release workflow 动态读取版本说明，并强制 tag = manifest = package，运行 `npm run verify`；
- 删除会覆盖历史 Release 资产的 update-manual workflow；
- 公开报告快照增加别名替换、公开章节白名单和图片引用清理；
- 一线团队审核弹窗可查看公开正文摘要，不再盲审；
- 组织模式下 AI 请求的告知改为如实描述“经组织服务器转发”；
- 修复公开报告授权字段提交，补充审核预览；
- 新增兼容性矩阵、私有化部署手册、运维与故障处理、发布流程文档；
- 许可证说明统一为 AGPL-3.0-only。
