# DSH Session Bridge · Mac 对话小帮手

想在 DeepSeek Harness（简称 DSH）里接着聊，还是想在 Antigravity 里找回以前的回答？**选一件事做就行，不必装两个插件。**

[English](README_EN.md) · [安装与排错](docs/setup.md) · [更新记录](CHANGELOG.md) · [来源说明](docs/provenance.md)

| 我想做什么 | 选哪个插件 | 已经装好了？ |
| --- | --- | --- |
| 把 Codex 或 Antigravity 里的旧对话复制到 DSH，接着聊 | 会话迁移（Porter） | [打开 DSH，点「会话迁移」](porter/README.md) |
| 不复制对话，直接在 Antigravity 里查 DSH 的旧回答 | DSH 会话只读检索（Reader） | [打开 Antigravity，复制一句话试试](dsh-reader/README.md) |

## 第一次安装

1. 用有访问权限的 GitHub 账号打开 [下载页](https://github.com/jt13044455392-stack/dsh-session-bridge/releases/tag/v0.1.0)。展开 **Assets**，点 **`dsh-session-bridge-0.1.0-macos.zip`**。其他附件不用下载。
2. 打开 Mac 的「访达」→「下载」，双击 ZIP 解压。把解压后的文件夹放进「文稿」，打开后应该能看到 `porter`、`dsh-reader`、`scripts` 三个文件夹。
3. 打开 [图文按钮操作指南](docs/setup.md)，检查 Node.js 版本，再选 **A（导入）** 或 **B（检索）**。不会用终端也可以照着做，不用自己输入路径。

## 装好后，先试一次

**在 DSH 里接着聊**：点左下角「会话迁移」→ 在「导入到」选择工作区（也就是你想把对话放在哪里）→ 找一条不敏感的对话，点「预览」→ 勾选它 → 点「导入所选」→ 点「打开」。原对话不会被删除，两边后续的聊天不会自动同步。

**在 Antigravity 里找回答**：把下面这句话发到聊天框：

> 请用「DSH 会话只读检索」列出最近 3 条未归档的 DSH 对话，只显示标题和工作区，不要显示正文。

看到标题后，再选你要看的那一条。检索不会把旧对话加到 Antigravity 侧栏。

**隐私提醒**：续聊或检索时，所选模型服务可能收到对话内容。先用不含密码或私人信息的记录试用。遇到问题请看 [安装、更新和恢复旧版](docs/setup.md)，不要直接删除旧插件或聊天记录。

<details>
<summary>版本和开发者测试（普通使用可跳过）</summary>

适配基线：macOS、Node.js 24、DSH `0.4.0-rc.1`、Antigravity `2.43.1`。界面主要为中文。导入只保留可读问答文本和标题，不复制附件、项目文件或工具环境。

```sh
npm test
npm run pack:porter
```

第一条使用合成数据测试，不能替代桌面应用实测。第二条生成本地 `.tgz`，不会发布到 npm。

</details>
