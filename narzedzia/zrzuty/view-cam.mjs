import { chromium } from 'playwright'
// usage: node view.mjs out.png width height whiteRace blackRace
const [out, w = '1280', h = '800', wr = 'Krasnoludy', br = 'Orkowie'] = process.argv.slice(2)
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: +w, height: +h } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.goto('http://localhost:5173/?cam=' + (process.env.CAM || ''))
await page.waitForTimeout(500)
await page.getByText('Na jednym telefonie').click(); await page.waitForTimeout(400); await page.getByLabel(wr).click(); await page.getByLabel(br).click()

await page.getByRole('button', { name: 'Graj' }).click()
await page.waitForTimeout(16000)
await page.screenshot({ path: out })
console.log('errors:', errors.join('\n') || 'none')
await browser.close()
