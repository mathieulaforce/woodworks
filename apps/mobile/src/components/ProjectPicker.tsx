import type { ProjectStatus } from '@woodworks/core';
import { useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useList } from '../lib/queries';
import { space } from '../lib/theme';
import { useWorkshop } from '../lib/workshop';
import { Chip, Muted } from './ui';

const inShop: ProjectStatus[] = ['building', 'finishing', 'designing', 'idea'];

/** Pick the project you are working on; shown at the top of every shop tab. */
export function ProjectPicker() {
  const { workspace, projectId, setProjectId } = useWorkshop();
  const projects = useList('projects', { workspaceId: workspace.id });
  const active = (projects.data ?? [])
    .filter((p) => inShop.includes(p.status))
    .sort((a, b) => inShop.indexOf(a.status) - inShop.indexOf(b.status));

  // Fall back to the first project when none is picked or it was deleted.
  useEffect(() => {
    if (!projects.data) return;
    if (!projectId || !projects.data.some((p) => p.id === projectId)) {
      setProjectId(active[0]?.id ?? null);
    }
  }, [projects.data, projectId, active, setProjectId]);

  if (projects.data && active.length === 0) {
    return <Muted>No active projects yet.</Muted>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
      {active.map((p) => (
        <Chip key={p.id} label={p.name} active={p.id === projectId} onPress={() => setProjectId(p.id)} />
      ))}
    </ScrollView>
  );
}
