import { NextResponse } from 'next/server'
import type {
  FlushDatabasePayload,
  FlushDatabaseResult,
} from '../../../../(app)/connections/[connectionId]/memory/types/api.types'
import { HttpError, readJson } from '../../../_lib/http'
import { withConnection } from '../../../_lib/with-connection'

/**
 * Deletes every key in the selected database (FLUSHDB ASYNC). The body must
 * repeat the database number, so a stale tab can't empty the wrong one.
 */
export const POST = withConnection(async ({ request, redis, db }) => {
  const body = await readJson<Partial<FlushDatabasePayload>>(request)
  if (body.confirmDb !== db) {
    throw new HttpError(400, `Type ${db} to confirm which database to empty.`)
  }

  const keysBefore = await redis.dbsize()
  try {
    await redis.flushdb('ASYNC')
  } catch (error) {
    if (
      error instanceof Error &&
      /NOPERM|unknown (sub)?command|not (allowed|available|supported)|disabled/i.test(
        error.message,
      )
    ) {
      throw new HttpError(403, 'This server does not allow FLUSHDB.')
    }
    throw error
  }

  const result: FlushDatabaseResult = { db, keysBefore }
  return NextResponse.json(result)
})
