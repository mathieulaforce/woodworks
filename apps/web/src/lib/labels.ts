import type { AssetCondition, AssetKind, LoanStatus, MaterialKind, ProjectStatus } from '@woodworks/core'

export const projectStatusLabels: Record<ProjectStatus, string> = {
  idea: 'Idea',
  designing: 'Designing',
  building: 'Building',
  finishing: 'Finishing',
  done: 'Done',
  on_hold: 'On hold',
}

export const materialKindLabels: Record<MaterialKind, string> = {
  board: 'Board / lumber',
  sheet: 'Sheet goods',
  hardware: 'Hardware',
  finish: 'Finish',
  other: 'Other',
}

export const assetKindLabels: Record<AssetKind, string> = {
  machine: 'Machine',
  power_tool: 'Power tool',
  hand_tool: 'Hand tool',
  jig: 'Jig',
}

export const assetConditionLabels: Record<AssetCondition, string> = {
  good: 'Good',
  needs_maintenance: 'Needs maintenance',
  broken: 'Broken',
}

export function options<K extends string>(labels: Record<K, string>) {
  return (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }))
}

export const loanStatusLabels: Record<LoanStatus, string> = {
  requested: 'Agreed, not handed over yet',
  active: 'Out',
  returned: 'Returned',
  cancelled: 'Cancelled',
}
