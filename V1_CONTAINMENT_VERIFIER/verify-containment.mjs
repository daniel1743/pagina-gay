#!/usr/bin/env node
/**
 * Verificador POST-CONTENCIÓN de la exposición de credenciales IA en V1 Firebase Hosting.
 *
 * Gate que lo introduce: V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1
 * Recon que lo precede:  V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1
 *
 * READ-ONLY. Sólo GET no autenticados. Nunca imprime el valor de una credencial:
 * informa conteos, longitudes y prefijos SHA-256.
 *
 * Uso:
 *   node V1_CONTAINMENT_VERIFIER/verify-containment.mjs
 *   node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --json
 *   node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE|DISABLED|ANY
 *
 * Códigos de salida: 0 PASS · 1 FAIL · 2 error de entorno.
 */

import { createHash } from 'node:crypto'

const HOSTS = ['https://chat-gay-3016f.web.app', 'https://chat-gay-3016f.firebaseapp.com']
const CANONICAL = 'https://chactivo.com'

/** Hashes conocidos del incidente. Ninguno debe volver a servirse. */
const KNOWN_INCIDENT_HASHES = {
  // cuerpo servido (Accept-Encoding: identity) del entry comprometido
  '75733271a58aa416b4500bba730fddd3b88d618b4d2b0bc2f5d0985988cd53ad': 'ENTRY_LEGACY (identity)',
  // misma entidad, representación gzip — es además el ETag que sirve Firebase
  '5fbfe798f462235b2235ab07946eddccb946b10273c4727b24723dc7e5436b6f': 'ENTRY_LEGACY (gzip/ETag)',
  // AdminPage del mismo build
  '4b2c74a765e9d318ba5bf18aa064aa845fa5a558a353fca5de291ccd8822e272': 'ADMIN_LEGACY',
  // shell HTML del build de abril
  '84e47b9ee81bf8f20111b43df6991fed9bbcd37da73daa011856535690add17d': 'SHELL_LEGACY',
}

/** Prefijos SHA-256 de los valores literales del incidente (nunca el valor). */
const KNOWN_SECRET_HASHES = {
  '86157308': 'OPENAI',
  '4e6094ff': 'DEEPSEEK',
  'cc5e7b6d': 'QWEN_DASHSCOPE',
}

/** Huella del candidato aprobado (tombstone). */
const EXPECTED_TOMBSTONE_INDEX_SHA256 =
  '04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe'

/** Helper de Auth que debe seguir vivo si el sitio se conserva. */
const EXPECTED_AUTH_HANDLER_SHA256 =
  'ce225ee3bd2a8ad914e3da1ad3c2fb7dfb42e901d54d358b718c449eededb254'

const SK_RE = /sk-[A-Za-z0-9_-]{20,}/g
const CHUNK_RE = /["'`](?:\.\/|\/assets\/)([A-Za-z0-9_.-]+\.js)["'`]/g
const MAX_CHUNKS = 300
const TIMEOUT_MS = 30000

const argv = process.argv.slice(2)
const asJson = argv.includes('--json')
const expectArg = (argv.find((a) => a.startsWith('--expect=')) || '--expect=ANY').split('=')[1]
const EXPECT = ['TOMBSTONE', 'DISABLED', 'ANY'].includes(expectArg) ? expectArg : null
if (!EXPECT) {
  console.error('uso: --expect=TOMBSTONE|DISABLED|ANY')
  process.exit(2)
}

const results = []
function record(id, status, detail) {
  results.push({ id, status, detail })
}

async function get(url, { identity = true } = {}) {
  const headers = { 'User-Agent': 'chactivo-containment-verifier/1.0' }
  if (identity) headers['Accept-Encoding'] = 'identity'
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal, redirect: 'follow' })
    const buf = Buffer.from(await res.arrayBuffer())
    return {
      ok: true,
      status: res.status,
      type: (res.headers.get('content-type') || '').split(';')[0].trim(),
      etag: (res.headers.get('etag') || '').replace(/"/g, ''),
      sha256: sha256(buf),
      bytes: buf.length,
      body: buf,
    }
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) }
  } finally {
    clearTimeout(timer)
  }
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

function scanSecretRefs(body) {
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body)
  const found = text.match(SK_RE) || []
  const known = []
  for (const value of found) {
    const prefix = sha256(Buffer.from(value, 'utf8')).slice(0, 8)
    known.push(KNOWN_SECRET_HASHES[prefix] || 'UNKNOWN_LITERAL')
  }
  return { count: found.length, known }
}

