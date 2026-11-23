import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const source = fs.readFileSync(new URL('../src/app/api/visitor-count/route.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
function api({ configured = true, failed = false } = {}) {
  const writes = []
  class NextResponse extends Response {
    static json(body, options) { return Response.json(body, options) }
  }
  const exports = {}
  vm.runInNewContext(compiled, {
    exports, process: { env: configured ? { DATABASE_URL: 'test-only' } : {} },
    require(name) {
      if (name === 'next/server') return { NextResponse }
      if (name === '@/lib/db') return { db: {
        $queryRaw: async () => {
          if (failed) throw new Error('unavailable')
          return [{ total: 42n }]
        },
        $executeRaw: async (strings, ...values) => {
          if (failed) throw new Error('unavailable')
          writes.push(values)
        }
      } }
      throw new Error(name)
    }, URL
  })
  return { ...exports, writes }
}
const request = (body, origin = 'https://example.com') => new Request('https://example.com/api/visitor-count', {
  method: 'POST', headers: { origin }, body
})

test('count responses enable shared 30 minute caching', async () => {
  const response = await api().GET()
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control'), /s-maxage=1800/)
  assert.equal((await response.json()).total, 42)
})

test('missing database or query failure returns uncacheable 503, never a fake zero', async () => {
  for (const config of [{ configured: false }, { failed: true }]) {
    const response = await api(config).GET()
    assert.equal(response.status, 503)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal((await response.json()).total, undefined)
  }
})

test('cross-origin and malformed registrations cannot write to the database', async () => {
  const endpoint = api()
  assert.equal((await endpoint.POST(request('{}', 'https://other.example'))).status, 403)
  for (const body of ['invalid json', '{}', '{"visitorId":"sql injection"}', 'x'.repeat(129)]) {
    assert.equal((await endpoint.POST(request(body))).status, 400)
  }
  assert.equal(endpoint.writes.length, 0)
})

test('valid browser identity uses a parameterized write; failed writes remain retryable', async () => {
  const id = '12345678-1234-4123-8123-123456789abc'
  const endpoint = api()
  assert.equal((await endpoint.POST(request(JSON.stringify({ visitorId: id })))).status, 204)
  assert.equal(endpoint.writes[0][0], id)
  assert.equal((await api({ failed: true }).POST(request(JSON.stringify({ visitorId: id })))).status, 503)
})
