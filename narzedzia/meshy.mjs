/**
 * Talks to the Meshy API, so Claude can make characters without clicking on the website.
 * The key is read from .env.local (MESHY_API_KEY=...) and is never printed.
 *
 * Commands (run from the project folder):
 *   node narzedzia/meshy.mjs kredyty
 *       how many credits are left
 *   node narzedzia/meshy.mjs biblioteka [search]
 *       list animations (free)
 *   node narzedzia/meshy.mjs obrazek <name> "<prompt>" [style1.png,style2.png]
 *       picture from a description (Nano Banana 2), saved to meshy-robocze/<name>-N.png;
 *       with style pictures (up to 5) the new picture copies their art style (Image to Image)
 *   node narzedzia/meshy.mjs postac <name> <picture.png> <biped|quadruped> <animation ids, comma-separated> [polycount]
 *       picture -> 3D model -> skeleton -> animations -> public/models/<name>.glb (textures shrunk)
 *   node narzedzia/meshy.mjs przedmiot <name> "<prompt>" [polycount]
 *       item (weapon, shield) from a description, no skeleton -> public/models/<name>.glb
 *   node narzedzia/meshy.mjs dokoncz <name> <biped|quadruped> <animation ids>
 *       finish a character whose 3D model is already made (e.g. after an error): skeleton + animations
 *   node narzedzia/meshy.mjs animacje <name> <animation ids>
 *       new set of animations for a character made earlier (uses its saved skeleton)
 *   node narzedzia/meshy.mjs szkielet <name> <model.glb> <biped|quadruped>
 *       skeleton for a model made elsewhere (e.g. on the Meshy website): sends the file itself,
 *       saves public/models/<name>.glb with the skeleton and its walking animation (5 credits;
 *       Meshy gives them back if it can't rig the model)
 *
 * Every finished task is written to narzedzia/meshy-zadania.jsonl (ids, credits used), so a later
 * session can reuse a skeleton for new animations without paying for the model again.
 */
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { extname } from 'node:path'

const BASE = 'https://api.meshy.ai'
const LOG = 'narzedzia/meshy-zadania.jsonl'
const WORK = 'meshy-robocze'

