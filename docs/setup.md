# 安装、更新与排错

[返回首页](../README.md) · [Porter 操作说明](../porter/README.md) · [Reader 操作说明](../dsh-reader/README.md)

## 准备

将整个项目解压到长期保留的位置。在该目录运行 `node -v`，建议使用 Node.js 24。无需 `npm install` 或管理员权限。已安装且工作正常时，备份本项目即可，不必重复安装。

## DSH · 会话迁移

1. 复制项目内 `porter` 文件夹的绝对路径，或下载已打包的 Porter `.tgz`。
2. 在 DSH 中提供路径，请助手通过插件管理器安装并启用该本地插件包。核对包名 `dsh-conversation-porter`。不要选择整个项目根目录。用本地目录安装时，DSH 可能持续引用该目录。
3. 在侧栏底部点击「会话迁移」，选一个测试工作区，搜索标题，点击「预览」。确认来源和目标后再勾选并点击「导入所选」。
4. 切到目标工作区打开副本。看不到时先点「刷新」，再检查插件是否启用及版本是否匹配。禁用或卸载插件不会删除已导入副本。

如未找到来源，请确认原应用已在本机保存可读的标题及问答。Codex 默认读取 `~/.codex`，也支持 `CODEX_HOME`。Antigravity 从 `~/.gemini` 下相应应用的本地索引、记录和数据库读取。没有同步到本地的数据无法导入。

## Antigravity · DSH 会话只读检索

1. 确认 DSH 使用默认的 `~/.dsh` 数据目录和 v4 会话格式。
2. 退出 Antigravity，在项目根目录运行 `node scripts/install-reader.mjs`。脚本向 `~/.gemini/config/plugins/dsh-reader` 复制插件并创建本机专用配置，而非改写全局 MCP 配置。
3. 重启 Antigravity，确认三个检索工具可用。先列出标题，再限定工作区和关键字，最后只读取选定的会话。
4. 如果提示已有安装，脚本不会覆盖。更新时退出应用，把原目录备份到插件目录之外，再运行脚本；回滚时移出新版并恢复备份。卸载时退出应用并移出该插件目录即可，勿删除 DSH 日志。

若升级 Node 后工具不再出现，请检查安装时的 Node 路径是否仍有效。Reader 跳过未登记、已归档或无法读取的会话。单个日志压缩前后分别限 96 MiB；结果可能与界面折叠显示不同。

## Quick troubleshooting

Keep the Porter source directory in place if installed by path. Refresh the sidebar and check the plugin version if the entry is missing. Reader expects the default `~/.dsh` directory and v4 logs. To update Reader, quit Antigravity, move the old `~/.gemini/config/plugins/dsh-reader` folder outside the plugins directory, and run the installer again. Restore the backup to roll back. Never remove your session history to uninstall a plugin.
