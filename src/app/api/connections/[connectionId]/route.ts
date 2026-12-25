import { NextResponse } from 'next/server'
import { db } from '../../_lib/db'
import { HttpError, withUser } from '../../_lib/http'
import { evictPooledClients } from '../../_lib/redis/client'
import type { ConnectionRouteContext } from '../../_lib/with-connection'

/** One saved connection (without its URL). */
export const GET = withUser<ConnectionRouteContext>(async ({ ctx, user }) => {
  const { connectionId } = await ctx.params
  const connection = await db.redisConnection.findFirst({
    where: { id: connectionId, userId: user.id },
    select: {
      id: true,
      name: true,
      host: true,
      port: true,
      username: true,
      tls: true,
      defaultDb: true,
      lastConnectedAt: true,
      createdAt: true,
    },
  })
  if (!connection) {
    throw new HttpError(404, 'This connection does not exist or was deleted.')
  }

  return NextResponse.json(connection)
})

/** Deletes the connection and closes any open Redis clients for it. */
export const DELETE = withUser<ConnectionRouteContext>(
  async ({ ctx, user }) => {
    const { connectionId } = await ctx.params
    const { count } = await db.redisConnection.deleteMany({
      where: { id: connectionId, userId: user.id },
    })
    evictPooledClients(connectionId)
    if (count === 0) {
      throw new HttpError(404, 'This connection does not exist or was deleted.')
    }

    return NextResponse.json({ id: connectionId })
  },
)
