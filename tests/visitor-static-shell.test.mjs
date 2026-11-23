import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

test('static HTML build injects the shared visitor script exactly once', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'amz-visitor-shell-'))
  try {
    const entries = JSON.parse(fs.readFileSync(new URL('../src/config/static-seo.json', import.meta.url)))
    const pagePath = Object.keys(entries).find(key => key.endsWith('.html'))
    assert.ok(pagePath)
    const output = path.join(directory, 'public', pagePath.replace(/^\//, ''))
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.writeFileSync(output, '<html><head><title>Tool</title></head><body><main>Tool</main><footer>Copyright</footer></body></html>')
    const script = fileURLToPath(new URL('../scripts/inject-static-analytics.mjs', import.meta.url))
    execFileSync(process.execPath, [script], { cwd: directory })
    execFileSync(process.execPath, [script], { cwd: directory })
    const html = fs.readFileSync(output, 'utf8')
    assert.equal(html.match(/src="\/visitor-counter.js"/g)?.length, 1)
    assert.ok(html.includes('<footer>Copyright</footer>'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})
