import { buildCutList, shoppingFromCutList } from '@woodworks/core';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, CheckRow, ErrorText, Heading, Input, Muted, Screen, styles } from '../../components/ui';
import { ProjectPicker } from '../../components/ProjectPicker';
import { useList, useMutations } from '../../lib/queries';
import { useWorkshop } from '../../lib/workshop';

const formatQty = (n: number) => String(Number(n.toFixed(2)));

export default function ShoppingScreen() {
  const { workspace, projectId } = useWorkshop();
  const items = useList('shopping', { workspaceId: workspace.id });
  const parts = useList('parts', { projectId: projectId ?? '' }, !!projectId);
  const materials = useList('materials', { workspaceId: workspace.id });
  const { create, update, remove } = useMutations('shopping');
  const [name, setName] = useState('');

  const all = items.data ?? [];
  const forProject = all.filter((i) => !i.projectId || i.projectId === projectId);
  const toBuy = forProject.filter((i) => !i.bought);
  const bought = forProject.filter((i) => i.bought);

  const add = () => {
    if (!name.trim()) return;
    create.mutate({
      workspaceId: workspace.id,
      projectId: projectId ?? undefined,
      name: name.trim(),
      quantity: 1,
      unit: 'pcs',
      bought: false,
    });
    setName('');
  };

  // One line per material and thickness, skipping what is already on the list.
  const addFromCutList = async () => {
    if (!projectId || !parts.data || !materials.data) return;
    const existing = new Set(forProject.map((i) => i.name));
    const suggestions = shoppingFromCutList(buildCutList(parts.data, materials.data));
    for (const s of suggestions.filter((s) => !existing.has(s.name))) {
      await create.mutateAsync({ workspaceId: workspace.id, projectId, bought: false, ...s });
    }
  };

  const clearBought = () => bought.forEach((i) => remove.mutate(i.id));

  return (
    <Screen>
      <ProjectPicker />
      <View style={styles.inline}>
        <Input
          style={{ flex: 1 }}
          value={name}
          onChangeText={setName}
          placeholder="Add item, e.g. Sandpaper P180"
          returnKeyType="done"
          onSubmitEditing={add}
        />
        <Button title="Add" onPress={add} disabled={!name.trim()} />
      </View>
      {!!parts.data?.length && (
        <Button title="Add wood from the cut list (+20% waste)" variant="outline" onPress={addFromCutList} />
      )}
      <ErrorText error={create.error ?? update.error ?? remove.error ?? items.error} />

      <Heading>To buy ({toBuy.length})</Heading>
      {items.data && toBuy.length === 0 && <Muted>Nothing to buy.</Muted>}
      {toBuy.map((i) => (
        <CheckRow
          key={i.id}
          checked={false}
          label={i.name}
          detail={`${formatQty(i.quantity)} ${i.unit}${i.projectId ? '' : ' · general'}`}
          onToggle={() => update.mutate({ id: i.id, patch: { bought: true } })}
        />
      ))}

      {bought.length > 0 && (
        <>
          <Heading>In the cart ({bought.length})</Heading>
          {bought.map((i) => (
            <CheckRow
              key={i.id}
              checked
              label={i.name}
              onToggle={() => update.mutate({ id: i.id, patch: { bought: false } })}
            />
          ))}
          <Button title="Clear bought items" variant="outline" onPress={clearBought} />
        </>
      )}
    </Screen>
  );
}
