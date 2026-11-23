import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function requireDatabase() {
  if (![process.env.PRISMA_DATABASE_URL, process.env.POSTGRES_URL, process.env.DATABASE_URL, process.env.POSTGRES_PRISMA_URL].some(value => value?.trim())) {
    throw new Error('Visitor database is not configured')
  }
}

async function getCount() {
  requireDatabase()
  const rows = await db.$queryRaw<Array<{ total: bigint }>>`SELECT COUNT(*) AS total FROM "SiteVisitor"`
  return { total: Number(rows[0].total), updatedAt: new Date().toISOString() }
}

export async function GET() {
  try {
    return NextResponse.json(await getCount(), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=1800' }
    })
  } catch {
    return NextResponse.json({ error: '访问统计暂不可用' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' }
    })
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return new NextResponse(null, { status: 403 })
  }
  let visitorId: unknown
  try {
    const body = await request.text()
    if (body.length > 128) return new NextResponse(null, { status: 400 })
    visitorId = JSON.parse(body).visitorId
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  if (typeof visitorId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
    return new NextResponse(null, { status: 400 })
  }
  try {
    requireDatabase()
    // The primary key makes retries and simultaneous tabs count only once.
    await db.$executeRaw`INSERT INTO "SiteVisitor" ("id") VALUES (${visitorId}) ON CONFLICT ("id") DO NOTHING`
    return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: '访问统计暂不可用' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' }
    })
  }
}
