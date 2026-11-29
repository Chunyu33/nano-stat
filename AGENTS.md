# AGENTS.md

## 环境配置（Windows）
使用 UTF-8。执行 PowerShell 命令前先运行：
`chcp 65001; [Console]::InputEncoding=[System.Text.UTF8Encoding]::new(); [Console]::OutputEncoding=[System.Text.UTF8Encoding]::new(); $OutputEncoding=[System.Text.UTF8Encoding]::new()`
遇到乱码不要重试，先看退出码。

## 基本原则
- 只做明确要求的事；不扩需求、不擅自优化/重构、不加新依赖、不过度封装/解耦。
- 优先输出可执行结果和带文件路径的 diff 片段；不重复用户输入，不写寒暄、废话或长篇总结。
- 先读相关项目上下文再动手；保持改动最小、完整（无 TODO / 半成品）且符合现有代码风格。

## 代码与工程规范
- 生产级质量：高内聚低耦合、命名语义清晰（禁用 `data`/`temp`/`value` 或生僻缩写）、单函数职责单一（建议约 ≤50 行）、必要时抽离复用，避免冗余循环、重型 I/O 或残留 `console.log`。
- 妥善处理所有异常与异步失败分支（不吞异常），校验边界与外部输入。
- 新增或修改代码必须写**中文注释**，说明“为什么这么做”及边界逻辑（不写无意义注释）；涉及 `README.md` 时同步更新。

## CHANGELOG 规范（功能变更时同步更新）
- 每个版本 2-4 条精简条目，方便 5 秒看懂；只写用户可感知的变化与操作。
- 禁用技术名词（console、hydration、API、函数/文件/环境/常量名、测试数量）、实现/排查过程以及数据堆砌（跑分、体积、耗时、上限）。
- 同类修复合并，必要时用“其他修复”收尾，保持中英文 CHANGELOG 逐条对应。
- “支持作者”（赞赏/赞助）的展示、文案、布局、二维码调整不写进 CHANGELOG。
- 反例：`便携版：不再依赖额外标记文件。程序会通过安装登记判断自己是不是被安装的，即使只保留了 LightC.exe，也能正确识别为便携版；程序目录不可写时设置页会说明数据临时位置。`
- 正例：`便携版不再被误当成安装版把数据写进 AppData，程序目录不可写时会明确提示。`

## Git 操作与身份安全硬约束（最高优先级）
1. **严禁修改 Git 身份**：禁止执行任何层级的 `git config` 修改 `user.name`/`user.email`/签名，禁止设置或覆盖 `GIT_AUTHOR_NAME`、`GIT_AUTHOR_EMAIL`、`GIT_COMMITTER_NAME`、`GIT_COMMITTER_EMAIL`，禁止使用 `zwork` 或工具内置默认身份。
2. **默认禁止 Git 写操作**：除非当前轮次明确要求，否则禁止执行 `git commit`、`git push`、`git merge`、`git rebase`、`git tag`、`git reset --hard`；否则仅列出改动文件并给出英文 commit message 建议，由用户手动提交。
3. **获批提交前核验**：执行 `git commit` 前先运行 `git config user.name` 和 `git config user.email`；若为空或为 `zwork` 等非本人身份，立即中止并提示手动配置，严禁擅自填默认值。
