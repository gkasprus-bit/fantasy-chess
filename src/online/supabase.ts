import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Connection to our online server (Supabase): accounts, profiles, ranking.
 * The address and the public key come from .env.local (and from GitHub for the website build).
 * The public ("publishable"/"anon") key may be seen by anyone: the database rules decide
 * who can read and change what (see supabase/schema.sql).
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export type PlayerStats = {
  id: string
  nickname: string
  wins: number
  wins_checkmate: number
  wins_resignation: number
  /** Wins because the opponent's clock ran out (missing until clock.sql is on the server) */
  wins_timeout?: number
  losses: number
  draws: number
  left_disconnection: number
  left_abandonment: number
  place: number
}

export type GameRow = {
  id: number
  white: string | null
  black: string | null
  winner: 'white' | 'black' | 'draw'
  reason: string
  finished_at: string
}

/** Translates the server's error messages into plain Polish */
export function polishError(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Zły e-mail albo hasło.'
  if (/email not confirmed/i.test(message)) return 'Najpierw potwierdź e-mail (kliknij link w wiadomości od nas).'
  if (/already registered|already been registered/i.test(message)) return 'To konto już istnieje: zaloguj się.'
  if (/password should be at least/i.test(message)) return 'Hasło musi mieć co najmniej 6 znaków.'
  if (/database error saving new user|duplicate key|players_nickname_key/i.test(message)) return 'Ten pseudonim jest już zajęty.'
  if (/rate limit|too many/i.test(message)) return 'Za dużo prób, spróbuj za kilka minut.'
  if (/failed to fetch|network/i.test(message)) return 'Brak połączenia z serwerem.'
  return message
}
