import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Project, ProjectPhoto } from '@woodworks/core'
import { useRef, useState, type ChangeEvent } from 'react'
import { store } from '../lib/backend'
import { shrinkImage } from '../lib/images'
import { ErrorText } from './fields'

export function ProjectPhotos({ project }: { project: Project }) {
  const client = useQueryClient()
  const queryKey = ['photos', project.id]
  const photos = useQuery({ queryKey, queryFn: () => store.photos.list(project.id) })
  const [caption, setCaption] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const refresh = () => client.invalidateQueries({ queryKey })

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        await store.photos.upload({
          workspaceId: project.workspaceId,
          projectId: project.id,
          file: await shrinkImage(file),
          caption: caption.trim() || undefined,
        })
      }
    },
    onSuccess: () => setCaption(''),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (photo: ProjectPhoto) => store.photos.remove(photo),
    onSettled: refresh,
  })

  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (files.length) upload.mutate(files)
  }

  return (
    <div>
      <div className="inline-form">
        <input
          aria-label="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Caption (optional), e.g. Dry fit of the aprons"
        />
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={onFiles} />
        <button type="button" onClick={() => input.current?.click()} disabled={upload.isPending}>
          {upload.isPending ? 'Uploading…' : 'Add photos'}
        </button>
      </div>
      <ErrorText error={upload.error ?? remove.error ?? photos.error} />
      {photos.data?.length === 0 && <p className="muted">No photos yet. Snap the glue-up!</p>}
      <ul className="photos">
        {photos.data?.map((p) => (
          <li key={p.id}>
            <a href={p.url} target="_blank" rel="noreferrer">
              <img src={p.url} alt={p.caption ?? 'Project photo'} loading="lazy" />
            </a>
            <div className="photo-meta">
              <span>{p.caption ?? new Date(p.takenAt).toLocaleDateString()}</span>
              <button type="button" className="link" onClick={() => remove.mutate(p)}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
