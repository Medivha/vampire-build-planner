/* Planner screen: the slot-focused workspace.
 * Left: the persistent Run Sheet (character, stage, slots, run setup, ready recipes).
 * Right: the composer for the active edit — one slot or category at a time. */
import { SlotWorkspace } from './planner/SlotWorkspace'

export function Planner() {
  return <SlotWorkspace />
}
