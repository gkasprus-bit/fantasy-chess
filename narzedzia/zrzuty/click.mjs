import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto('http://localhost:5173/')
await page.waitForTimeout(500)
await page.getByText('Na jednym telefonie').click(); await page.waitForTimeout(400); await page.getByRole('button', { name: 'Graj' }).click()
await page.waitForTimeout(8000)
const at = (x, y, z) => page.evaluate(([x, y, z]) => {
  const c = window.__camera; const v = c.position.clone().set(x, y, z).project(c)
  return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]
}, [x, y, z])
// e2 pawn body, then empty square e4
let [px, py] = await at(0.65, 0.4, 3.25); await page.mouse.click(px, py); await page.waitForTimeout(500)
const sel = await page.evaluate(() => [window.__game.selected, window.__game.legalTargets.join(',')])
;[px, py] = await at(0.65, 0.12, 0.65); await page.mouse.click(px, py); await page.waitForTimeout(3000)
const moved = await page.evaluate(() => window.__game.pieces.some(p => p.square === 'e4'))
console.log('selected', sel, 'pawn on e4:', moved)
await browser.close()
