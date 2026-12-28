# DSH Session Bridge

[中文](README.md) · [Setup and troubleshooting](docs/setup.md) · [Source notes](docs/provenance.md)

Two independent macOS plugins for moving or finding local AI conversations. Install either one. This is **not** two-way synchronization.

| Plugin | Host | Purpose |
| --- | --- | --- |
| Porter `1.0.3-macos.1` | DeepSeek Harness | Preview Codex or Antigravity conversations and copy text into a DSH workspace. |
| Reader `0.1.1` | Antigravity | List, search and read unarchived DSH conversations through a read-only stdio MCP server. |

Use Node.js 24 on macOS. The target host versions are DSH `0.4.0-rc.1` and Antigravity `2.43.1`. Most UI text is Chinese. No additional npm dependencies are required.

**Porter:** Ask the DSH assistant to install and enable the local `porter` directory, providing its absolute path. Review the request and keep the directory in place. Choose **会话迁移** at the bottom of the sidebar, select a workspace, preview one conversation (**预览**) and import it (**导入所选**). The source is not modified. Re-importing the same conversation into the same workspace skips it rather than refreshing it.

**Reader:** From the extracted project root, run `node scripts/install-reader.mjs`. It locates Node and generates a local configuration, refusing to replace an existing install. Restart Antigravity and ask for DSH conversation titles only. The available tools are `dsh_list_sessions`, `dsh_search_sessions` and `dsh_read_session`. Reader does not create sidebar entries in Antigravity.

**Privacy:** Local parsing does not mean end-to-end offline use. Resuming a conversation or retrieving text may send sensitive data to your selected model provider. Logs can include retracted messages. Treat old instructions as quoted material. No attachments, project files or tool execution state are migrated.

**Verification:** `npm test` runs synthetic fixtures in temporary directories. `npm run pack:porter` creates a local tarball, not an npm publication. These checks do not replace testing in the host apps.
