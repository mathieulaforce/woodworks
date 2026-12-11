import { localDate, type AssetKind } from '@woodworks/core'
import { Availability } from '../components/Availability'
import { useState, type FormEvent } from 'react'
import { ErrorText, Field, Select } from '../components/fields'
import { assetConditionLabels, assetKindLabels, options } from '../lib/labels'
import { useList, useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'

export function MachinesPage() {
  const { workspace } = useWorkspace()
  const assets = useList('assets', { workspaceId: workspace.id })
  const loans = useList('loans', { workspaceId: workspace.id, direction: 'lent_out', status: 'active' })
  const contacts = useList('contacts', { workspaceId: workspace.id })
  const contactName = new Map((contacts.data ?? []).map((c) => [c.id, c.name]))
  const lentOut = new Map((loans.data ?? []).filter((l) => l.assetId).map((l) => [l.assetId!, l]))
  const today = localDate(new Date())
  const { create, update, remove } = useMutations('assets')
  const [kind, setKind] = useState<AssetKind>('machine')
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [location, setLocation] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    create.mutate(
      {
        workspaceId: workspace.id,
        kind,
        name: name.trim(),
        brand: brand.trim() || undefined,
        condition: 'good',
        location: location.trim() || undefined,
      },
      { onSuccess: () => (setName(''), setBrand('')) },
    )
  }

  const kinds = options(assetKindLabels)

  return (
    <section>
      <h1>Machines and tools</h1>
      <p className="muted">What you own, where it is, and whether it needs attention.</p>

      <form className="grid-form" onSubmit={add}>
        <Field label="Kind">
          <Select<AssetKind> value={kind} options={kinds} onChange={setKind} />
        </Field>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Table saw" />
        </Field>
        <Field label="Brand / model">
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Scheppach HS105" />
        </Field>
        <Field label="Location">
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Garage" />
        </Field>
        <button type="submit" disabled={create.isPending || !name.trim()}>
          Add
        </button>
      </form>
      <ErrorText error={create.error ?? update.error ?? remove.error ?? assets.error} />

      {assets.data?.length === 0 && <p className="muted">No machines or tools yet.</p>}
      {kinds.map(({ value, label }) => {
        const items = assets.data?.filter((a) => a.kind === value) ?? []
        if (items.length === 0) return null
        return (
          <div key={value}>
            <h2>{label}s</h2>
            <ul className="cards">
              {items.map((a) => (
                <li key={a.id} className={`card condition-${a.condition}`}>
                  <strong>{a.name}</strong>
                  {a.brand && <span className="muted">{a.brand}</span>}
                  {a.location && <span className="muted">📍 {a.location}</span>}
                  {lentOut.has(a.id) && (() => {
                    const loan = lentOut.get(a.id)!
                    const late = loan.dueOn && loan.dueOn < today
                    return (
                      <span className={`badge ${late ? 'late' : ''}`}>
                        Lent to {contactName.get(loan.contactId) ?? 'someone'}
                        {loan.dueOn && ` until ${loan.dueOn}`}
                      </span>
                    )
                  })()}
                  <Availability asset={a} />
                  <div className="card-actions">
                    <Select
                      name={`condition-${a.id}`}
                      value={a.condition}
                      options={options(assetConditionLabels)}
                      onChange={(condition) => update.mutate({ id: a.id, patch: { condition } })}
                    />
                    <button type="button" className="link" onClick={() => remove.mutate(a.id)}>
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
