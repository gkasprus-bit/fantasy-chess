import { chromium } from 'playwright'
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 730 } })
const errors = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
// Fresh browser: nothing cached, like the first start
await p.goto('http://localhost:5173/'); await p.waitForTimeout(800)
await p.getByText('Na jednym telefonie').click(); await p.waitForTimeout(400)
await p.getByLabel('Krasnoludy').click(); await p.getByLabel('Orkowie').click()
await p.getByRole('button', { name: 'Graj' }).click()
const t0 = Date.now(); const log = []
for (let i = 0; i < 36; i++) {
  const s = await p.evaluate(() => ({ overlay: document.querySelector('.welcome-overlay')?.className ?? 'none', walking: window.__game.pieces.filter(x => x.motion && Number.isFinite(x.motion.start)).length }))
  log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s.overlay} started:${s.walking}`)
  if (i === 1) await p.screenshot({ path: 'w-loading.png' })
  if (s.overlay.endsWith(' war') && !log.some(l => l.startsWith('shot'))) { await p.waitForTimeout(700); await p.screenshot({ path: 'w-war.png' }); log.push('shot') }
  const txt = await p.evaluate(() => document.querySelector('.welcome-overlay h1')?.textContent ?? '')
  if (txt) log[log.length - 1] += ' [' + txt + ']'
  await p.waitForTimeout(500)
}
await p.screenshot({ path: 'w-after.png' })
console.log(log.filter((l, i) => i === 0 || l.split(' ').slice(1).join(' ') !== (log[i - 1] || '').split(' ').slice(1).join(' ')).join('\n'))
console.log('errors:', errors.join('\n') || 'none'); await b.close()
