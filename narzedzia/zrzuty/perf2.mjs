import { chromium } from 'playwright'
// usage: node perf2.mjs whiteRace blackRace [query]
const [w = 'Krasnoludy', b = 'Orkowie', q = ''] = process.argv.slice(2)
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 3 })
await page.goto('http://localhost:5173/?' + q)
await page.waitForTimeout(500)
await page.locator('.panel').nth(1).getByText('Nieumarli').click(); await page.locator('.panel').nth(2).getByText(b).click()
await page.locator('.panel').nth(1).getByText(w).click()
await page.getByText('Graj').click()
await page.waitForTimeout(9000)
const r = await page.evaluate(() => new Promise(res => {
  const gl = window.__gl; gl.info.autoReset = false; let n = 0; let calls = 0, tris = 0; const t0 = performance.now(); const frames = []
  let last = t0
  const f = () => { const t = performance.now(); frames.push(t - last); last = t; n++; calls = gl.info.render.calls; tris = gl.info.render.triangles; gl.info.reset(); if (t - t0 < 4000) requestAnimationFrame(f); else {
    frames.sort((a, b) => a - b)
    let meshes = 0, skinned = 0, casters = 0, lights = 0
    window.__scene.traverse(o => { if (o.isMesh || o.isPoints) { meshes++; if (o.isSkinnedMesh) skinned++; if (o.castShadow) casters++ } if (o.isLight) lights++ })
    res({ fps: n / 4, p95ms: frames[Math.floor(frames.length * 0.95)].toFixed(1), calls, tris, programs: gl.info.programs.length, textures: gl.info.memory.textures, geometries: gl.info.memory.geometries, meshes, skinned, casters, lights })
  } }
  requestAnimationFrame(f)
}))
console.log(w, 'vs', b, q || '', JSON.stringify(r))
await browser.close()
