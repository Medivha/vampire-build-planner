/* Small "?" help dot that explains a rule (slot limits, arcana picks, stage pickups…) on hover. */
import type { ReactNode } from 'react'
import { HoverCard } from './HoverCard'
import { Icon } from './icons'

export function RuleTip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <HoverCard
      as="span"
      className="rule-tip-anchor"
      delay={60}
      render={() => (
        <div className="rule-tip">
          <div className="rule-tip-title">
            <Icon name="info" size={12} /> {title}
          </div>
          <div className="rule-tip-body">{children}</div>
        </div>
      )}
    >
      <button type="button" className="rule-tip-btn" aria-label={`About: ${title}`}>
        <Icon name="info" size={10} />
      </button>
    </HoverCard>
  )
}
