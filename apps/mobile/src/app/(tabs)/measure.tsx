import { formatLength, parseLength, type LengthUnit } from '@woodworks/core';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ProjectPicker } from '../../components/ProjectPicker';
import { Button, Chip, ErrorText, Heading, Input, Muted, Screen, styles } from '../../components/ui';
import { useList, useMutations } from '../../lib/queries';
import { colors, space } from '../../lib/theme';
import { useWorkshop } from '../../lib/workshop';

const units: LengthUnit[] = ['mm', 'cm', 'in'];

export default function MeasureScreen() {
  const { workspace, projectId, unit, setUnit } = useWorkshop();
  const measurements = useList('measurements', { projectId: projectId ?? '' }, !!projectId);
  const { create, remove } = useMutations('measurements');
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    if (!projectId) return;
    const mm = parseLength(value, unit);
    if (!label.trim()) return setError('What did you measure? e.g. "Opening width"');
    if (mm === undefined || mm <= 0) return setError(`Enter a length in ${unit}, e.g. ${unit === 'in' ? '23 5/8' : '600'}`);
    setError(null);
    create.mutate({
      workspaceId: workspace.id,
      projectId,
      label: label.trim(),
      value: mm,
      createdAt: new Date().toISOString(),
    });
    setLabel('');
    setValue('');
  };

  return (
    <Screen>
      <ProjectPicker />
      <View style={[styles.inline, { gap: space.sm }]}>
        {units.map((u) => (
          <Chip key={u} label={u === 'in' ? 'inch' : u} active={u === unit} onPress={() => setUnit(u)} />
        ))}
      </View>
      {projectId && (
        <>
          <Input value={label} onChangeText={setLabel} placeholder="What, e.g. Alcove width" />
          <View style={styles.inline}>
            <Input
              style={{ flex: 1, fontSize: 22 }}
              value={value}
              onChangeText={setValue}
              placeholder={unit === 'in' ? '23 5/8' : '600'}
              keyboardType="numbers-and-punctuation"
              returnKeyType="done"
              onSubmitEditing={add}
            />
            <Text style={{ fontSize: 18, color: colors.muted }}>{unit}</Text>
            <Button title="Save" onPress={add} />
          </View>
          <ErrorText error={error ?? create.error ?? measurements.error} />

          <Heading>Measurements</Heading>
          {measurements.data?.length === 0 && <Muted>Nothing measured yet.</Muted>}
          {[...(measurements.data ?? [])].reverse().map((m) => (
            <Pressable
              key={m.id}
              onLongPress={() =>
                Alert.alert('Delete measurement?', m.label, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(m.id) },
                ])
              }
              style={[styles.row, { justifyContent: 'space-between' }]}
            >
              <Text style={styles.rowText}>{m.label}</Text>
              <Text style={[styles.rowText, { fontWeight: '600' }]}>{formatLength(m.value, unit)}</Text>
            </Pressable>
          ))}
          {!!measurements.data?.length && <Muted>Long-press a measurement to delete it.</Muted>}
        </>
      )}
    </Screen>
  );
}
