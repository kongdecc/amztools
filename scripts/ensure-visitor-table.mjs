import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const sql = readFileSync(new URL('../prisma/site-visitor.sql', import.meta.url), 'utf8')

export function databaseCandidates(env) {
  const keys = ['DIRECT_URL', 'POSTGRES_URL_NON_POOLING', 'POSTGRES_URL', 'DATABASE_URL', 'POSTGRES_PRISMA_URL', 'PRISMA_DATABASE_URL']
  const seen = new Set()
  return keys.flatMap(key => {
    const url = env[key]?.trim()
    if (!url || seen.has(url)) return []
    seen.add(url)
    return [{ key, url }]
  })
}

export function safeDatabaseError(error, env) {
  let message = String(error?.meta?.message || error?.message || 'Unknown database error')
  const secrets = []
  for (const { url } of databaseCandidates(env)) {
    secrets.push(url)
    try {
      const parsed = new URL(url)
      if (parsed.password) secrets.push(parsed.password, decodeURIComponent(parsed.password))
      for (const key of ['api_key', 'token', 'password']) {
        if (parsed.searchParams.get(key)) secrets.push(parsed.searchParams.get(key))
      }
    } catch { /* A malformed URL is still redacted in full above. */ }
  }
  for (const secret of secrets.sort((a, b) => b.length - a.length)) {
    message = message.split(secret).join('[redacted]')
  }
  message = message.replace(/(?:postgres(?:ql)?|prisma(?:\+postgres)?|https?):\/\/[^\s"'`]+/gi, '[redacted-url]')
  const code = String(error?.code || error?.errorCode || '').replace(/[^a-z0-9_-]/gi, '')
  return `${code ? code + ': ' : ''}${message.trim().slice(-1200)}`
}

export async function ensureVisitorTable({
  env = process.env,
  createClient = url => new PrismaClient({ datasources: { db: { url } } }),
  log = console.info,
  warn = console.warn
} = {}) {
  const candidates = databaseCandidates(env)
  if (!candidates.length) {
    if (env.VERCEL_ENV === 'production') throw new Error('Production visitor database is not configured')
    log('Visitor statistics: no database configured; skipping table setup.')
    return false
  }
  let lastError
  for (const { key, url } of candidates) {
    let client
    try {
      // Schema setup prefers the existing direct connection over Accelerate.
      client = createClient(url)
      // Fixed, repository-owned SQL; recorded visitors are never reset.
      await client.$executeRawUnsafe(sql)
      log(`Visitor statistics: database table is ready (${key}).`)
      return true
    } catch (error) {
      lastError = error
      warn(`Visitor statistics: ${key} setup failed: ${safeDatabaseError(error, env)}`)
    } finally {
      if (client) await client.$disconnect().catch(() => {})
    }
  }
  throw lastError
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  ensureVisitorTable().catch(error => {
    console.error(`Visitor statistics setup failed: ${safeDatabaseError(error, process.env)}`)
    if (process.argv.includes('--optional')) {
      console.warn('Continuing the website build. Visitor statistics remain unavailable until database setup succeeds; existing data has not been reset.')
    } else {
      process.exitCode = 1
    }
  })
}
