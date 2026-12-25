import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Encrypts secrets at rest with AES-256-GCM.
 *
 * Payload format: `v1.<iv>.<authTag>.<ciphertext>` (base64url parts).
 * `context` is bound as associated data: decrypting with a different context
 * fails, so a ciphertext copied to another user's row is useless.
 */

const ALGORITHM = 'aes-256-gcm'
const VERSION = 'v1'
const IV_BYTES = 12

const loadKey = (): Buffer => {
  const raw = process.env.CONNECTION_ENCRYPTION_KEY
  if (!raw) {
    throw new Error(
      'CONNECTION_ENCRYPTION_KEY is not set. Generate one with `openssl rand -base64 32`.',
    )
  }
  const key = Buffer.from(raw, 'base64')
  if (key.length !== 32) {
    throw new Error(
      'CONNECTION_ENCRYPTION_KEY must be 32 bytes, base64-encoded.',
    )
  }
  return key
}

export const encryptSecret = (plaintext: string, context: string): string => {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, loadKey(), iv)
  cipher.setAAD(Buffer.from(context, 'utf8'))
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])
  const tag = cipher.getAuthTag()
  return [VERSION, iv, tag, ciphertext]
    .map((part) =>
      typeof part === 'string' ? part : part.toString('base64url'),
    )
    .join('.')
}

export const decryptSecret = (payload: string, context: string): string => {
  const [version, iv, tag, ciphertext] = payload.split('.')
  if (version !== VERSION || !iv || !tag || !ciphertext) {
    throw new Error('Unrecognised encrypted payload')
  }
  const decipher = createDecipheriv(
    ALGORITHM,
    loadKey(),
    Buffer.from(iv, 'base64url'),
  )
  decipher.setAAD(Buffer.from(context, 'utf8'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8')
}

/** Associated data for a saved Redis URL: ties the ciphertext to its owner and row. */
export const connectionUrlContext = (userId: string, connectionId: string) =>
  `redis-connection:${userId}:${connectionId}`
