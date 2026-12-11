import { formatLength, fromMm, parseLength, type LengthUnit } from '@woodworks/core'

/** Text value for a length input, in the user's unit. */
export function lengthText(mm: number | undefined, unit: LengthUnit): string {
  if (mm === undefined) return ''
  if (unit === 'in') return formatLength(mm, 'in').replace('"', '')
  return String(Number(fromMm(mm, unit).toFixed(2)))
}

/** Parse a length input; throws a readable message for bad input. */
export function readLength(text: string, unit: LengthUnit, label: string): number {
  const mm = parseLength(text, unit)
  if (mm === undefined || mm <= 0) throw new Error(`${label}: enter a length in ${unit}, e.g. ${unit === 'in' ? '1 1/2' : '720'}`)
  return mm
}
