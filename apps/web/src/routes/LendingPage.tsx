import { isOverdue, localDate, type Loan, type LoanDirection } from '@woodworks/core'
import { useState, type FormEvent } from 'react'
import { ErrorText, Field, Select } from '../components/fields'
import { loanStatusLabels } from '../lib/labels'
import { useList, useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'

const NEW_PERSON = '__new__'
const directions: { value: LoanDirection; label: string }[] = [
  { value: 'lent_out', label: 'I lend something out' },
  { value: 'borrowed', label: 'I borrow something' },
]

export function LendingPage() {
  const { workspace } = useWorkspace()
  const loans = useList('loans', { workspaceId: workspace.id })
  const contacts = useList('contacts', { workspaceId: workspace.id })
  const assets = useList('assets', { workspaceId: workspace.id })
  const loanOps = useMutations('loans')
  const contactOps = useMutations('contacts')
  const today = localDate(new Date())

  const [direction, setDirection] = useState<LoanDirection>('lent_out')
  const [assetId, setAssetId] = useState('')
  const [itemName, setItemName] = useState('')
  const [contactId, setContactId] = useState('')
  const [newPerson, setNewPerson] = useState('')
  const [startsOn, setStartsOn] = useState(today)
  const [dueOn, setDueOn] = useState('')
  const [formError, setFormError] = useState<unknown>(null)

  const people = contacts.data ?? []
  const name = new Map(people.map((c) => [c.id, c.name]))
  const lentAssetIds = new Set(
    (loans.data ?? []).filter((l) => l.direction === 'lent_out' && l.status !== 'returned' && l.status !== 'cancelled').map((l) => l.assetId),
  )

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    try {
      const asset = direction === 'lent_out' ? assets.data?.find((a) => a.id === assetId) : undefined
      const assetName = asset?.name ?? itemName.trim()
      if (!assetName) throw new Error(direction === 'lent_out' ? 'Pick what you lend out' : 'What are you borrowing?')
      let person = contactId
      if (!person || person === NEW_PERSON) {
        if (!newPerson.trim()) throw new Error('Who? Pick a person or type a name')
        // People without the app are just a name you type.
        person = (await contactOps.create.mutateAsync({ workspaceId: workspace.id, name: newPerson.trim() })).id
      }
      if (dueOn && dueOn < startsOn) throw new Error('The return date is before the start date')
      await loanOps.create.mutateAsync({
        workspaceId: workspace.id,
        direction,
        assetId: asset?.id,
        assetName,
        contactId: person,
        status: startsOn <= today ? 'active' : 'requested',
        startsOn,
        dueOn: dueOn || undefined,
      })
      setAssetId('')
      setItemName('')
      setContactId(person)
      setNewPerson('')
      setDueOn('')
    } catch (err) {
      setFormError(err)
    }
  }

  const setStatus = (loan: Loan, status: Loan['status']) => loanOps.update.mutate({ id: loan.id, patch: { status } })

  const open = (loans.data ?? []).filter((l) => l.status === 'active' || l.status === 'requested')
  const closed = (loans.data ?? []).filter((l) => l.status === 'returned' || l.status === 'cancelled').reverse()

  const loanRow = (l: Loan) => {
    const late = isOverdue(l, today)
    const who = name.get(l.contactId) ?? 'someone'
    return (
      <li key={l.id} className={`card ${late ? 'condition-broken' : ''}`}>
        <strong>{l.assetName}</strong>
        <span>{l.direction === 'lent_out' ? `Lent to ${who}` : `Borrowed from ${who}`}</span>
        <span className="muted">
          {l.startsOn}
          {l.dueOn && ` → ${l.dueOn}`} · {loanStatusLabels[l.status]}
          {late && <strong className="error"> · overdue</strong>}
        </span>
        <div className="card-actions">
          {l.status === 'requested' && (
            <button type="button" onClick={() => setStatus(l, 'active')}>
              Handed over
            </button>
          )}
          {l.status === 'active' && (
            <button type="button" onClick={() => setStatus(l, 'returned')}>
              Returned
            </button>
          )}
          {(l.status === 'requested' || l.status === 'active') && (
            <button type="button" className="link" onClick={() => setStatus(l, 'cancelled')}>
              Cancel
            </button>
          )}
        </div>
      </li>
    )
  }

  return (
    <section>
      <h1>Lending</h1>
      <p className="muted">
        Keep track of tools you lend to friends and what you borrow. People don't need the app: just type
        their name.
      </p>

      <form className="grid-form" onSubmit={add}>
        <Field label="What happens">
          <Select<LoanDirection> value={direction} options={directions} onChange={setDirection} />
        </Field>
        {direction === 'lent_out' ? (
          <Field label="Tool or machine">
            <select value={assetId} onChange={(e) => setAssetId(e.target.value)}>
              <option value="">Pick one…</option>
              {assets.data?.map((a) => (
                <option key={a.id} value={a.id} disabled={lentAssetIds.has(a.id)}>
                  {a.name}
                  {lentAssetIds.has(a.id) ? ' (already lent out)' : ''}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="What">
            <input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Domino joiner" />
          </Field>
        )}
        <Field label={direction === 'lent_out' ? 'Lent to' : 'Borrowed from'}>
          <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
            <option value="">{people.length ? 'Pick a person…' : 'New person'}</option>
            {people.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {people.length > 0 && <option value={NEW_PERSON}>Someone new…</option>}
          </select>
        </Field>
        {(!contactId || contactId === NEW_PERSON) && (
          <Field label="Name">
            <input value={newPerson} onChange={(e) => setNewPerson(e.target.value)} placeholder="Jan from the club" />
          </Field>
        )}
        <Field label="Start date">
          <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </Field>
        <Field label="Back by (optional)">
          <input type="date" value={dueOn} min={startsOn} onChange={(e) => setDueOn(e.target.value)} />
        </Field>
        <button type="submit" disabled={loanOps.create.isPending}>
          Save
        </button>
      </form>
      <ErrorText error={formError ?? loanOps.update.error ?? loans.error} />

      <h2>Out now and planned</h2>
      {open.length === 0 ? <p className="muted">Nothing lent out or borrowed.</p> : <ul className="cards">{open.map(loanRow)}</ul>}

      {closed.length > 0 && (
        <>
          <h2>History</h2>
          <ul className="cards">{closed.map(loanRow)}</ul>
        </>
      )}
    </section>
  )
}
