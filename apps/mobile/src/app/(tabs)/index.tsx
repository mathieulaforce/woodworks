import { useState } from 'react';
import { Alert, View } from 'react-native';
import { ProjectPicker } from '../../components/ProjectPicker';
import { Button, CheckRow, ErrorText, Heading, Input, Muted, Screen, styles } from '../../components/ui';
import { useList, useMutations } from '../../lib/queries';
import { useWorkshop } from '../../lib/workshop';

export default function TodayScreen() {
  const { workspace, projectId, setProjectId } = useWorkshop();
  const tasks = useList('tasks', { projectId: projectId ?? '' }, !!projectId);
  const assets = useList('assets', { workspaceId: workspace.id });
  const { create, update, remove } = useMutations('tasks');
  const projects = useMutations('projects');
  const [title, setTitle] = useState('');
  const [projectName, setProjectName] = useState('');

  const machineName = new Map((assets.data ?? []).map((a) => [a.id, a.name]));
  const list = tasks.data ?? [];
  const open = list.filter((t) => !t.done);
  const done = list.filter((t) => t.done);

  const add = () => {
    if (!projectId || !title.trim()) return;
    const position = list.reduce((max, t) => Math.max(max, t.position + 1), 0);
    create.mutate({ workspaceId: workspace.id, projectId, title: title.trim(), done: false, position });
    setTitle('');
  };

  const addProject = () => {
    if (!projectName.trim()) return;
    projects.create.mutate(
      { workspaceId: workspace.id, name: projectName.trim(), status: 'building' },
      { onSuccess: (p) => (setProjectId(p.id), setProjectName('')) },
    );
  };

  const confirmRemove = (id: string, name: string) =>
    Alert.alert('Remove step?', name, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove.mutate(id) },
    ]);

  return (
    <Screen>
      <ProjectPicker />
      {!projectId && (
      <View style={styles.inline}>
        <Input
          style={{ flex: 1 }}
          value={projectName}
          onChangeText={setProjectName}
          placeholder="What are you building?"
          returnKeyType="done"
          onSubmitEditing={addProject}
        />
        <Button title="Start" onPress={addProject} disabled={!projectName.trim()} />
      </View>
      )}

      {projectId && (
        <>
          <Heading>To do ({open.length})</Heading>
          {open.map((t) => (
            <CheckRow
              key={t.id}
              checked={false}
              label={t.title}
              detail={t.assetId ? `Needs ${machineName.get(t.assetId) ?? 'a machine'}` : undefined}
              onToggle={() => update.mutate({ id: t.id, patch: { done: true } })}
              onLongPress={() => confirmRemove(t.id, t.title)}
            />
          ))}
          {tasks.data && open.length === 0 && <Muted>Nothing left to do. Add the next step below.</Muted>}
          <View style={styles.inline}>
            <Input
              style={{ flex: 1 }}
              value={title}
              onChangeText={setTitle}
              placeholder="Next step, e.g. Cut tenons"
              returnKeyType="done"
              onSubmitEditing={add}
            />
            <Button title="Add" onPress={add} disabled={!title.trim()} />
          </View>
          <ErrorText error={create.error ?? update.error ?? remove.error ?? tasks.error} />

          {done.length > 0 && <Heading>Done ({done.length})</Heading>}
          {done.map((t) => (
            <CheckRow
              key={t.id}
              checked
              label={t.title}
              onToggle={() => update.mutate({ id: t.id, patch: { done: false } })}
              onLongPress={() => confirmRemove(t.id, t.title)}
            />
          ))}
        </>
      )}
    </Screen>
  );
}
