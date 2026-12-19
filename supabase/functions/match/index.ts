// Fantasy Chess: the referee of online games (a Supabase Edge Function, runs on the server).
//
// Every action of an online game comes here: creating and joining a match, moves, resigning,
// "I'm still here" signals, claiming a win when the opponent disconnected, leaving.
// The referee checks the rules of chess with the same library as the game (chess.js), so a modified
// game can't make illegal moves or give itself wins. Finished games are written to the "games" table,
// which the profiles and the ranking count from.
import { Chess } from 'npm:chess.js@1.4.0'
import { createClient } from 'npm:@supabase/supabase-js@2'

const RACES = ['dwarves', 'undead', 'elves', 'orcs']
/** After this long without a sign of life the opponent may claim the win (disconnection) */
const DISCONNECT_MS = 60_000
/** Thinking time per player that can be chosen for a game with a friend (quick games: 10 minutes) */
const TIME_OPTIONS = [5, 10, 15].map((min) => min * 60_000)
const QUICK_TIME_MS = 10 * 60_000
/**
 * Each player's FIRST move doesn't use their clock, but must come within this time, otherwise it
 * counts as running out of time. White gets longer: the welcome and the armies' march take ~20 s.
 */
const FIRST_MOVE_MS = [90_000, 60_000]

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
// Every answer carries the server's time, so the game can show the clocks exactly
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify({ ...body, now: Date.now() }), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const fail = (message: string, status = 400) => reply({ error: message }, status)

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

type Match = {
  id: string
  code: string | null
  quick: boolean
  white: string | null
  black: string | null
  white_race: string | null
  black_race: string | null
  host: string
  host_race: string
  status: 'waiting' | 'active' | 'finished' | 'cancelled'
  fen: string
  moves: { from: string; to: string; promotion?: string; san: string }[]
  ply: number
  white_seen: string | null
  black_seen: string | null
  time_ms: number
  white_ms: number | null
  black_ms: number | null
  turn_started: string | null
  draw_offer: 'white' | 'black' | null
  draw_offer_ply: number | null
  draw_offer_by: 'white' | 'black' | null
}

/**
 * How much time the side to move has left right now (ms; below 0 = time is up).
 * Before a side's first move: what is left of the FIRST_MOVE_MS window instead.
 */
function timeLeft(m: Match, at = Date.now()): number {
  const started = m.turn_started ? new Date(m.turn_started).getTime() : at
  const elapsed = at - started
  if (m.ply < 2) return FIRST_MOVE_MS[m.ply] - elapsed
  const budget = (m.ply % 2 === 0 ? m.white_ms : m.black_ms) ?? m.time_ms
  return budget - elapsed
}

/**
 * Time ran out for the side to move. The opponent wins, unless he has too little left to ever
 * give mate (only the king, or king with one bishop or knight): then it is a draw, as in real chess.
 */
async function timeout(m: Match) {
  const loser = m.ply % 2 === 0 ? 'w' : 'b'
  const chess = new Chess(m.fen)
  const pieces = chess
    .board()
    .flat()
    .filter((p) => p && p.color !== loser && p.type !== 'k')
  const cannotMate = pieces.length === 0 || (pieces.length === 1 && (pieces[0]!.type === 'b' || pieces[0]!.type === 'n'))
  await finish(m, cannotMate ? 'draw' : loser === 'w' ? 'black' : 'white', 'timeout')
}

const newCode = () => {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O, 1/I: easy to read aloud
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => letters[b % letters.length]).join('')
}

async function load(id: string): Promise<Match | null> {
  const { data } = await admin.from('matches').select('*').eq('id', id).maybeSingle()
  return data as Match | null
}

/** Ends a match and writes the result for the ranking */
async function finish(m: Match, winner: 'white' | 'black' | 'draw', reason: string) {
  const { data } = await admin
    .from('matches')
    .update({ status: 'finished', winner, reason, updated_at: new Date().toISOString() })
    .eq('id', m.id)
    .eq('status', 'active')
    .select('id')
  // Only the call that really finished the match writes the result (never twice)
  if (data && data.length) {
    await admin.from('games').insert({ white: m.white, black: m.black, winner, reason, white_race: m.white_race, black_race: m.black_race })
  }
}

/**
 * Starts a waiting match: the joining player gets the other colour (decided at random).
 * Both sides must play different races: if the joiner chose the host's race, he gets another one at random.
 */
