import { chromium } from 'playwright'
// usage: node shoot.mjs prefix "cam" slow t1,t2,...  (times in real ms after the capture move)
const [prefix, cam, slow = '6', times = '3000,6000,9000,11000', movesArg = 'e2e4,d7d5,e4d5'] = process.argv.slice(2)
const moves = movesArg.split(',').map(m => [m.slice(0,2), m.slice(2,4)])
const last = moves.pop()
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
await page.goto(`http://localhost:5173/?slow=${slow}&cam=${cam}`)
await page.waitForTimeout(500)
await page.locator('.panel').nth(1).getByText('Mroczne elfy').click()
await page.locator('.panel').nth(2).getByText('Krasnoludy').click()
await page.getByText('Graj').click()
await page.waitForTimeout(5000)
for (const [f, t] of moves) {
  await page.evaluate(([f, t]) => window.__game.makeMove(f, t), [f, t])
  await page.waitForFunction(() => document.querySelector('.status')?.textContent && !window.__game.pieces.some(p => p.motion && performance.now() < p.motion.end + 50), null, { timeout: 120000 }).catch(() => {})
  await page.waitForTimeout(1500 * Number(slow))
}
await page.evaluate(([f, t]) => window.__game.makeMove(f, t), last)
const t0 = Date.now()
for (const t of times.split(',').map(Number)) {
  await page.waitForTimeout(Math.max(0, t - (Date.now() - t0)))
  await page.screenshot({ path: `${prefix}-${t}.png` })
}
console.log('errors:', errors.join('\n') || 'none')
await browser.close()
