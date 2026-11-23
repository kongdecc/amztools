import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const script = fs.readFileSync(new URL('../public/visitor-counter.js', import.meta.url), 'utf8')
const id = '12345678-1234-4123-8123-123456789abc'
const interval = 1800000

function browser({ stored, hidden = false, fail = false, path = '/', embedded = false } = {}) {
  let now = 1800000000000
  let value = stored ? JSON.stringify(stored) : null
  const calls = []
  const node = { textContent: '—' }
  const events = {}
  let tick
  const document = {
    hidden,
    body: {},
    querySelectorAll: () => [node],
    addEventListener: (type, fn) => { events[type] = fn }
  }
  const window = { addEventListener() {} }
  window.self = window
  window.top = embedded ? {} : window
  const context = vm.createContext({
    window, document, location: { pathname: path },
    Date: class extends Date { static now() { return now } },
    localStorage: { getItem: () => value, setItem: (_, data) => { value = data } },
    crypto: { randomUUID: () => id },
    MutationObserver: class { observe() {} },
    setInterval: (fn, delay) => { assert.equal(delay, interval); tick = fn },
    fetch: async (url, options) => {
      calls.push(options?.method || 'GET')
      return {
        ok: !fail,
        json: async () => ({ total: 1234, updatedAt: new Date(now).toISOString() })
      }
    }
  })
  vm.runInContext(script, context)
  return {
    calls, node, document, events,
    tick: () => tick(),
    advance: (ms) => { now += ms },
    state: () => JSON.parse(value),
    ready: () => new Promise(resolve => setImmediate(resolve))
  }
}

test('first visitor registers once; repeat reads happen only after 30 minutes', async () => {
  const page = browser()
  await page.ready()
  assert.deepEqual(page.calls, ['POST', 'GET'])
  assert.equal(page.node.textContent, '1,234')
  assert.equal(page.state().registered, true)
  await page.tick()
  assert.equal(page.calls.length, 2)
  page.advance(interval)
  await page.tick()
  assert.deepEqual(page.calls, ['POST', 'GET', 'GET'])
})

test('reload reuses browser identity, registration and cached number', async () => {
  const page = browser({ stored: { id, registered: true, total: 456, fetchedAt: 1800000000000 } })
  await page.ready()
  assert.deepEqual(page.calls, [])
  assert.equal(page.node.textContent, '456')
})

test('hidden pages pause; becoming visible refreshes expired counts', async () => {
  const page = browser({ hidden: true, stored: { id, registered: true, total: 3, fetchedAt: 1799990000000 } })
  await page.ready()
  assert.deepEqual(page.calls, [])
  page.document.hidden = false
  page.events.visibilitychange()
  await page.ready()
  assert.deepEqual(page.calls, ['GET'])
})

test('database failure preserves placeholder and does not repeatedly retry', async () => {
  const page = browser({ fail: true })
  await page.ready()
  assert.equal(page.node.textContent, '—')
  assert.deepEqual(page.calls, ['POST'])
  await page.tick()
  assert.equal(page.calls.length, 1)
  page.advance(interval)
  await page.tick()
  assert.deepEqual(page.calls, ['POST', 'POST'])
})

test('admin and embedded tools never register or poll', async () => {
  for (const options of [{ path: '/admin/settings' }, { embedded: true }]) {
    const page = browser(options)
    await page.ready()
    assert.deepEqual(page.calls, [])
  }
})
