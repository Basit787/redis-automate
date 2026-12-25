import { NextResponse } from 'next/server'
import type { TestConnectionPayload } from '../../../(app)/connections/types/api.types'
import { readJson, requireString, withUser } from '../../_lib/http'
import { withTemporaryClient } from '../../_lib/redis/client'
import { helloServer } from '../../_lib/redis/info'
import { parseRedisUrl } from '../../_lib/redis/url'

/** Connects to a URL without saving it and reports what's on the other end. */
export const POST = withUser(async ({ request }) => {
  const body = await readJson<Partial<TestConnectionPayload>>(request)
  const parsed = parseRedisUrl(requireString(body.url, 'Redis URL'))
  const server = await withTemporaryClient(parsed.href, parsed.db, helloServer)

  return NextResponse.json(server)
})
