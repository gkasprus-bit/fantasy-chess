import type { PieceSymbol } from 'chess.js'
import type { RaceId } from './races'

/** What a blow does to the victim: cuts, crushes, pierces or burns with magic */
export type Damage = 'slash' | 'crush' | 'pierce' | 'magic'

export type WeaponKind =
  | 'axe' | 'shield' | 'greatsword' | 'hammer' | 'runestaff' | 'runefist' | 'lance'
  | 'cleaver' | 'scimitar' | 'maul' | 'bonestaff' | 'spikefist' | 'boarspear'
  | 'boneclaw' | 'sickle' | 'skullmace' | 'soulstaff' | 'gravefist' | 'scythe'
  | 'bow' | 'glaive' | 'crystalstaff' | 'sabre' | 'dagger' | 'moonsword' | 'crystalfist'

/**
 * How a weapon is carried:
 * - hand: gripped in the fist, moves with it (axes, swords, bows),
 * - fist: worn over the fist (golems' gauntlets),
 * - arm: strapped to the forearm (shield),
 * - staff: held in the hand but always upright, leaning towards the enemy during a spell,
 * - rider: held by a rider that is one piece with the mount; upright, lowered for the attack,
 * - claw: grows out of the front paws of a creature on all fours.
 */
export type Hold = 'hand' | 'fist' | 'arm' | 'staff' | 'rider' | 'claw'

export type WeaponSpec = {
  kind: WeaponKind
  hold: Hold
  side?: 'Right' | 'Left'
  /** Bigger or smaller than sculpted */
  size?: number
  /** Extra lean in degrees. hand: the tip up (+) or down (-) while the arm hangs. rider: forward while waiting. claw: up */
  tilt?: number
  /** rider, claw: where the hand is, as fractions of the figure's height: right (+x is the figure's left), up, forward */
  anchor?: [number, number, number]
}

export type Armament = {
  weapons: WeaponSpec[]
  damage: Damage
  /** Colour of the spell (magic only) */
  spell?: string
}

const right = (kind: WeaponKind, more: Partial<WeaponSpec> = {}): WeaponSpec => ({ kind, hold: 'hand', side: 'Right', ...more })
const left = (kind: WeaponKind, more: Partial<WeaponSpec> = {}): WeaponSpec => ({ kind, hold: 'hand', side: 'Left', ...more })
const fists = (kind: WeaponKind, size = 1): WeaponSpec[] => (['Right', 'Left'] as const).map((side) => ({ kind, hold: 'fist', side, size }))
const staff = (kind: WeaponKind): WeaponSpec => ({ kind, hold: 'staff', side: 'Right' })

/** Every figure's own weapon and the kind of wound it makes. The shapes: components/models/weaponShapes.ts */
export const ARMAMENTS: Record<RaceId, Record<PieceSymbol, Armament>> = {
  dwarves: {
    p: { damage: 'slash', weapons: [right('axe', { tilt: 35, size: 1.1 }), { kind: 'shield', hold: 'arm', side: 'Left' }] },
    r: { damage: 'crush', weapons: fists('runefist', 0.8) },
    n: { damage: 'pierce', weapons: [{ kind: 'lance', hold: 'rider', size: 0.75, tilt: 12, anchor: [-0.22, 0.6, 0.1] }] },
    b: { damage: 'magic', spell: '#4aa8ff', weapons: [staff('runestaff')] },
    q: { damage: 'crush', weapons: [right('hammer')] },
    k: { damage: 'slash', weapons: [right('greatsword', { tilt: 45, size: 0.9 })] },
  },
  orcs: {
    p: { damage: 'slash', weapons: [right('cleaver')] },
    r: { damage: 'crush', weapons: fists('spikefist') },
    n: { damage: 'pierce', weapons: [{ kind: 'boarspear', hold: 'rider', size: 0.75, tilt: 12, anchor: [-0.22, 0.6, 0.1] }] },
    b: { damage: 'magic', spell: '#ff7a20', weapons: [staff('bonestaff')] },
    q: { damage: 'slash', weapons: [right('scimitar'), left('scimitar')] },
    k: { damage: 'crush', weapons: [right('maul')] },
  },
  undead: {
    p: { damage: 'slash', weapons: [{ kind: 'boneclaw', hold: 'claw', anchor: [-0.72, 0.1, 0.92], tilt: 18, size: 1.3 }, { kind: 'boneclaw', hold: 'claw', anchor: [0.82, 0.1, 0.62], tilt: 18, size: 1.3 }] },
    r: { damage: 'crush', weapons: fists('gravefist', 0.9) },
    n: { damage: 'slash', weapons: [{ kind: 'scythe', hold: 'rider', size: 0.75, tilt: -6, anchor: [-0.18, 0.62, 0.1] }] },
    b: { damage: 'magic', spell: '#3cff8c', weapons: [staff('soulstaff')] },
    q: { damage: 'slash', weapons: [right('sickle', { tilt: -10, size: 1.1 }), left('sickle', { tilt: -10, size: 1.1 })] },
    k: { damage: 'crush', weapons: [right('skullmace')] },
  },
  elves: {
    p: { damage: 'pierce', weapons: [left('bow', { size: 1.15 })] },
    r: { damage: 'crush', weapons: fists('crystalfist', 1.15) },
    n: { damage: 'pierce', weapons: [{ kind: 'glaive', hold: 'rider', size: 0.75, tilt: 10, anchor: [-0.18, 0.62, 0.1] }] },
    b: { damage: 'magic', spell: '#b45cff', weapons: [staff('crystalstaff')] },
    q: { damage: 'slash', weapons: [right('sabre', { tilt: 35 }), left('dagger', { tilt: 25, size: 1.1 })] },
    k: { damage: 'slash', weapons: [right('moonsword', { tilt: 40, size: 0.9 })] },
  },
}

