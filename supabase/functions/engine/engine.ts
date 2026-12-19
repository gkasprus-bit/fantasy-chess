// SPDX-License-Identifier: GPL-3.0-or-later (this folder runs together with Stockfish, see COPYING.txt)
// Runs Stockfish (WebAssembly) inside the server function and talks to it in its own language (UCI).
// The engine code (stockfish-glue.ts, stockfish-wasm.ts) is Stockfish.js 19 lite, GPLv3: see COPYING.txt.
// It runs only on the server, the game itself never contains it.
import glue from './stockfish-glue.ts'
import wasmBase64 from './stockfish-wasm.ts'

type EngineModule = {
  ccall: (name: string, ret: null, types: string[], args: string[], opts: { async: boolean }) => void
  _isSearching?: () => boolean
  onDoneSearching?: () => void
}

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/**
 * Starts one engine. Its start-up code would otherwise look for Node.js or a browser and try to load
 * its .wasm file from disk or the network; here it gets the file straight from memory instead.
 */
async function startEngine(onLine: (line: string) => void): Promise<EngineModule> {
  const hidden = new Set(['process', 'window', 'document', 'WorkerGlobalScope'])
  const fakeGlobal = new Proxy(globalThis, {
    get: (t, k) => (typeof k === 'string' && hidden.has(k) ? undefined : Reflect.get(t, k)),
  })
  // The glue is ordinary (non-module) JavaScript: run it with Node's names hidden, so it takes the plain path
  const makeFactory = new Function('globalThis', 'global', 'exports', 'module', 'define', 'require', '__filename', '__dirname', glue + '\nreturn e()')
  const factory = makeFactory(fakeGlobal, undefined, undefined, undefined, undefined, undefined, undefined, undefined)
  const wasm = decodeBase64(wasmBase64)
  const options: Record<string, unknown> = {
    listener: onLine,
    print: onLine,
    printErr: onLine,
    instantiateWasm(imports: WebAssembly.Imports, done: (instance: WebAssembly.Instance) => void) {
      WebAssembly.instantiate(wasm, imports).then((r) => done(r.instance))
      return {}
    },
  }
  await factory(options)
  return options as unknown as EngineModule
}

/** One engine, kept between requests while the server instance stays warm; asked one question at a time */
let engine: Promise<EngineModule> | null = null
let listener: (line: string) => void = () => {}
let queue: Promise<unknown> = Promise.resolve()

function send(m: EngineModule, cmd: string) {
  m.ccall('command', null, ['string'], [cmd], { async: /^go\b/.test(cmd) })
}

/** Waits until the engine prints a line that matches */
function waitFor(test: (line: string) => boolean, ms: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('engine timeout')), ms)
    listener = (line) => {
      if (test(line)) {
        clearTimeout(timer)
        listener = () => {}
        resolve(line)
      }
    }
  })
}

/**
 * The best move in the position (FEN) at the given strength (Elo, 1320 – 3190; null = full strength),
 * thinking for `movetimeMs`. Returns the move in UCI form, e.g. "e2e4" or "e7e8q".
 */
export function bestMove(fen: string, elo: number | null, movetimeMs: number): Promise<string> {
  const job = queue.then(async () => {
    if (!engine) {
      engine = startEngine((line) => listener(line))
      const m = await engine
      const ok = waitFor((l) => l === 'uciok', 5000)
      send(m, 'uci')
      await ok
      send(m, 'setoption name Hash value 16')
    }
    const m = await engine
    send(m, `setoption name UCI_LimitStrength value ${elo ? 'true' : 'false'}`)
    if (elo) send(m, `setoption name UCI_Elo value ${elo}`)
    const ready = waitFor((l) => l === 'readyok', 5000)
    send(m, 'isready')
    await ready
    send(m, `position fen ${fen}`)
    const best = waitFor((l) => l.startsWith('bestmove'), movetimeMs + 5000)
    send(m, `go movetime ${movetimeMs}`)
    return (await best).split(' ')[1]
  })
  queue = job.catch(() => {
    // A broken engine is started again next time
    engine = null
  })
  return job
}
