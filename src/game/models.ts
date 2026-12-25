import { asset } from '../assetUrl'
import type { PieceSymbol } from 'chess.js'
import { RACES, type Blood, type RaceId } from './races'

/** An item (weapon, shield) held by a character, attached to one of its bones. */
export type Attachment = {
  url: string
  /** Bone name in the model (Mixamo skeleton names, without the ":") */
  bone: string
  /** Size of the item's longest side, as a fraction of the character's height */
  size: number
  /** The point of the item that sits in the hand, in the item file's own units */
  grip: [number, number, number]
  /** Where the grip goes, relative to the bone (in the skeleton's units: centimetres) */
  position: [number, number, number]
  /** Turn of the item relative to the bone, in degrees */
  rotation: [number, number, number]
  /** Extra turn around the bone's length (roughly "left/right" for a hanging hand), in degrees */
  turn?: number
}

export type CharacterModel = {
  url: string
  height: number
  attachments?: Attachment[]
  /** Archer: captures by shooting from its square instead of walking up to the victim */
  ranged?: boolean
  /** Extra turn (degrees) while shooting, for animations that aim sideways (bow arm towards the target) */
  aimTurn?: number
  /**
   * Another humanoid character whose animations fill in the ones this model lacks (e.g. it can only
   * walk: it borrows standing, attacking, getting hit and dying). See components/models/retarget.ts.
   */
  borrow?: string
  /** Bleeds something else than the rest of its race (stone golems) */
  blood?: Blood
}

const DWARF_AXE = asset('/models/Meshy_AI_DwarvenAxeRemesh1500_20261215_texture_remesh_tri.glb')
const DWARF_SHIELD = asset('/models/Meshy_AI_Stylized_Shield_Low_Poly_20261215_texture_remesh_tri.glb')
const ELF_BOW = asset('/models/elfy-luk.glb')
const DWARF_KING_SWORD = asset('/models/Meshy_AI_DwarfTwoHandedSwordRemesh_20261215_texture_remesh_tri.glb')

/**
 * Real 3D character models (GLB files in public/models/).
 * A piece without an entry here uses the placeholder shapes.
 */
