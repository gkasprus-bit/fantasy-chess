import type { PromotionPiece } from '../game/useChessGame'
import { RACES, type RaceId } from '../game/races'

const CHOICES: { piece: PromotionPiece; name: string; symbol: string }[] = [
  { piece: 'q', name: 'Hetman', symbol: '♛' },
  { piece: 'r', name: 'Wieża', symbol: '♜' },
  { piece: 'b', name: 'Goniec', symbol: '♝' },
  { piece: 'n', name: 'Skoczek', symbol: '♞' },
]

/**
 * A pawn has reached the last rank: the player chooses what it becomes.
 * "Anuluj" takes the move back (the pawn stays where it was).
 */
export function PromotionPicker({ race, onChoose }: { race: RaceId; onChoose: (piece: PromotionPiece | null) => void }) {
  return (
    <div className="promotion">
      <div className="panel">
        <p>Pionek ({RACES[race].name}) doszedł do końca planszy. W kogo ma się zmienić?</p>
        <div className="promotion-choices">
          {CHOICES.map((c) => (
            <button key={c.piece} className="promotion-btn" onClick={() => onChoose(c.piece)}>
              <span className="promotion-symbol">{c.symbol}</span>
              {c.name}
            </button>
          ))}
        </div>
        <button className="btn small" onClick={() => onChoose(null)}>
          Anuluj
        </button>
      </div>
    </div>
  )
}
