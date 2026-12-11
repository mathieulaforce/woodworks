import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Asset, AvailabilityWindow, Contact, Id, Loan, Material, Part, Project } from '@woodworks/core'
import type { Collection, NewRecord, RecordPatch } from '@woodworks/data'
import { store } from './backend'

interface Items {
  projects: Project
  parts: Part
  materials: Material
  assets: Asset
  contacts: Contact
  loans: Loan
  availability: AvailabilityWindow
}
type CollectionName = keyof Items
type Item<C extends CollectionName> = Items[C]

function collection<C extends CollectionName>(name: C): Collection<Item<C>> {
  return store[name] as unknown as Collection<Item<C>>
}

export function useList<C extends CollectionName>(name: C, where: Partial<Item<C>>) {
  return useQuery({
    queryKey: [name, where],
    queryFn: () => collection(name).list(where),
  })
}

export function useItem<C extends CollectionName>(name: C, id: Id) {
  return useQuery({
    queryKey: [name, 'item', id],
    queryFn: async () => (await collection(name).get(id)) ?? null,
  })
}

/** Create, update and remove for one collection; every change refreshes its lists. */
export function useMutations<C extends CollectionName>(name: C) {
  const client = useQueryClient()
  const items = collection(name)
  // Removing a project or material also changes parts.
  const onSuccess = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: [name] }),
      name !== 'parts' && client.invalidateQueries({ queryKey: ['parts'] }),
    ])

  return {
    create: useMutation({ mutationFn: (input: NewRecord<Item<C>>) => items.create(input), onSuccess }),
    update: useMutation({
      mutationFn: ({ id, patch }: { id: Id; patch: RecordPatch<Item<C>> }) => items.update(id, patch),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (id: Id) => items.remove(id), onSuccess }),
  }
}
