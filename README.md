# DSH Session Bridge

**在 DSH 里接着聊，或在 Antigravity 里找回原来的回答。** 两个独立的 macOS 插件，按需安装，不要求同时使用。

[English](README_EN.md) · [安装与排错](docs/setup.md) · [更新记录](CHANGELOG.md) · [来源说明](docs/provenance.md)

| 你想做什么 | 在哪里用 | 会发生什么 |
| --- | --- | --- |
| 把 Codex / Antigravity 对话带到 DSH 续聊 | [会话迁移 · Porter](porter/README.md) | 预览后将选中的标题、问答文本复制到目标工作区 |
| 在 Antigravity 找到 DSH 里的回答 | [只读检索 · Reader](dsh-reader/README.md) | 通过本地 MCP 按工作区列出、搜索、读取未归档对话 |

这不是双向同步。迁移后两个副本各自独立；只读检索不会在 Antigravity 侧栏创建会话。

## 开始使用

面向 macOS 和 Node.js 24。适配基线：DeepSeek Harness `0.4.0-rc.1`、Antigravity `2.43.1`。只需安装对应的宿主应用。界面和提示主要为中文。

**迁移到 DSH**：在 DSH 中请助手“安装并启用此项目下的 `porter` 本地插件目录”，附上该目录的完整路径，核对安装请求。打开侧栏底部「会话迁移」，先选工作区，再预览并导入一条测试对话。保留本地插件目录。

**在 Antigravity 检索**：在解压后的项目根目录打开终端，运行：

```sh
node scripts/install-reader.mjs
```

重启 Antigravity，检查「DSH 会话只读检索」，然后试问：**“列出 DSH 里的未归档对话，只显示标题和工作区。”** 安装脚本不下载依赖，不覆盖已有安装。

## 数据边界

- 导入只复制可读的问答文本与标题，不复制附件、项目文件或工具运行环境。相同来源和目标工作区的重复导入会跳过，不会自动更新。
- Reader 查看本机默认 DSH 目录中的已登记记录。原始日志可能保留撤回前的文本。只读不等于不会分享：续聊或调用检索工具时，内容可能发给当前模型服务。
- 历史文本可能包含密码、路径或不可信指令。先预览，按最小范围选择，不要将真实日志、生成的本机配置或包含私人信息的截图提交到仓库。

## 本地验证

```sh
npm test
npm run pack:porter
```

测试使用临时目录里的合成记录，无需登录，不能替代完整的桌面应用测试。第二条命令在项目根目录生成供 DSH 使用的 `.tgz`，不会发布到 npm。
