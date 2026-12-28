import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

function install() {
  if (Number(process.versions.node.split('.')[0]) < 24) throw Error('需要 Node.js 24 或更高版本。')
  if (process.argv.length > 2) throw Error('请运行 node scripts/install-reader.mjs，无需参数。')
  const source = fileURLToPath(new URL('../dsh-reader/', import.meta.url))
  const parent = join(homedir(), '.gemini', 'config', 'plugins')
  const target = join(parent, 'dsh-reader')
  const config = {
    mcpServers: {
      'dsh-reader': { command: process.execPath, args: [join(target, 'reader.mjs')] }
    }
  }
  mkdirSync(parent, { recursive: true, mode: 0o700 })
  // Only populate a directory we created. Leave custom installs and links alone.
  try {
    mkdirSync(target, { mode: 0o700 })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    throw Error(`已有安装或同名路径，未覆盖。请先备份并移出 ${target}`)
  }
  for (const name of ['reader.mjs', 'README.md']) copyFileSync(join(source, name), join(target, name))
  writeFileSync(join(target, 'mcp_config.json'), JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  // Publish the manifest last so a partial install cannot be discovered as ready.
  copyFileSync(join(source, 'plugin.json'), join(target, 'plugin.json'))
  console.log(`已安装到 ${target}。重启 Antigravity 后检查「DSH 会话只读检索」。`)
}

try { install() } catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
