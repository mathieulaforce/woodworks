import { formatLength, type MaterialKind } from '@woodworks/core'
import { useState, type FormEvent } from 'react'
import { ErrorText, Field, Select } from '../components/fields'
import { readLength } from '../lib/length'
import { materialKindLabels, options } from '../lib/labels'
import { useList, useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'

const defaultUnit: Record<MaterialKind, string> = {
  board: 'pcs',
  sheet: 'pcs',
  hardware: 'pcs',
  finish: 'l',
  other: 'pcs',
}

export function MaterialsPage() {
  const { workspace, unit } = useWorkspace()
  const materials = useList('materials', { workspaceId: workspace.id })
  const { create, update, remove } = useMutations('materials')
  const [kind, setKind] = useState<MaterialKind>('board')
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [stockUnit, setStockUnit] = useState('pcs')
  const [thickness, setThickness] = useState('')
  const [location, setLocation] = useState('')
  const [formError, setFormError] = useState<unknown>(null)

  const add = (e: FormEvent) => {
    e.preventDefault()
    try {
      if (!name.trim()) throw new Error('Name: e.g. "Oak, rough sawn" or "Birch plywood"')
      const qty = Number(quantity.replace(',', '.'))
      if (!Number.isFinite(qty) || qty < 0) throw new Error('Quantity: a number, 0 or more')
      create.mutate(
        {
          workspaceId: workspace.id,
          kind,
          name: name.trim(),
          quantity: qty,
          unit: stockUnit.trim() || 'pcs',
          thicknessMm: thickness.trim() ? readLength(thickness, unit, 'Thickness') : undefined,
          location: location.trim() || undefined,
        },
        { onSuccess: () => (setName(''), setQuantity('1'), setThickness('')) },
      )
      setFormError(null)
    } catch (err) {
      setFormError(err)
    }
  }

  return (
    <section>
      <h1>Materials</h1>
      <p className="muted">Lumber, sheet goods, hardware and finishes you have in stock.</p>

      <form className="grid-form" onSubmit={add}>
        <Field label="Kind">
          <Select
            value={kind}
            options={options(materialKindLabels)}
            onChange={(k) => (setKind(k), setStockUnit(defaultUnit[k]))}
          />
        </Field>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Oak, planed" />
        </Field>
        <Field label="Quantity">
          <input inputMode="decimal" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        <Field label="Unit">
          <input value={stockUnit} onChange={(e) => setStockUnit(e.target.value)} placeholder="pcs, m, m², l" />
        </Field>
        {(kind === 'board' || kind === 'sheet') && (
          <Field label={`Thickness (${unit})`}>
            <input inputMode="decimal" value={thickness} onChange={(e) => setThickness(e.target.value)} />
          </Field>
        )}
        <Field label="Location">
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Lumber rack" />
        </Field>
        <button type="submit" disabled={create.isPending}>
          Add material
        </button>
      </form>
      <ErrorText error={formError ?? create.error ?? update.error ?? remove.error ?? materials.error} />

      {materials.data?.length === 0 && <p className="muted">Nothing in stock yet.</p>}
      {!!materials.data?.length && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Kind</th>
                <th>Thickness</th>
                <th>In stock</th>
                <th>Location</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {materials.data.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{materialKindLabels[m.kind]}</td>
                  <td>{m.thicknessMm ? formatLength(m.thicknessMm, unit) : '—'}</td>
                  <td>
                    <div className="stepper">
                    <button
                      type="button"
                      aria-label={`One less ${m.name}`}
                      disabled={m.quantity <= 0}
                      onClick={() => update.mutate({ id: m.id, patch: { quantity: Math.max(0, m.quantity - 1) } })}
                    >
                      −
                    </button>
                    <span>
                      {m.quantity} {m.unit}
                    </span>
                    <button
                      type="button"
                      aria-label={`One more ${m.name}`}
                      onClick={() => update.mutate({ id: m.id, patch: { quantity: m.quantity + 1 } })}
                    >
                      +
                    </button>
                    </div>
                  </td>
                  <td>{m.location ?? '—'}</td>
                  <td>
                    <button type="button" className="link" onClick={() => remove.mutate(m.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
