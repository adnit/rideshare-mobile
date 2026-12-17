// Java 14 · Tri rastet e pranimit.
// Kalojnë nëpër Route Handler-in real, kodin real në src/lib dhe funksionin real prano_kerkesen.
// Zëvendësohen vetëm dy gjëra: databaza (PGlite, Postgres në memorie, e ndërtuar nga skedarët e skemës)
// dhe sesioni i hyrjes (në vend të GitHub). Databaza Neon nuk preket.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
for (const f of ['schema.sql', 'schema-java05.sql', 'schema-java09.sql', 'schema-java10.sql', 'schema-java11.sql'])
  await db.exec(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))

globalThis.__sql = async (strings, ...values) => (await db.sql(strings, ...values)).rows
const stub = (kodi) => ({ url: `data:text/javascript,${encodeURIComponent(kodi)}`, shortCircuit: true })
const stubs = {
  'server-only': '',
  './db': 'export const getSql = () => globalThis.__sql',
  './auth': 'export const authOptions = {}',
  'next-auth': 'export const getServerSession = async () => ({ user: globalThis.__perdoruesi })',
}
registerHooks({
  resolve(specifier, context, next) {
    if (specifier in stubs) return stub(stubs[specifier])
    if (specifier.startsWith('@/')) return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context)
    if (specifier.startsWith('./') && context.parentURL?.includes('/src/lib/')) return next(`${specifier}.ts`, context)
    return next(specifier, context)
  },
})
const { POST } = await import('../src/app/api/kerkesat/[id]/prano/route.ts')

const driton = { id: '101', name: 'Driton' }
const beni = { id: '102', name: 'Beni' }

async function prano(perdoruesi, kerkesa) {
  globalThis.__perdoruesi = perdoruesi
  const r = await POST(new Request('http://test.local', { method: 'POST' }), { params: Promise.resolve({ id: kerkesa }) })
  return r.status
}

async function gjendja(kerkesa) {
  const { rows } = await db.query(
    `SELECT k.statusi, u.vende FROM kerkesat k JOIN udhetimet u ON u.id = k.udhetim_id WHERE k.id = $1`, [kerkesa])
  return rows[0]
}

// Para çdo testi: U7 e Dritonit me një vend, U9 e Benit, kërkesat K1 (Era) dhe K2 (Arta) në pritje.
beforeEach(async () => {
  await db.exec(`
    TRUNCATE njoftimet, kerkesat, preferimet, udhetimet, profilet;
    INSERT INTO profilet (github_id, emri, roli) VALUES
      ('101', 'Driton', 'shofer'), ('102', 'Beni', 'shofer'),
      ('201', 'Era', 'udhetar'), ('202', 'Arta', 'udhetar');
    INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
      ('U7', 'Gjilan', 'AAB', '08:00', 'Stacioni', 1, '101'),
      ('U9', 'Ferizaj', 'AAB', '08:30', 'Qendra', 1, '102');
    INSERT INTO kerkesat (id, udhetim_id, udhetar_id) VALUES (1, 'U7', '201'), (2, 'U7', '202');
  `)
})

test('1: pranimi i vlefshëm konsumon një vend', async () => {
  assert.deepEqual(await gjendja('2'), { statusi: 'ne_pritje', vende: 1 })
  assert.equal(await prano(driton, '2'), 200)
  assert.deepEqual(await gjendja('2'), { statusi: 'pranuar', vende: 0 })
})

test('2: vendi i fundit është zënë, K2 merr 409', async () => {
  assert.equal(await prano(driton, '1'), 200)
  assert.equal(await prano(driton, '2'), 409)
  assert.deepEqual(await gjendja('2'), { statusi: 'ne_pritje', vende: 0 })
})

test('3: shoferi tjetër nuk ka leje, 403', async () => {
  assert.equal(await prano(beni, '2'), 403)
  assert.deepEqual(await gjendja('2'), { statusi: 'ne_pritje', vende: 1 })
})
