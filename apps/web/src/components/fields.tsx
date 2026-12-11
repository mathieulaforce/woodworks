import type { ReactNode } from 'react'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Select<V extends string>({
  value,
  onChange,
  options,
  name,
}: {
  value: V
  onChange(value: V): void
  options: { value: V; label: string }[]
  name?: string
}) {
  return (
    <select name={name} value={value} onChange={(e) => onChange(e.target.value as V)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null
  return <p className="error">{error instanceof Error ? error.message : String(error)}</p>
}
