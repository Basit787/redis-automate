import { randomUUID } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'
import type { CreateConnectionPayload } from '../../(app)/connections/types/api.types'
import { connectionUrlContext, encryptSecret } from '../_lib/crypto'
import { db } from '../_lib/db'
import { HttpError, readJson, requireString, withUser } from '../_lib/http'
import { withTemporaryClient } from '../_lib/redis/client'
import { helloServer } from '../_lib/redis/info'
import { parseRedisUrl } from '../_lib/redis/url'

const MAX_NAME_LENGTH = 80

/** Saved connections for the signed-in user. The encrypted URL is never selected. */
export const GET = withUser(async ({ user }) => {
  const connections = await db.redisConnection.findMany({
    where: { userId: user.id },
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
    orderBy: [
      { lastConnectedAt: { sort: 'desc', nulls: 'last' } },
      { createdAt: 'desc' },
    ],
  })

  return NextResponse.json(connections)
})

/** Tests a Redis URL, encrypts it and saves it. Only working URLs are saved. */
export const POST = withUser(async ({ request, user }) => {
  const body = await readJson<Partial<CreateConnectionPayload>>(request)
  const name = requireString(body.name, 'Name', MAX_NAME_LENGTH).trim()
  const parsed = parseRedisUrl(requireString(body.url, 'Redis URL'))

  const server = await withTemporaryClient(parsed.href, parsed.db, helloServer)

  // The id is chosen before insert because it is part of the encryption context.
  const id = randomUUID()
  try {
    const connection = await db.redisConnection.create({
      data: {
        id,
        userId: user.id,
        name,
        host: parsed.host,
        port: parsed.port,
        username: parsed.username,
        tls: parsed.tls,
        defaultDb: parsed.db,
        encryptedUrl: encryptSecret(
          parsed.href,
          connectionUrlContext(user.id, id),
        ),
        lastConnectedAt: new Date(),
      },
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

    return NextResponse.json({ connection, server }, { status: 201 })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new HttpError(409, `You already have a connection named "${name}".`)
    }
    throw error
  }
})
