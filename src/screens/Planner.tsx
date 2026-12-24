/* Planner screen: build panel (left) · picker (center) · synergy engine (right).
 * Each panel scrolls internally so the page itself never needs to. */
import { BuildPanel } from './planner/BuildPanel'
import { Picker } from './planner/Picker'
import { SynergyPanel } from './planner/SynergyPanel'

export function Planner() {
  return (
    <div className="planner">
      <BuildPanel />
      <Picker />
      <SynergyPanel />
    </div>
  )
}
