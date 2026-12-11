import { Link } from '@tanstack/react-router'
import type { ProjectStatus } from '@woodworks/core'
import { useState, type FormEvent } from 'react'
import { ErrorText, Field } from '../components/fields'
import { projectStatusLabels } from '../lib/labels'
import { useList, useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'

const statusOrder: ProjectStatus[] = ['building', 'finishing', 'designing', 'idea', 'on_hold', 'done']

export function ProjectsPage() {
  const { workspace } = useWorkspace()
  const projects = useList('projects', { workspaceId: workspace.id })
  const { create } = useMutations('projects')
  const [name, setName] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    create.mutate(
      { workspaceId: workspace.id, name: name.trim(), status: 'idea' },
      { onSuccess: () => setName('') },
    )
  }

  const sorted = [...(projects.data ?? [])].sort(
    (a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status),
  )

  return (
    <section>
      <h1>Projects</h1>
      <form className="inline-form" onSubmit={add}>
        <Field label="New project">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Oak side table" />
        </Field>
        <button type="submit" disabled={create.isPending}>
          Add project
        </button>
      </form>
      <ErrorText error={create.error ?? projects.error} />

      {projects.isPending ? (
        <p className="muted">Loading…</p>
      ) : sorted.length === 0 ? (
        <p className="muted">No projects yet. Add your first one above.</p>
      ) : (
        <ul className="cards">
          {sorted.map((p) => (
            <li key={p.id}>
              <Link to="/projects/$projectId" params={{ projectId: p.id }} className="card">
                <strong>{p.name}</strong>
                <span className={`badge status-${p.status}`}>{projectStatusLabels[p.status]}</span>
                {p.description && <span className="muted">{p.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
