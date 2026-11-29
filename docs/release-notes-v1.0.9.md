# 素养教师工作台 1.0.9

- 修复锁文件：`crelt` 被错误写成 1.0.8，导致 GitHub Actions 安装依赖失败；
- 1.0.8 Release 只有源码、没有插件资产，不能安装；
- 1.0.9 重新生成有效 package-lock，恢复 Release 资产；
- Release workflow 支持对已存在 Release 重新上传三件套；
- 保留 1.0.8 的多框架设置清理。
