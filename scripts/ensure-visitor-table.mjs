import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const sql = readFileSync(new URL('../prisma/site-visitor.sql', import.meta.url), 'utf8')

export async function ensureVisitorTable({
  env = process.env,
  createClient = url => new PrismaClient({ datasources: { db: { url } } }),
  log = console.info
} = {}) {
  const url = env.PRISMA_DATABASE_URL ?? env.POSTGRES_URL ?? env.DATABASE_URL ?? env.POSTGRES_PRISMA_URL
  if (!url?.trim()) {
    if (env.VERCEL_ENV === 'production') throw new Error('Production visitor database is not configured')
    log('Visitor statistics: no database configured; skipping table setup.')
    return false
  }
  const client = createClient(url)
  try {
    // Fixed, repository-owned SQL: only CREATE TABLE IF NOT EXISTS.
    // Running this on later deployments preserves all recorded visitors.
    await client.$executeRawUnsafe(sql)
    log('Visitor statistics: database table is ready.')
    return true
  } finally {
    await client.$disconnect()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  ensureVisitorTable().catch(() => {
    console.error('Visitor statistics setup failed. Check the database connection and CREATE TABLE permission. Existing data has not been reset.')
    process.exitCode = 1
  })
}
