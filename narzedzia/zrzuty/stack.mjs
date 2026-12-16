import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const files = process.argv.slice(3)
const html = `<body style="margin:0;background:#222;display:flex;flex-direction:column;align-items:flex-start;gap:6px">${files.map(f => `<img src="file://${f}">`).join('')}</body>`
writeFileSync('/private/tmp/claude-501/s/208823042833/scratchpad/s.html', html)
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 640 } })
await p.goto('file:///private/tmp/claude-501/s/208823042833/scratchpad/s.html'); await p.waitForTimeout(400)
await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close()
