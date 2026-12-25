import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

// Match Next.js: .env.local wins over .env. Neither is committed.
config({ path: ['.env.local', '.env'], quiet: true })

export default defineConfig({
  schema: 'src/prisma/schema.prisma',
  migrations: {
    path: 'src/prisma/migrations',
  },
  datasource: {
    // Not env(): that throws when unset, which breaks `prisma generate` in
    // Docker and CI builds where no database exists. migrate commands still
    // fail with a clear error if it's missing.
    url: process.env.DATABASE_URL,
  },
})
