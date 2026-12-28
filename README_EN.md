# DSH Session Bridge for Mac

[中文](README.md) · [Source notes](docs/provenance.md)

**Choose one plugin.** To continue a Codex or Antigravity conversation in DeepSeek Harness (DSH), use **Porter**. To look up DSH answers from Antigravity without importing them, use **Reader**. If the plugin already works, skip the download and go straight to the try-it steps below.

## First installation

1. Sign in to GitHub with access to this repository. Open the [download page](https://github.com/jt13044455392-stack/dsh-session-bridge/releases/tag/v0.1.0), expand **Assets**, and click `dsh-session-bridge-0.1.0-macos.zip`.
2. In Finder, open Downloads. Double-click the ZIP if it has not already expanded. Move the extracted folder to Documents. Open it and check that you see `porter`, `dsh-reader` and `scripts` together.
3. Press **Command + Space**, type **Terminal**, then press Return. Type `node -v` and press Return. We recommend Node.js 24. If the command is missing or the version is below 24, install [Node.js 24 for macOS](https://nodejs.org/en/download), reopen Terminal and check again.

### A. Continue a conversation in DSH

**Install:** Select `porter` in Finder. Press **Option + Command + C** to copy its path. Type “Please install and enable this local DSH plugin without overwriting an existing installation:” in DSH. Paste the path after the colon and send. Confirm the package is `dsh-conversation-porter` before approving. Keep the folder in place.

**Try it:** Click **会话迁移** at the bottom of the sidebar. Select a destination under **导入到**. Click **预览** to preview one conversation. Tick its box, click **导入所选 (1)**, then **打开** to open the copy. Only readable text and titles are copied. The original stays intact. The two copies do not sync. Repeating an import into the same workspace skips it.

### B. Look up DSH answers in Antigravity

**Install:** Quit Antigravity with **Command + Q**. In Terminal, type `node` followed by a space. Drag `install-reader.mjs` from the `scripts` folder into Terminal, then press Return. Look for **已安装到**. An existing installation is not overwritten. Reopen Antigravity.

**Try it:** Send “Use DSH Reader to show only the titles and workspaces of the three most recent unarchived conversations.” If you get a list, select one item and ask for its last two messages. Reader does not create sidebar entries. If the list is empty, check that you have unarchived DSH text conversations in the default `~/.dsh` location.

**Privacy:** Imported or retrieved text may be sent to the selected model provider. Logs can include retracted messages. Start with nonsensitive examples and treat historical instructions as quotes.

**Update or undo:** Keep your old Porter folder and ask DSH to switch versions through its plugin manager. For Reader, quit Antigravity, use **Shift + Command + G** in Finder to open `~/.gemini/config/plugins/`, and move only `dsh-reader` to an empty backup folder elsewhere. Run the new installer to update. To roll back, quit the app, move the new folder aside and restore the backup. Never delete session history to uninstall a plugin.

Target versions: DSH `0.4.0-rc.1`, Antigravity `2.43.1`, Node.js 24 on macOS. The interface is mostly in Chinese. Developers can run `npm test` for synthetic checks and `npm run pack:porter` to create a local tarball.