async function auditFirebaseHost(base) {
  const report = { base, state: null, html: null, entry: null, chunks_scanned: 0, secret_refs: 0 }

  // 1. HTML raíz
  const root = await get(base + '/')
  if (!root.ok) {
    record(`HOST_${base}`, 'FAIL', `error de red: ${root.error}`)
    return report
  }
  report.html = { status: root.status, type: root.type, sha256: root.sha256, bytes: root.bytes }

  const gone = root.status === 404 || root.status === 410 || root.status === 503
  const isTombstone = root.status === 200 && root.sha256 === EXPECTED_TOMBSTONE_INDEX_SHA256
  const looksLikeApp = root.type === 'text/html' && Buffer.from(root.body).includes('/assets/index-')

  if (isTombstone) report.state = 'TOMBSTONE'
  else if (gone) report.state = 'GONE'
  else if (looksLikeApp) report.state = 'APP_STILL_SERVED'
  else report.state = 'OTHER'

  record(
    `HOST_${base}_STATE`,
    report.state === 'APP_STILL_SERVED' ? 'FAIL' : 'PASS',
    `state=${report.state} http=${root.status} type=${root.type} sha256=${root.sha256.slice(0, 16)}… bytes=${root.bytes}`,
  )

  if (EXPECT !== 'ANY' && report.state !== (EXPECT === 'TOMBSTONE' ? 'TOMBSTONE' : 'GONE')) {
    record(`HOST_${base}_EXPECTATION`, 'FAIL', `esperado=${EXPECT} medido=${report.state}`)
  }

  // 2. Entry referenciado (si queda alguno)
  const html = Buffer.from(root.body).toString('utf8')
  const entryMatch = html.match(/\/assets\/(index-[A-Za-z0-9_-]+\.js)/)
  if (entryMatch) {
    const entryUrl = `${base}/assets/${entryMatch[1]}`
    const entry = await get(entryUrl)
    report.entry = {
      url: entryUrl,
      status: entry.status,
      type: entry.type,
      sha256: entry.sha256,
      bytes: entry.bytes,
    }
    const isJs = entry.type.includes('javascript')
    const incident = KNOWN_INCIDENT_HASHES[entry.sha256]
    record(
      `HOST_${base}_ENTRY`,
      isJs && !incident ? 'PASS' : 'FAIL',
      `entry=${entryMatch[1]} http=${entry.status} type=${entry.type} sha256=${entry.sha256.slice(0, 16)}…` +
        (incident ? ` INCIDENTE=${incident}` : ''),
    )
    if (isJs) {
      const scan = scanSecretRefs(entry.body)
      report.secret_refs += scan.count
      record(
        `HOST_${base}_ENTRY_SECRETS`,
        scan.count === 0 ? 'PASS' : 'FAIL',
        `sk_literals=${scan.count} clases=${JSON.stringify(scan.known)}`,
      )
      // 3. Clausura de chunks (sin recontar el entry)
      const queue = []
      for (const m of Buffer.from(entry.body).toString('utf8').matchAll(CHUNK_RE)) {
        if (m[1] !== entryMatch[1]) queue.push(m[1])
      }
      const seen = new Set([entryMatch[1]])
      while (queue.length && seen.size < MAX_CHUNKS) {
        const name = queue.shift()
        if (seen.has(name)) continue
        seen.add(name)
        const c = await get(`${base}/assets/${name}`)
        if (!c.ok || !c.type.includes('javascript')) continue
        report.chunks_scanned++
        const s = scanSecretRefs(c.body)
        report.secret_refs += s.count
        if (s.count > 0) record(`CHUNK_${base}_${name}`, 'FAIL', `sk_literals=${s.count} clases=${JSON.stringify(s.known)}`)
        for (const m of Buffer.from(c.body).toString('utf8').matchAll(CHUNK_RE)) {
          if (!seen.has(m[1]) && !queue.includes(m[1])) queue.push(m[1])
        }
      }
      record(`HOST_${base}_CHUNKS`, 'PASS', `chunks_escaneados=${report.chunks_scanned} literales=${report.secret_refs}`)
    }
  } else {
    record(`HOST_${base}_ENTRY`, 'PASS', 'ningún entry JS referenciado por el HTML servido')
  }

  // 4. Bundle histórico por ruta directa — debe NO ser JS
  for (const legacy of ['index-e693f9b3.js', 'AdminPage-ee2b8ac5.js', 'index-bc764c90.js', 'AdminPage-4fc558c7.js']) {
    const r = await get(`${base}/assets/${legacy}`)
    const served = r.ok && r.type.includes('javascript')
    // Un hash del incidente sólo cuenta si se sirve COMO JavaScript: el shell HTML
    // devuelto por la reescritura SPA no es un bundle y lo juzga la comprobación de estado.
    const incident = served ? KNOWN_INCIDENT_HASHES[r.sha256] : null
    record(
      `HOST_${base}_LEGACY_${legacy}`,
      served || incident ? 'FAIL' : 'PASS',
      `http=${r.ok ? r.status : 'ERR'} type=${r.ok ? r.type : '-'} sha256=${r.ok ? r.sha256.slice(0, 16) + '…' : '-'}`,
    )
  }

  // 5. Helper de Auth (dependencia que no debe romperse si el sitio se conserva)
  const handler = await get(`${base}/__/auth/handler`)
  const handlerOk = handler.ok && handler.sha256 === EXPECTED_AUTH_HANDLER_SHA256
  const handlerGone = !handler.ok || handler.status === 404
  record(
    `HOST_${base}_AUTH_HANDLER`,
    report.state === 'GONE' ? (handlerGone ? 'PASS' : 'FAIL') : handlerOk ? 'PASS' : 'FAIL',
    `http=${handler.ok ? handler.status : 'ERR'} sha256=${handler.ok ? handler.sha256.slice(0, 16) + '…' : '-'}`,
  )

  return report
}