async function start(m: Match, joiner: string, chosen: string) {
  const others = RACES.filter((r) => r !== m.host_race)
  const race = chosen === m.host_race ? others[Math.floor(Math.random() * others.length)] : chosen
  const hostWhite = Math.random() < 0.5
  const now = new Date().toISOString()
  const { data } = await admin
    .from('matches')
    .update({
      status: 'active',
      white: hostWhite ? m.host : joiner,
      black: hostWhite ? joiner : m.host,
      white_race: hostWhite ? m.host_race : race,
      black_race: hostWhite ? race : m.host_race,
      white_seen: now,
      black_seen: now,
      white_ms: m.time_ms,
      black_ms: m.time_ms,
      turn_started: now,
      updated_at: now,
    })
    .eq('id', m.id)
    .eq('status', 'waiting')
    .select('*')
  return (data?.[0] as Match | undefined) ?? null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('POST only', 405)

  // Who is asking: the player's login token
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth } = await admin.auth.getUser(token)
  const me = auth?.user?.id
  if (!me) return fail('Zaloguj się, żeby grać online.', 401)

  let body: Record<string, string>
  try {
    body = await req.json()
  } catch {
    return fail('Bad request')
  }
  const action = body.action

  // ----- Starting a match -----
  if (action === 'quick' || action === 'create') {
    const race = body.race
    if (!RACES.includes(race)) return fail('Wybierz rasę.')
    // Close my own matches that are still waiting (only one search at a time)
    await admin.from('matches').update({ status: 'cancelled' }).eq('host', me).eq('status', 'waiting')
    if (action === 'quick') {
      // Someone already waiting? Join him: preferably someone with a different race, then whoever waits longest.
      const { data: waiting } = await admin
        .from('matches')
        .select('*')
        .eq('status', 'waiting')
        .eq('quick', true)
        .neq('host', me)
        .order('created_at')
        .limit(10)
      const candidates = ((waiting as Match[]) ?? []).sort((a, b) => Number(a.host_race === race) - Number(b.host_race === race))
      for (const m of candidates) {
        const started = await start(m, me, race)
        if (started) return reply({ match: started })
      }
    }
    const { data, error } = await admin
      .from('matches')
      .insert({
        host: me,
        host_race: race,
        quick: action === 'quick',
        code: action === 'create' ? newCode() : null,
        time_ms: action === 'create' && TIME_OPTIONS.includes(Number(body.time)) ? Number(body.time) : QUICK_TIME_MS,
      })
      .select('*')
      .single()
    if (error) return fail(error.message, 500)
    return reply({ match: data })
  }

  if (action === 'join') {
    const code = (body.code ?? '').trim().toUpperCase()
    const race = body.race
    if (!RACES.includes(race)) return fail('Wybierz rasę.')
    const { data } = await admin.from('matches').select('*').eq('code', code).eq('status', 'waiting').maybeSingle()
    const m = data as Match | null
    if (!m) return fail('Nie ma gry z takim kodem (albo już się zaczęła).', 404)
    if (m.host === me) return fail('To Twoja gra: poczekaj na przeciwnika.')
    // The same race as the host is fine: start() gives the joiner another one (the game tells him)
    const started = await start(m, me, race)
    return started ? reply({ match: started }) : fail('Ktoś był szybszy: ta gra już się zaczęła.', 409)
  }

  // ----- Actions in an existing match -----
  const m = await load(body.match)
  if (!m) return fail('Nie ma takiej gry.', 404)
  const color = m.white === me ? 'w' : m.black === me ? 'b' : null
  const isHost = m.host === me
  if (!color && !isHost) return fail('To nie Twoja gra.', 403)

  // Waiting for a quick game: two players who started searching at the same moment may both be waiting.
  // The one who started later joins the one who waits longer (never both at once).
  if (action === 'poll') {
    if (m.status !== 'waiting' || !m.quick || !isHost) return reply({ match: m })
    const { data: older } = await admin
      .from('matches')
      .select('*')
      .eq('status', 'waiting')
      .eq('quick', true)
      .neq('host', me)
      .lt('created_at', (m as Match & { created_at: string }).created_at)
      .order('created_at')
      .limit(5)
    for (const o of (older as Match[]) ?? []) {
      const started = await start(o, me, m.host_race)
      if (started) {
        await admin.from('matches').update({ status: 'cancelled' }).eq('id', m.id).eq('status', 'waiting')
        return reply({ match: started })
      }
    }
    return reply({ match: await load(m.id) })
  }

  if (action === 'cancel') {
    if (m.status !== 'waiting' || !isHost) return fail('Tej gry nie można już anulować.')
    await admin.from('matches').update({ status: 'cancelled' }).eq('id', m.id).eq('status', 'waiting')
    return reply({ ok: true })
  }

  if (m.status !== 'active' || !color) return fail('Ta gra już się skończyła.', 409)
  const opponentWins = color === 'w' ? 'black' : 'white'
  const mineWins = color === 'w' ? 'white' : 'black'

  if (action === 'move') {
    const chess = new Chess(m.fen)
    if (chess.turn() !== color) return fail('Teraz ruch przeciwnika.', 409)
    if (Number(body.ply) !== m.ply) return fail('Pozycja się zmieniła, odświeżam.', 409)
    // The clock: was the move made in time?
    const at = Date.now()
    const left = timeLeft(m, at)
    if (left <= 0) {
      await timeout(m)
      return reply({ match: await load(m.id) })
    }
    const clock =
      m.ply < 2 ? {} : color === 'w' ? { white_ms: left } : { black_ms: left }
    let move
    try {
      // The pawn becomes what the player chose (queen if nothing or something odd was sent)
      const promotion = ['q', 'r', 'b', 'n'].includes(body.promotion) ? body.promotion : 'q'
      move = chess.move({ from: body.from, to: body.to, promotion })
    } catch {
      return fail('Niedozwolony ruch.', 422)
    }
    const now = new Date(at).toISOString()
    const seen = color === 'w' ? { white_seen: now } : { black_seen: now }
    const { data } = await admin
      .from('matches')
      .update({ ...clock, turn_started: now, draw_offer: null, fen: chess.fen(), moves: [...m.moves, { from: move.from, to: move.to, ...(move.promotion && move.promotion !== 'q' ? { promotion: move.promotion } : {}), san: move.san }], ply: m.ply + 1, updated_at: now, ...seen })
      .eq('id', m.id)
      .eq('ply', m.ply)
      .eq('status', 'active')
      .select('*')
    const updated = data?.[0] as Match | undefined
    if (!updated) return fail('Pozycja się zmieniła, odświeżam.', 409)
    if (chess.isCheckmate()) await finish(updated, mineWins, 'checkmate')
    else if (chess.isStalemate()) await finish(updated, 'draw', 'stalemate')
    else if (chess.isInsufficientMaterial()) await finish(updated, 'draw', 'insufficient_material')
    else if (chess.isThreefoldRepetition()) await finish(updated, 'draw', 'repetition')
    else if (chess.isDrawByFiftyMoves()) await finish(updated, 'draw', 'fifty_moves')
    return reply({ match: await load(m.id) })
  }

  if (action === 'resign') {
    await finish(m, opponentWins, 'resignation')
    return reply({ match: await load(m.id) })
  }

  if (action === 'leave') {
    // Walking out of a running game counts as a loss ("abandonment")
    await finish(m, opponentWins, 'abandonment')
    return reply({ match: await load(m.id) })
  }

  // ----- Draw offers -----
  if (action === 'offer_draw') {
    // The opponent offered first? Then offering back means agreeing.
    if (m.draw_offer === opponentWins) {
      await finish(m, 'draw', 'agreement')
      return reply({ match: await load(m.id) })
    }
    if (m.draw_offer === mineWins) return fail('Już proponujesz remis: czekaj na odpowiedź.', 409)
    if (m.draw_offer_by === mineWins && m.draw_offer_ply === m.ply) return fail('Remis możesz zaproponować znowu po kolejnym ruchu.', 409)
    const { data } = await admin
      .from('matches')
      .update({ draw_offer: mineWins, draw_offer_ply: m.ply, draw_offer_by: mineWins })
      .eq('id', m.id)
      .eq('status', 'active')
      .eq('ply', m.ply)
      .select('*')
    return data?.length ? reply({ match: data[0] }) : fail('Pozycja się zmieniła, spróbuj jeszcze raz.', 409)
  }

  if (action === 'accept_draw') {
    if (m.draw_offer !== opponentWins) return fail('Przeciwnik nie proponuje już remisu.', 409)
    await finish(m, 'draw', 'agreement')
    return reply({ match: await load(m.id) })
  }

  if (action === 'decline_draw') {
    if (m.draw_offer !== opponentWins) return reply({ match: m })
    const { data } = await admin.from('matches').update({ draw_offer: null }).eq('id', m.id).eq('status', 'active').select('*')
    return reply({ match: data?.[0] ?? m })
  }

  if (action === 'heartbeat') {
    const now = new Date().toISOString()
    await admin.from('matches').update(color === 'w' ? { white_seen: now } : { black_seen: now }).eq('id', m.id)
    return reply({ ok: true })
  }

  // Either player tells the referee that the clock of the side to move has run out; the referee checks it himself
  if (action === 'flag') {
    if (timeLeft(m) > 0) return fail('Czas jeszcze się nie skończył.', 409)
    await timeout(m)
    return reply({ match: await load(m.id) })
  }

  if (action === 'claim') {
    const theirSeen = color === 'w' ? m.black_seen : m.white_seen
    const silent = Date.now() - (theirSeen ? new Date(theirSeen).getTime() : 0)
    if (silent < DISCONNECT_MS) return fail('Przeciwnik jest jeszcze połączony.', 409)
    await finish(m, mineWins, 'disconnection')
    return reply({ match: await load(m.id) })
  }

  return fail('Nieznana akcja.')
})