export const CHARACTER_MODELS: Partial<Record<RaceId, Partial<Record<PieceSymbol, CharacterModel>>>> = {
  dwarves: {
    p: {
      url: asset('/models/Meshy_AI_dwarf_warrior_rigged_20261212_animate.glb'),
      height: 0.85,
      // Getting hit: from the orc pawn
      borrow: asset('/models/orki-pionek.glb'),
      attachments: [
        { url: DWARF_AXE, bone: 'mixamorigRightHand', size: 0.5, grip: [0, -0.45, 0], position: [0, 9, 2], rotation: [90, 90, 0], turn: -45 },
        { url: DWARF_SHIELD, bone: 'mixamorigLeftForeArm', size: 0.4, grip: [0, 0, 0], position: [-9, 12, 0], rotation: [0, 0, 0], turn: 90 },
      ],
    },
    k: {
      url: asset('/models/Meshy_AI_DwarfKingRigged_20261215_animate.glb'),
      height: 1.25,
      attachments: [
        { url: DWARF_KING_SWORD, bone: 'mixamorigRightHand', size: 0.95, grip: [0, 0.72, 0], position: [0, 12.5, 2], rotation: [-90, 90, 0], turn: -45 },
      ],
    },
    q: {
      url: asset('/models/Meshy_AI_Dwarf_Chess_Queen_Rigged_20261215_animate.glb'),
      height: 1.15,
      // Getting hit and dying: from the dark elf queen
      borrow: asset('/models/elfy-hetman.glb'),
    },
    b: {
      url: asset('/models/Meshy_AI_dwarf_bishop_rigged_20261215_animate.glb'),
      height: 1.05,
      // Standing, spells, getting hit and dying: from the orc shaman
      borrow: asset('/models/orki-goniec.glb'),
    },
    // Knight: a dwarf riding a mountain ram (four-legged skeleton)
    n: {
      url: asset('/models/Meshy_AI_Dwarf_Ram_Knight_Rig_20261215_animate.glb'),
      height: 1.0,
      // Standing, pounce and death from the dark elf mount (a similar four-legged skeleton)
      borrow: asset('/models/elfy-skoczek.glb'),
    },
    // Rook: a stone golem (fights with its fists, no weapon)
    r: {
      url: asset('/models/Meshy_AI_Dwarf_Rook_Golem_Rigged_20261215_animate.glb'),
      height: 1.05,
      // Living stone: molten rock instead of blood
      blood: { color: '#ff5a10', glow: 1.2 },
      // Standing, getting hit and dying: from the orc rook
      borrow: asset('/models/orki-wieza.glb'),
    },
  },
  undead: {
    // Pawn: a corpse crawling on all fours like a spider (generic skeleton, no animations yet)
    p: {
      url: asset('/models/Meshy_AI_Undead_Pawn_Rigged_v2_20261216_animate.glb'),
      height: 0.55,
    },
    // Rook: a golem of gravestones and bones with a crypt tower on its back
    r: {
      url: asset('/models/Meshy_AI_undead_rook_golem_rig_20261216_animate.glb'),
      height: 1.0,
      // Standing, getting hit and dying: from the dark elf rook
      borrow: asset('/models/elfy-wieza.glb'),
    },
    // Knight: skeletal horse with a hooded rider. Four-legged skeleton and walk added by Claude through the
    // Meshy API (2026-12-19); standing, pounce and death borrowed from the dark elf mount.
    n: {
      url: asset('/models/nieumarli-skoczek.glb'),
      height: 1.05,
      borrow: asset('/models/elfy-skoczek.glb'),
    },
    b: {
      url: asset('/models/Meshy_AI_undead_bishop_rigged_20261216_animate.glb'),
      height: 1.05,
      // Standing, spells, getting hit and dying: from the dark elf bishop
      borrow: asset('/models/elfy-goniec.glb'),
    },
    q: {
      url: asset('/models/Meshy_AI_undead_queen_rigged_20261216_animate.glb'),
      height: 1.15,
      // Standing, blade attacks, getting hit and dying: from the orc queen
      borrow: asset('/models/orki-hetman.glb'),
    },
    k: {
      url: asset('/models/Meshy_AI_undead_skeleton_king_rigged_20261216_animate.glb'),
      height: 1.3,
      // Standing, hammer blows, getting hit and dying: from the orc king
      borrow: asset('/models/orki-krol.glb'),
    },
  },
  orcs: {
    // All made by Claude through the Meshy API, in the dwarves' style (7 animations each)
    p: { url: asset('/models/orki-pionek.glb'), height: 0.85 },
    r: { url: asset('/models/orki-wieza.glb'), height: 1.05 },
    // Knight: boar rider. Meshy could not rig the boar, so it moves as a statue for now.
    n: { url: asset('/models/orki-skoczek.glb'), height: 1.05 },
    b: { url: asset('/models/orki-goniec.glb'), height: 1.05 },
    q: { url: asset('/models/orki-hetman.glb'), height: 1.15 },
    k: { url: asset('/models/orki-krol.glb'), height: 1.3 },
  },
  elves: {
    // Pawn: shadow guard (made by Claude through the Meshy API; idle, walk, slash, hit, death)
    p: {
      url: asset('/models/elfy-pionek.glb'),
      height: 0.85,
      ranged: true,
      aimTurn: -90,
      attachments: [{ url: ELF_BOW, bone: 'mixamorigLeftHand', size: 0.75, grip: [0, 0, 0], position: [0, 8, 3], rotation: [90, 90, 0] }],
    },
    // Made by Claude through the Meshy API, each with its own kind of attack (several variants)
    // The rook is a living obsidian statue: liquid magic instead of blood
    r: { url: asset('/models/elfy-wieza.glb'), height: 1.0, blood: { color: '#a030ff', glow: 1 } },
    n: { url: asset('/models/elfy-skoczek.glb'), height: 1.05 },
    b: { url: asset('/models/elfy-goniec.glb'), height: 1.05 },
    q: { url: asset('/models/elfy-hetman.glb'), height: 1.15 },
    k: { url: asset('/models/elfy-krol.glb'), height: 1.3 },
  },
}

export const bloodOf = (race: RaceId, type: PieceSymbol): Blood => characterModel(race, type)?.blood ?? RACES[race].blood

export function characterModel(race: RaceId, type: PieceSymbol): CharacterModel | undefined {
  return CHARACTER_MODELS[race]?.[type]
}