async function auditCanonical() {
  const root = await get(CANONICAL + '/')
  if (!root.ok || root.status !== 200) {
    record('CANONICAL_HTML', 'FAIL', `http=${root.ok ? root.status : 'ERR'}`)
    return
  }
  const html = Buffer.from(root.body).toString('utf8')
  const entry = html.match(/\/assets\/(index-[A-Za-z0-9_-]+\.js)/)
  const secrets = scanSecretRefs(root.body)
  record(
    'CANONICAL_HTML',
    root.bytes > 10000 && entry && secrets.count === 0 ? 'PASS' : 'FAIL',
    `http=${root.status} bytes=${root.bytes} entry=${entry ? entry[1] : 'NINGUNO'} sk_literals=${secrets.count}`,
  )
  if (entry) {
    const e = await get(`${CANONICAL}/assets/${entry[1]}`)
    const s = e.ok && e.type.includes('javascript') ? scanSecretRefs(e.body) : { count: -1, known: [] }
    record(
      'CANONICAL_ENTRY',
      e.ok && e.status === 200 && e.type.includes('javascript') && s.count === 0 ? 'PASS' : 'FAIL',
      `http=${e.ok ? e.status : 'ERR'} type=${e.ok ? e.type : '-'} sha256=${e.ok ? e.sha256.slice(0, 16) + '…' : '-'} sk_literals=${s.count}`,
    )
  }
}

async function main() {
  const reports = []
  for (const host of HOSTS) reports.push(await auditFirebaseHost(host))
  await auditCanonical()

  const activeSecretRefs = reports.reduce((n, r) => n + (r.secret_refs || 0), 0)
  record(
    'ACTIVE_SECRET_REFERENCES',
    activeSecretRefs === 0 ? 'PASS' : 'FAIL',
    `total=${activeSecretRefs} (esperado: 0)`,
  )

  const failed = results.filter((r) => r.status === 'FAIL')
  const payload = {
    gate: 'V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1',
    expect: EXPECT,
    hosts: reports,
    active_secret_references: activeSecretRefs,
    checks: results,
    verdict: failed.length === 0 ? 'PASS' : 'FAIL',
    failures: failed.map((f) => f.id),
  }

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2))
  } else {
    for (const r of results) {
      console.log(`${r.status === 'PASS' ? 'ok  ' : 'FAIL'}  ${r.id}  ${r.detail}`)
    }
    console.log('')
    console.log(`ACTIVE_SECRET_REFERENCES = ${activeSecretRefs}`)
    console.log(`VEREDICTO                 = ${payload.verdict}`)
    if (failed.length) console.log(`fallos                    = ${failed.map((f) => f.id).join(', ')}`)
  }

  process.exit(failed.length === 0 ? 0 : 1)
}

main().catch((err) => {
  console.error('ERROR DE ENTORNO:', err && err.message ? err.message : err)
  process.exit(2)
})
