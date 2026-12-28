import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { zstdCompressSync } from 'node:zlib'
import { discover, loadConversation } from '../porter/sources.js'
import { controller, identity, makeSeed, save } from '../porter/index.js'

const uuid = '00000000-0000-4000-8000-000000000001'
const row = { title: '样例会话', source: 'Codex', key: `codex:${uuid}` }
const groups = [{ users: [{ text: '例子', t: 20 }], answers: [{ text: '示范回答', t: 15 }] }]
const jsonLines = items => items.map(item => JSON.stringify(item)).join('\n') + '\n'

function fixture(t) {
  const root = realpathSync(tmpdir())
  const home = mkdtempSync(join(root, 'bridge 测试-'))
  t.after(() => {
    assert.equal(dirname(realpathSync(home)), root)
    assert.equal(realpathSync(home), home)
    rmSync(home, { recursive: true })
  })
  function put(path, data) {
    const file = join(home, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, data)
  }
  function run(script, input = '') {
    return spawnSync(process.execPath, [script], { cwd: new URL('../', import.meta.url), env: { HOME: home }, encoding: 'utf8', input })
  }
  return { home, put, run }
}

test('Codex compressed transcript keeps the latest title and final answer', async t => {
  const { home, put } = fixture(t)
  put('.codex/session_index.jsonl', jsonLines(['旧标题', '新标题'].map((thread_name, updated_at) => ({ id: uuid, thread_name, updated_at }))))
  const item = (role, text, phase) => ({ type: 'response_item', payload: { type: 'message', role, phase, content: [{ text }] } })
  put(`.codex/sessions/rollout-2026-01-01-${uuid}.jsonl.zst`, zstdCompressSync(jsonLines([
    item('user', '<system-reminder>hidden'), item('user', '问题'), item('user', '问题'),
    item('assistant', '进度', 'commentary'), item('assistant', '完成', 'final_answer')
  ])))
  const [source] = discover(home).rows
  assert.equal(source.title, '新标题')
  const [group] = await loadConversation(source)
  assert.deepEqual(group.users.map(m => m.text), ['问题'])
  assert.deepEqual(group.answers.map(m => m.text), ['完成'])
})

test('Antigravity manual title, archive status, transcript and workspace checks', async t => {
  const { home, put } = fixture(t)
  put(`.gemini/antigravity/annotations/${uuid}.pbtxt`, 'title: "示范"\narchived: true')
  put(`.gemini/antigravity/brain/${uuid}/.system_generated/logs/transcript.jsonl`, jsonLines([
    { step_index: 1, type: 'USER_INPUT', content: '<USER_REQUEST>问</USER_REQUEST>' },
    { step_index: 2, type: 'PLANNER_RESPONSE', content: '答' }
  ]))
  const ws = { id: 'target', sessionIds: [] }
  const call = controller({ workspaceRegistry: { list: () => [ws], get: () => ws, environments: { mainDirectory: () => home } } }, home)
  const { rows: [entry] } = await call('scan')
  assert.equal(entry.title, '示范')
  assert.equal(entry.archived, true)
  assert.equal('files' in entry, false)
  assert.deepEqual(await call('preview', entry), { turns: 1, first: '问', last: '答' })
  await assert.rejects(call('import', { key: entry.key, workspace: ws.id, path: 'changed' }), /工作区已变化/)
})

test('same conversation is skipped only within the same workspace', async () => {
  const id = identity(row.key, 'one')
  assert.notEqual(id, identity(row.key, 'two'))
  assert.deepEqual(await save({}, { id: 'one', sessionIds: [id] }, row, groups), { status: 'skipped', id })
})

test('seed events keep monotonic times and close with a title', () => {
  const { seed } = makeSeed('sample', row, groups)
  assert.ok(seed.every((event, i) => event.seq === i && event.time === 20))
  assert.equal(seed.at(-2).data.title, row.title)
  assert.equal(seed.at(-1).type, 'session/end-seed')
})

function reader(t) {
  const { home, put, run } = fixture(t)
  const root = '.dsh/sessions/work'
  const log = 'session.v4.jsonl.zstd'
  put('.dsh/storages/workspace.json', JSON.stringify({
    global: { workspaceIds: ['work'], archivedSessionIds: ['old'] },
    tables: { workspaces: { work: { title: '模拟', sessionIds: ['ok', 'old', 'link'] } } }
  }))
  for (const id of ['ok', 'old', 'other']) {
    const { seed } = makeSeed(id, row, groups)
    put(`${root}/${id}/${log}`, Buffer.concat([zstdCompressSync(jsonLines([{ id, version: 4 }])), zstdCompressSync(jsonLines(seed))]))
  }
  mkdirSync(join(home, root, 'link'))
  symlinkSync(join(home, root, 'ok', log), join(home, root, 'link', log))
  return (name, args) => {
    const result = run('dsh-reader/reader.mjs', jsonLines([{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }]))
    assert.equal(result.status, 0, result.stderr)
    return JSON.parse(JSON.parse(result.stdout).result.content[0].text)
  }
}

test('Reader lists only eligible sessions and rejects unregistered, archived or linked logs', t => {
  const call = reader(t)
  const listed = call('dsh_list_sessions', {})
  assert.deepEqual(listed.sessions.map(s => s.id), ['ok'])
  for (const id of ['old', 'link', 'other', '../sample']) assert.ok(call('dsh_read_session', { id }).error)
})

test('Reader searches a workspace and reads a Porter seed across zstd frames', t => {
  const call = reader(t)
  assert.equal(call('dsh_search_sessions', { workspace: '模拟', query: '回答' }).sessions[0].hit.excerpt, '示范回答')
  assert.equal(call('dsh_search_sessions', { workspace: 'elsewhere', query: '回答' }).total, 0)
  assert.deepEqual(call('dsh_read_session', { id: 'ok' }).messages.map(m => m.text), ['例子', '示范回答'])
  assert.ok(call('dsh_read_session', { id: 'ok', limit: 0 }).error)
})

test('installer generates local paths with spaces and refuses an existing installation', t => {
  const { home, run } = fixture(t)
  const script = 'scripts/install-reader.mjs'
  const installed = run(script)
  assert.equal(installed.status, 0, installed.stderr)
  const dest = join(home, '.gemini/config/plugins/dsh-reader')
  const config = join(dest, 'mcp_config.json')
  assert.deepEqual(JSON.parse(readFileSync(config)).mcpServers['dsh-reader'], { command: process.execPath, args: [join(dest, 'reader.mjs')] })
  writeFileSync(config, 'custom')
  assert.equal(run(script).status, 1)
  assert.equal(readFileSync(config, 'utf8'), 'custom')
  const list = run(join(dest, 'reader.mjs'), jsonLines([{ id: 1, method: 'tools/list' }]))
  assert.equal(JSON.parse(list.stdout).result.tools.length, 3)
})