/** One figure's blow: what it does, how hard and in what colour the weapon flashes */
export type Strike = { damage: Damage; power: number; color: string; /** How far from the victim the attacker stops (board units) */ reach: number }

const FLASH: Record<RaceId, string> = { dwarves: '#ffd890', orcs: '#ffa066', undead: '#8dffbc', elves: '#cfa0ff' }

/** Long weapons strike from further away, so the fighters don't walk into each other */
const REACH: Record<PieceSymbol, number> = { p: 0.66, n: 0.95, b: 0.7, r: 0.78, q: 0.82, k: 0.9 }

export function strikeOf(race: RaceId, type: PieceSymbol): Strike {
  const { damage, spell } = ARMAMENTS[race][type]
  return { damage, power: POWER[type], color: spell ?? FLASH[race], reach: REACH[type] }
}

/** How far a blow throws the victim back (board units, for power 1) */
export const KNOCK_BACK: Record<Damage, number> = { slash: 0.08, crush: 0.24, pierce: 0.13, magic: 0.18 }

/** How hard each figure hits (1 = a pawn's blow): stronger figures leave bigger wounds and louder blows */
export const POWER: Record<PieceSymbol, number> = { p: 0.8, n: 1, b: 1.05, r: 1.3, q: 1.4, k: 1.5 }

/**
 * The moment (in seconds) each attack animation lands its blow, measured from the speed of the hands and feet.
 * The game speeds the animation up or down so that this moment meets the wound exactly.
 */
export const IMPACT: Record<string, number> = {
  Double_Combo_Attack: 1.2,
  Attack: 1.08,
  Charged_Slash: 1.2,
  Punch_Forward_with_Both_Fists: 1.5,
  Punch_Combo: 1.3,
  Charged_Axe_Chop: 4.45,
  Axe_Spin_Attack: 0.95,
  Charged_Ground_Slam: 1.67,
  Spartan_Kick: 0.65,
  Triple_Combo_Attack: 1.53,
  Double_Blade_Spin: 1.56,
  Heavy_Hammer_Swing: 1.53,
  Weapon_Combo: 2.25,
  Weapon_Combo_1: 2.45,
  Thrust_Slash: 0.85,
  Charged_Upward_Slash: 1.05,
  Sword_Judgment: 1.0,
  leopard_pounce02: 0.55,
  // Bow: letting go of the string
  Archery_Shot: 2.2,
  Archery_Shot_1: 0.5,
  Archery_Shot_2: 2.3,
  // Spells: the moment the hands push forward
  Charged_Spell_Cast: 1.75,
  Charged_Spell_Cast_1: 2.2,
  mage_soell_cast: 0.65,
  mage_soell_cast_2: 1.3,
  mage_soell_cast_4: 0.6,
  mage_soell_cast_7: 1.0,
}
