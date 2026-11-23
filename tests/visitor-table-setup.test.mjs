import test from 'node:test'
import assert from 'node:assert/strict'
import { ensureVisitorTable } from '../scripts/ensure-visitor-table.mjs'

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

test('failed setup propagates the error to stop deployment and closes the connection', async () => {
  let disconnected = false
  await assert.rejects(ensureVisitorTable({
    env: { DATABASE_URL: 'test-only' }, log() {},
    createClient: () => ({
      async $executeRawUnsafe() { throw new Error('permission denied') },
      async $disconnect() { disconnected = true }
    })
  }), /permission denied/)
  assert.equal(disconnected, true)
})
