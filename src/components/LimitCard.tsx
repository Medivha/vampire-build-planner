/* Hover card that explains where a slot / pick limit comes from. */
import type { LimitBreakdown } from '../lib/limits'

interface LimitCardProps {
  title: string
  breakdown: LimitBreakdown
  /** What one unit is called, e.g. "slots" or "picks". */
  unit: string
}

export function LimitCard({ title, breakdown, unit }: LimitCardProps) {
  const modified = breakdown.parts.some((part) => part.kind !== 'base')
  return (
    <div className="limit-card">
      <div className="limit-head">
        <span className="limit-title">{title}</span>
        <span className="limit-total">
          {breakdown.unlimited ? 'no cap' : `${breakdown.total} ${unit}`}
        </span>
      </div>
      <ul className="limit-parts">
        {breakdown.parts.map((part, i) => (
          <li key={i} className={`limit-part limit-kind-${part.kind}`}>
            <div className="limit-part-top">
              <span className="limit-part-label">{part.label}</span>
              <span className="limit-part-value">
                {part.kind === 'base' ? 'base' : `${part.add && part.value > 0 ? '+' : ''}${part.value >= 99 ? '∞' : part.value}`}
              </span>
            </div>
            <p className="limit-part-detail">{part.detail}</p>
          </li>
        ))}
      </ul>
      <p className="limit-foot">
        {modified ? 'This total already reflects your character, items and run set-up.' : 'Nothing in your build changes this limit right now.'}
      </p>
    </div>
  )
}
