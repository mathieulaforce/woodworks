import { useNavigate } from '@tanstack/react-router'
import { formatLength, type Project } from '@woodworks/core'
import { useState } from 'react'
import { CutListView } from '../components/CutListView'
import { ErrorText, Field, Select } from '../components/fields'
import { PartsTable } from '../components/PartsTable'
import { ProjectPhotos } from '../components/ProjectPhotos'
import { options, projectStatusLabels } from '../lib/labels'
import { useItem, useList, useMutations } from '../lib/queries'
import { useWorkspace } from '../lib/workspace'

export function ProjectPage({ projectId }: { projectId: string }) {
  const project = useItem('projects', projectId)

  if (project.isPending) return <p className="muted">Loading…</p>
  if (project.isError) return <ErrorText error={project.error} />
  if (!project.data) return <p>This project does not exist (anymore).</p>
  return <ProjectView project={project.data} />
}

function ProjectView({ project }: { project: Project }) {
  const { workspace, unit } = useWorkspace()
  const navigate = useNavigate()
  const { update, remove } = useMutations('projects')
  const parts = useList('parts', { projectId: project.id })
  const materials = useList('materials', { workspaceId: workspace.id })
  const [description, setDescription] = useState(project.description ?? '')

  const deleteProject = () => {
    if (!window.confirm(`Delete "${project.name}" and all its parts?`)) return
    remove.mutate(project.id, { onSuccess: () => navigate({ to: '/' }) })
  }

  return (
    <section>
      <div className="title-row">
        <h1>{project.name}</h1>
        <Select
          name="status"
          value={project.status}
          options={options(projectStatusLabels)}
          onChange={(status) => update.mutate({ id: project.id, patch: { status } })}
        />
      </div>
      <Field label="Notes">
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() =>
            description !== (project.description ?? '') &&
            update.mutate({ id: project.id, patch: { description: description || undefined } })
          }
          placeholder="Dimensions, inspiration, wood choice, joinery…"
        />
      </Field>
      <ErrorText error={update.error ?? remove.error} />

      <h2>Parts</h2>
      <p className="muted">
        All sizes in {unit === 'in' ? 'inches' : unit}. Length runs along the grain. Example:{' '}
        {formatLength(720, unit)} long leg.
      </p>
      <PartsTable project={project} parts={parts.data ?? []} materials={materials.data ?? []} />

      <h2>Cut list</h2>
      <CutListView parts={parts.data ?? []} materials={materials.data ?? []} />

      <h2>Photos</h2>
      <ProjectPhotos project={project} />

      <p>
        <button type="button" className="danger" onClick={deleteProject}>
          Delete project
        </button>
      </p>
    </section>
  )
}
