import test from 'node:test'
import assert from 'node:assert/strict'
import { ensureVisitorTable, safeDatabaseError } from '../scripts/ensure-visitor-table.mjs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('build without database configuration skips setup without opening a connection', async () => {
  const result = await ensureVisitorTable({
    env: {}, log() {},
    createClient() { throw new Error('must not connect') }
  })
  assert.equal(result, false)
})

test('configured builds use only the additive visitor table SQL and disconnect', async () => {
  const commands = []
  let disconnected = 0
  const options = {
    env: { POSTGRES_PRISMA_URL: 'test-only' }, log() {},
    createClient(url) {
      assert.equal(url, 'test-only')
      return {
        async $executeRawUnsafe(sql) { commands.push(sql) },
        async $disconnect() { disconnected++ }
      }
    }
  }
  assert.equal(await ensureVisitorTable(options), true)
  assert.equal(await ensureVisitorTable(options), true)
  assert.equal(disconnected, 2)
  assert.equal(commands[0], commands[1])
  assert.match(commands[0], /CREATE TABLE IF NOT EXISTS "SiteVisitor"/)
  assert.doesNotMatch(commands[0], /\b(?:DROP|DELETE|TRUNCATE|ALTER)\b/i)
})

test('production without database configuration stops before publishing', async () => {
  await assert.rejects(ensureVisitorTable({
    env: { VERCEL_ENV: 'production' }, log() {},
    createClient() { throw new Error('must not connect') }
  }), /Production visitor database is not configured/)
})

test('manual setup propagates the error and closes the connection', async () => {
  let disconnected = false
  await assert.rejects(ensureVisitorTable({
    env: { DATABASE_URL: 'test-only' }, log() {}, warn() {},
    createClient: () => ({
      async $executeRawUnsafe() { throw new Error('permission denied') },
      async $disconnect() { disconnected = true }
    })
  }), /permission denied/)
  assert.equal(disconnected, true)
})

test('setup prefers POSTGRES_URL over the runtime proxy and tries fallback connections', async () => {
  const tried = []
  let closed = 0
  await ensureVisitorTable({
    env: { PRISMA_DATABASE_URL: 'proxy-test', POSTGRES_URL: 'direct-test' },
    log() {}, warn() {},
    createClient(url) {
      tried.push(url)
      return {
        async $executeRawUnsafe() { if (url === 'direct-test') throw new Error('direct unavailable') },
        async $disconnect() { closed++ }
      }
    }
  })
  assert.deepEqual(tried, ['direct-test', 'proxy-test'])
  assert.equal(closed, 2)
})

test('connection diagnostics retain the error code without printing passwords or API keys', () => {
  const direct = 'postgresql://user:private-password@localhost/test'
  const proxy = 'prisma://example.test/?api_key=private-api-key'
  const message = safeDatabaseError({
    code: 'P1001', message: `Cannot connect ${direct} ${proxy}; password private-password; token private-api-key`
  }, { POSTGRES_URL: direct, PRISMA_DATABASE_URL: proxy })
  assert.match(message, /P1001/)
  assert.doesNotMatch(message, /private-password|private-api-key|postgresql:\/\/|prisma:\/\//)
})

test('optional deployment setup allows the website build to continue on missing production configuration', () => {
  const env = { ...process.env, VERCEL_ENV: 'production' }
  for (const key of ['DIRECT_URL', 'POSTGRES_URL_NON_POOLING', 'POSTGRES_URL', 'DATABASE_URL', 'POSTGRES_PRISMA_URL', 'PRISMA_DATABASE_URL']) delete env[key]
  const script = fileURLToPath(new URL('../scripts/ensure-visitor-table.mjs', import.meta.url))
  const optional = spawnSync(process.execPath, [script, '--optional'], { env, encoding: 'utf8' })
  assert.equal(optional.status, 0)
  assert.match(optional.stderr, /Continuing the website build/)
  assert.match(optional.stderr, /Production visitor database is not configured/)
  const strict = spawnSync(process.execPath, [script], { env, encoding: 'utf8' })
  assert.equal(strict.status, 1)
})
