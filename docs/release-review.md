# 发布前核查记录

日期：2026-12-28

## 当前状态

维护者于 2026-12-28 明确要求公开仓库，现已按其授权公开。仓库目前**没有开源许可证**：访客可以查看公开内容，但这不授予复制、修改或再分发代码的许可。尚未完成代码来源与第三方声明核对前，不应把本项目宣传为开源项目或允许他人再分发。

## 核查结论

原始压缩包没有附带明确许可证、作者声明或上游仓库地址，无法证明其中每一段代码都可以再分发。公开前仍需完成下列来源核查，再决定是否增加许可证。

## 已做的核查

- 搜索了 dsh-conversation-porter、dsh-reader 和相关中文名称；没有找到同名公开项目或同一套文件的公开来源。
- 对比了已知的公开 DSH 项目。它们与本项目有功能重叠，但名称、目录结构、工具协议和实现路径不同：
  - [Nwflower/dsh-chat-import](https://github.com/Nwflower/dsh-chat-import)：通用多来源导入，MIT。
  - [sheenisme/dsh-conversation-sync](https://github.com/sheenisme/dsh-conversation-sync)：双向同步，MITNC-1.0。
  - [qvsix/dsh-antigravity-bridge](https://www.npmjs.com/package/dsh-antigravity-bridge)：Antigravity 到 DSH 的桥接工具。
- 检查了本仓库提交内容，没有发现真实会话、密钥、本机绝对路径或原始压缩包。
- npm test 的 7 项合成测试通过，测试不包含第三方代码授权判断。

## 公开前需要补齐

1. 确认 GPT 生成时使用的提示词、参考链接或输入文件，列出可能引用的项目。
2. 对每个可识别的参考项目核对许可证和要求的署名。
3. 需要再分发的代码保留原许可证和版权声明；无法确认来源的部分改写或移除。
4. 只有在上述记录完成后，才添加明确许可证并将仓库改为 public。

在这些条件完成前，Release v0.1.0 保持为私有预览版。
