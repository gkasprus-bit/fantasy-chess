import { writeFileSync } from "node:fs"
import { chromium } from 'playwright'
const files = process.argv.slice(3)
const html = `<body style="margin:0;display:flex;background:#ddd">${files.map(f => `<img src="file://${f}" style="width:640px;height:365px">`).join('')}</body>`
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 640 * files.length, height: 365 } })
writeFileSync("/private/tmp/claude-501/s/208823042833/scratchpad/m.html", html); await p.goto("file:///private/tmp/claude-501/s/208823042833/scratchpad/m.html"); await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2] }); await b.close()
