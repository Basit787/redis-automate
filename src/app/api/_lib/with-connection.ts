import 'server-only'
import type { RedisConnection } from '@prisma/client'
import type Redis from 'ioredis'
import type { NextRequest } from 'next/server'
import type { SessionUser } from './auth'
import { connectionUrlContext, decryptSecret } from './crypto'
import { db } from './db'
import { HttpError, withUser } from './http'
import { getPooledClient } from './redis/client'
import { parseDbParam } from './redis/url'

/** Matches Next's RouteContext for every route under /api/connections/[connectionId]. */
export type ConnectionRouteContext = {
  params: Promise<{ connectionId: string }>
}

type ConnectionHandlerArgs = {
  request: NextRequest
  user: SessionUser
  connection: RedisConnection
  db: number
  href: string
  redis: Redis
}

/** Refresh "last connected" at most this often, so polling doesn't write on every request. */
const LAST_CONNECTED_THROTTLE_MS = 60_000

/**
 * Route guard for anything that talks to a saved Redis: requires a session,
 * loads the connection only if it belongs to the user (404 otherwise, never
 * 403, so ids don't leak), decrypts its URL on the server and hands the route
 * a pooled client for the `?db=` it asked for.
 */
export const withConnection = (
  handler: (args: ConnectionHandlerArgs) => Promise<Response>,
) =>
  withUser<ConnectionRouteContext>(async ({ request, ctx, user }) => {
    const { connectionId } = await ctx.params
    const connection = await db.redisConnection.findFirst({
      where: { id: connectionId, userId: user.id },
    })
    if (!connection) {
      throw new HttpError(404, 'This connection does not exist or was deleted.')
    }

    const dbIndex = parseDbParam(
      request.nextUrl.searchParams.get('db'),
      connection.defaultDb,
    )

    let href: string
    try {
      href = decryptSecret(
        connection.encryptedUrl,
        connectionUrlContext(user.id, connection.id),
      )
    } catch {
      throw new HttpError(
        500,
        'This connection could not be decrypted. The server encryption key may have changed; delete and re-add it.',
      )
    }

    const redis = await getPooledClient(connection.id, href, dbIndex)

    const lastConnected = connection.lastConnectedAt?.getTime() ?? 0
    if (Date.now() - lastConnected > LAST_CONNECTED_THROTTLE_MS) {
      // Fire and forget: a failed timestamp update shouldn't fail the request.
      db.redisConnection
        .update({
          where: { id: connection.id },
          data: { lastConnectedAt: new Date() },
        })
        .catch(() => {})
    }

    return handler({ request, user, connection, db: dbIndex, href, redis })
  })
