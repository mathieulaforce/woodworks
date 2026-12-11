import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Asset, Id, Material, Measurement, Part, Project, ShoppingItem, Task } from '@woodworks/core';
import type { Collection, NewRecord, RecordPatch } from '@woodworks/data';
import { store } from './backend';

interface Items {
  projects: Project;
  parts: Part;
  materials: Material;
  assets: Asset;
  tasks: Task;
  measurements: Measurement;
  shopping: ShoppingItem;
}
type Name = keyof Items;

const collection = <C extends Name>(name: C) => store[name] as unknown as Collection<Items[C]>;

export function useList<C extends Name>(name: C, where: Partial<Items[C]>, enabled = true) {
  return useQuery({ queryKey: [name, where], queryFn: () => collection(name).list(where), enabled });
}

export function useMutations<C extends Name>(name: C) {
  const client = useQueryClient();
  const items = collection(name);
  const onSettled = () => client.invalidateQueries({ queryKey: [name] });
  return {
    create: useMutation({ mutationFn: (v: NewRecord<Items[C]>) => items.create(v), onSettled }),
    update: useMutation({
      mutationFn: ({ id, patch }: { id: Id; patch: RecordPatch<Items[C]> }) => items.update(id, patch),
      onSettled,
    }),
    remove: useMutation({ mutationFn: (id: Id) => items.remove(id), onSettled }),
  };
}
