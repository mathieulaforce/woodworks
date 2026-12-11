import type { Material, Part, Project } from '@woodworks/core'
import { formatLength } from '@woodworks/core'
import { useState, type FormEvent } from 'react'
import { useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'
import { readLength } from '../lib/length'
import { ErrorText } from './fields'

const empty = { name: '', length: '', width: '', thickness: '', quantity: '1', materialId: '' }

export function PartsTable({
  project,
  parts,
  materials,
}: {
  project: Project
  parts: Part[]
  materials: Material[]
}) {
  const { unit } = useWorkspace()
  const { create, remove } = useMutations('parts')
  const [draft, setDraft] = useState(empty)
  const [formError, setFormError] = useState<unknown>(null)
  const materialName = new Map(materials.map((m) => [m.id, m.name]))
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setDraft({ ...draft, [key]: e.target.value })

  const add = (e: FormEvent) => {
    e.preventDefault()
    try {
      const quantity = Number(draft.quantity)
      if (!draft.name.trim()) throw new Error('Name: give the part a name, e.g. "Leg"')
      if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity: a whole number, 1 or more')
      create.mutate(
        {
          workspaceId: project.workspaceId,
          projectId: project.id,
          name: draft.name.trim(),
          length: readLength(draft.length, unit, 'Length'),
          width: readLength(draft.width, unit, 'Width'),
          thickness: readLength(draft.thickness, unit, 'Thickness'),
          quantity,
          materialId: draft.materialId || undefined,
        },
        // Keep thickness and material: the next part is often cut from the same board.
        { onSuccess: () => setDraft({ ...empty, thickness: draft.thickness, materialId: draft.materialId }) },
      )
      setFormError(null)
    } catch (err) {
      setFormError(err)
    }
  }

  return (
    <form onSubmit={add}>
      <div className="table-wrap">
        <table className="stack-on-phone">
          <thead>
            <tr>
              <th>Part</th>
              <th>Qty</th>
              <th>Length</th>
              <th>Width</th>
              <th>Thickness</th>
              <th>Material</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {parts.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td data-label="Qty">{p.quantity}</td>
                <td data-label="Length">{formatLength(p.length, unit)}</td>
                <td data-label="Width">{formatLength(p.width, unit)}</td>
                <td data-label="Thickness">{formatLength(p.thickness, unit)}</td>
                <td data-label="Material">{(p.materialId && materialName.get(p.materialId)) || '—'}</td>
                <td>
                  <button type="button" className="link" onClick={() => remove.mutate(p.id)} aria-label={`Remove ${p.name}`}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            <tr className="add-row">
              <td>
                <input aria-label="Part name" value={draft.name} onChange={set('name')} placeholder="Leg" />
              </td>
              <td>
                <input aria-label="Quantity" placeholder="Qty" inputMode="numeric" value={draft.quantity} onChange={set('quantity')} size={3} />
              </td>
              <td>
                <input aria-label="Length" placeholder="Length" inputMode="decimal" value={draft.length} onChange={set('length')} size={6} />
              </td>
              <td>
                <input aria-label="Width" placeholder="Width" inputMode="decimal" value={draft.width} onChange={set('width')} size={6} />
              </td>
              <td>
                <input aria-label="Thickness" placeholder="Thickness" inputMode="decimal" value={draft.thickness} onChange={set('thickness')} size={6} />
              </td>
              <td>
                <select aria-label="Material" value={draft.materialId} onChange={set('materialId')}>
                  <option value="">—</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <button type="submit" disabled={create.isPending}>
                  Add
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ErrorText error={formError ?? create.error ?? remove.error} />
    </form>
  )
}
