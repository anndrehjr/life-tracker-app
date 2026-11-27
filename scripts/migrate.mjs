#!/usr/bin/env node
/**
 * Aplica db/migrations/*.sql em ordem alfabética, uma única vez cada (registro em _migrations).
 *   DATABASE_URL=postgresql://... npm run db:migrate
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

if (!process.env.DATABASE_URL) throw new Error('Defina DATABASE_URL.')
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
await client.query('CREATE TABLE IF NOT EXISTS _migrations (arquivo text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())')
const done = new Set((await client.query('SELECT arquivo FROM _migrations')).rows.map((r) => r.arquivo))
for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(file)) { console.log(`= ${file} (já aplicada)`); continue }
  await client.query(readFileSync(join(dir, file), 'utf8'))
  await client.query('INSERT INTO _migrations (arquivo) VALUES ($1)', [file])
  console.log(`+ ${file}`)
}
await client.end()
