import { WEEKDAYS, describeWindow, upcomingSlots, type Asset } from '@woodworks/core'
import { useState, type FormEvent } from 'react'
import { useList, useMutations } from '../lib/queries'
import { ErrorText } from './fields'

const dayOptions = WEEKDAYS.map((label, value) => ({ value, label }))
const slotFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Weekly times a machine can be used, e.g. the school CNC on Tuesday evenings. */
export function Availability({ asset }: { asset: Asset }) {
  const windows = useList('availability', { assetId: asset.id })
  const { create, remove } = useMutations('availability')
  const [open, setOpen] = useState(false)
  const [weekday, setWeekday] = useState(2)
  const [start, setStart] = useState('18:00')
  const [end, setEnd] = useState('21:00')
  const [error, setError] = useState<string | null>(null)

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (end <= start) return setError('End time must be after start time')
    setError(null)
    create.mutate(
      { workspaceId: asset.workspaceId, assetId: asset.id, weekday, startTime: start, endTime: end },
      { onSuccess: () => setOpen(false) },
    )
  }

  const list = windows.data ?? []
  const next = upcomingSlots(list, new Date(), 1)[0]

  return (
    <div className="availability">
      {list.length === 0 ? (
        <span className="muted">Available any time</span>
      ) : (
        <>
          <ul>
            {list.map((w) => (
              <li key={w.id}>
                {describeWindow(w)}{' '}
                <button type="button" className="link" aria-label={`Remove ${describeWindow(w)}`} onClick={() => remove.mutate(w.id)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          {next && <span className="muted">Next: {slotFormat.format(next.start)}</span>}
        </>
      )}
      {open ? (
        <form className="availability-form" onSubmit={add}>
          <select aria-label="Day" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {dayOptions.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <input aria-label="From" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          <input aria-label="Until" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          <button type="submit">Save</button>
        </form>
      ) : (
        <button type="button" className="link" onClick={() => setOpen(true)}>
          {list.length ? 'Add time' : 'Only at certain times?'}
        </button>
      )}
      <ErrorText error={error ?? create.error ?? remove.error} />
    </div>
  )
}
