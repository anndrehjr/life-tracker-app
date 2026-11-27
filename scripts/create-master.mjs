#!/usr/bin/env node
/**
 * Cria a conta Master (super administrador da plataforma), sem tenant.
 *   DATABASE_URL=... MASTER_EMAIL=voce@exemplo.com MASTER_PASSWORD='senha-longa' npm run create-master
 * A senha vem de variável de ambiente (não fica no histórico de argumentos) e é gravada com bcrypt (custo 12).
 */
import bcrypt from 'bcryptjs'
import pg from 'pg'

const { DATABASE_URL, MASTER_EMAIL, MASTER_PASSWORD } = process.env
if (!DATABASE_URL || !MASTER_EMAIL || !MASTER_PASSWORD) throw new Error('Defina DATABASE_URL, MASTER_EMAIL e MASTER_PASSWORD.')
if (MASTER_PASSWORD.length < 12) throw new Error('Use uma senha com 12 ou mais caracteres.')
const client = new pg.Client({ connectionString: DATABASE_URL })
await client.connect()
const hash = await bcrypt.hash(MASTER_PASSWORD, 12)
const res = await client.query(
  `INSERT INTO users (tenant_id, nome, email, senha_hash, role, ativo) VALUES (NULL, 'Master', $1, $2, 'master', true)
   ON CONFLICT DO NOTHING RETURNING id`, [MASTER_EMAIL.toLowerCase(), hash])
console.log(res.rowCount ? `Conta Master criada: ${MASTER_EMAIL}` : 'Já existe uma conta com esse e-mail; nada foi alterado.')
await client.end()