function apiKey() {
  const text = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : ''
  const key = text.match(/^MESHY_API_KEY=(.*)$/m)?.[1]?.trim()
  if (!key) throw new Error('Brak klucza: wpisz MESHY_API_KEY=... w pliku .env.local')
  return key
}

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${apiKey()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json
  try {
    json = JSON.parse(text)
  } catch {
    json = text
  }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${typeof json === 'string' ? json : JSON.stringify(json)}`)
  return { json, retryAfter: Number(res.headers.get('retry-after')) || 0 }
}

const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000))

/** Starts a task and waits until it is done. `kind` is the endpoint name, e.g. "text-to-image". */
async function runTask(kind, body, label) {
  const { json: created } = await api('POST', `/openapi/v2/${kind}`, body)
  const id = created.id ?? created.result
  console.log(`[${label}] zadanie ${id} uruchomione`)
  let last = ''
  for (;;) {
    const { json: task, retryAfter } = await api('GET', `/openapi/v2/tasks/${id}`)
    const status = `${task.status} ${task.progress ?? ''}`
    if (status !== last) console.log(`[${label}] ${status}`)
    last = status
    if (task.status === 'SUCCEEDED') {
      log({ kind, label, id, credits: task.consumed_credits, at: new Date().toISOString() })
      return task
    }
    if (task.status === 'FAILED' || task.status === 'CANCELED') {
      throw new Error(`[${label}] ${task.status}: ${JSON.stringify(task.task_error ?? task)}`)
    }
    await sleep(Math.max(retryAfter, 5))
  }
}

/** One line per finished task. Appending (not rewriting) is safe when several tasks run at once. */
function log(entry) {
  appendFileSync(LOG, JSON.stringify(entry) + '\n')
}

function readLog() {
  return existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []
}

function lastTask(label, kind) {
  return readLog().filter((e) => e.label === label && e.kind === kind).at(-1)
}

async function download(url, file) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`pobieranie ${file}: ${res.status}`)
  writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  console.log(`zapisano ${file}`)
}

function dataUri(file) {
  const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[extname(file).toLowerCase()]
  return `data:${type};base64,${readFileSync(file).toString('base64')}`
}

/** Finds a URL in the task output, wherever Meshy put it. */
function findUrl(output, keys) {
  for (const k of keys) {
    const v = k.split('.').reduce((o, p) => o?.[p], output)
    if (typeof v === 'string' && v.startsWith('http')) return v
  }
  throw new Error(`nie znaleziono pliku w wyniku: ${JSON.stringify(output).slice(0, 500)}`)
}

const ids = (s) => s.split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x))

async function animate(name, rigId, actionIds) {
  const task = await runTask('animations', { rig_task_id: rigId, action_ids: actionIds }, name)
  const out = task.output ?? task.result ?? task
  const url = findUrl(out, ['animation_glb_url', 'result.animation_glb_url'])
  const file = `public/models/${name}.glb`
  await download(url, file)
  execFileSync('python3', ['-I', 'narzedzia/zmniejsz-modele.py', file], { stdio: 'inherit' })
}

const [cmd, ...args] = process.argv.slice(2)

if (cmd === 'kredyty') {
  const { json } = await api('GET', '/openapi/v1/balance')
  console.log('kredyty:', json.balance ?? JSON.stringify(json))
} else if (cmd === 'biblioteka') {
  const q = args[0] ? `?search=${encodeURIComponent(args[0])}` : ''
  const { json } = await api('GET', `/openapi/v2/animations/library${q}`)
  const list = Array.isArray(json) ? json : (json.result ?? json.data ?? [])
  for (const a of list) console.log(`${a.action_id}\t${a.rig_type}\t${a.key}\t(${a.category}/${a.sub_category})`)
} else if (cmd === 'obrazek') {
  const [name, prompt, styles] = args
  mkdirSync(WORK, { recursive: true })
  const refs = styles ? styles.split(',').map((f) => dataUri(f.trim())) : []
  const task = refs.length
    ? await runTask('image-to-image', { prompt, reference_image_urls: refs, ai_model: 'nano-banana-2', aspect_ratio: '1:1', background: 'opaque' }, name)
    : await runTask('text-to-image', { prompt, ai_model: 'nano-banana-2', aspect_ratio: '1:1', background: 'opaque' }, name)
  const urls = task.output?.image_urls ?? task.image_urls ?? []
  for (const [i, url] of urls.entries()) await download(url, `${WORK}/${name}-${i + 1}.png`)
} else if (cmd === 'postac') {
  const [name, picture, rigType = 'biped', actions = '0', polycount = '8000'] = args
  const biped = rigType === 'biped'
  const model = await runTask(
    'image-to-3d',
    {
      image_url: dataUri(picture),
      ai_model: 'meshy-7.5',
      texture_model: 'meshy-7',
      enable_pbr: true,
      should_remesh: true,
      topology: 'triangle',
      target_polycount: Number(polycount),
      ...(biped ? { pose_mode: 'a-pose' } : {}),
      target_formats: ['glb'],
    },
    name,
  )
  mkdirSync(WORK, { recursive: true })
  await download(findUrl(model.output ?? model, ['model_urls.glb']), `${WORK}/${name}-model.glb`)
  const rig = await runTask(
    'rigging',
    { input_task_id: model.id, animation_type: biped ? 'biped' : 'quadruped', ...(biped ? { skeleton_template: 'mixamo' } : {}) },
    name,
  )
  await animate(name, rig.id, ids(actions))
} else if (cmd === 'przedmiot') {
  const [name, prompt, polycount = '1500'] = args
  const task = await runTask(
    'text-to-3d',
    {
      prompt,
      ai_model: 'meshy-7.5',
      texture_model: 'meshy-7',
      enable_pbr: true,
      should_remesh: true,
      topology: 'triangle',
      target_polycount: Number(polycount),
      target_formats: ['glb'],
    },
    name,
  )
  const file = `public/models/${name}.glb`
  await download(findUrl(task.output ?? task, ['model_urls.glb']), file)
  execFileSync('python3', ['-I', 'narzedzia/zmniejsz-modele.py', file], { stdio: 'inherit' })
} else if (cmd === 'dokoncz') {
  const [name, rigType = 'biped', actions = '0'] = args
  const model = lastTask(name, 'image-to-3d')
  if (!model) throw new Error(`brak zapisanego modelu dla "${name}" w ${LOG}`)
  const biped = rigType === 'biped'
  const rig = await runTask(
    'rigging',
    { input_task_id: model.id, animation_type: biped ? 'biped' : 'quadruped', ...(biped ? { skeleton_template: 'mixamo' } : {}) },
    name,
  )
  await animate(name, rig.id, ids(actions))
} else if (cmd === 'animacje') {
  const [name, actions] = args
  const rig = lastTask(name, 'rigging')
  if (!rig) throw new Error(`brak zapisanego szkieletu dla "${name}" w ${LOG}`)
  await animate(name, rig.id, ids(actions))
} else if (cmd === 'szkielet') {
  const [name, file, rigType = 'quadruped'] = args
  const biped = rigType === 'biped'
  const glb = `data:model/gltf-binary;base64,${readFileSync(file).toString('base64')}`
  const rig = await runTask('rigging', { model_url: glb, animation_type: biped ? 'biped' : 'quadruped', ...(biped ? { skeleton_template: 'mixamo' } : {}) }, name)
  const out = rig.output ?? rig.result ?? rig
  console.log('[' + name + '] pliki:', Object.entries(out.basic_animations ?? {}).filter(([, v]) => v).map(([k]) => k).join(', ') || 'brak animacji')
  // The walking file holds the rigged model and its walk; without it, just the rigged model
  const url = out.basic_animations?.walking_glb_url || out.rigged_character_glb_url
  const target = `public/models/${name}.glb`
  await download(url, target)
  if (out.basic_animations?.running_glb_url) await download(out.basic_animations.running_glb_url, `${WORK}/${name}-bieg.glb`)
  execFileSync('python3', ['-I', 'narzedzia/zmniejsz-modele.py', target], { stdio: 'inherit' })
} else {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0])
}
