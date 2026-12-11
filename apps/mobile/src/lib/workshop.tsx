import { useQuery } from '@tanstack/react-query';
import type { Id, LengthUnit, Workspace } from '@woodworks/core';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { store } from './backend';
import { colors } from './theme';

interface Workshop {
  workspace: Workspace;
  /** The project you are working on in the shop. */
  projectId: Id | null;
  setProjectId(id: Id | null): void;
  unit: LengthUnit;
  setUnit(unit: LengthUnit): void;
}

const WorkshopContext = createContext<Workshop | null>(null);
const PROJECT_KEY = 'woodworks:activeProject';
const UNIT_KEY = 'woodworks:unit';

async function loadWorkspace() {
  return (await store.listWorkspaces())[0] ?? (await store.createWorkspace('My workshop'));
}

export function WorkshopProvider({ children }: { children: ReactNode }) {
  const workspace = useQuery({ queryKey: ['workspace'], queryFn: loadWorkspace });
  const [projectId, setProject] = useState<Id | null>(() => localStorage.getItem(PROJECT_KEY));
  const [unit, setUnitState] = useState<LengthUnit>(
    () => (localStorage.getItem(UNIT_KEY) as LengthUnit | null) ?? 'mm',
  );

  if (!workspace.data) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        {workspace.error ? (
          <Text style={{ color: colors.danger }}>{workspace.error.message}</Text>
        ) : (
          <ActivityIndicator color={colors.accent} />
        )}
      </View>
    );
  }

  const value: Workshop = {
    workspace: workspace.data,
    projectId,
    setProjectId(id) {
      if (id) localStorage.setItem(PROJECT_KEY, id);
      else localStorage.removeItem(PROJECT_KEY);
      setProject(id);
    },
    unit,
    setUnit(next) {
      localStorage.setItem(UNIT_KEY, next);
      setUnitState(next);
    },
  };
  return <WorkshopContext.Provider value={value}>{children}</WorkshopContext.Provider>;
}

export function useWorkshop(): Workshop {
  const value = useContext(WorkshopContext);
  if (!value) throw new Error('useWorkshop must be used inside WorkshopProvider');
  return value;
}
