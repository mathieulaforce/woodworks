import { useQuery } from '@tanstack/react-query'
import type { LengthUnit, Workspace } from '@woodworks/core'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { store } from './backend'

interface WorkspaceContextValue {
  workspace: Workspace
  unit: LengthUnit
  setUnit(unit: LengthUnit): void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)
const UNIT_KEY = 'woodworks:unit'

/** First visit: every user gets a personal workspace to start in. */
async function loadOrCreateWorkspace(): Promise<Workspace> {
  const existing = await store.listWorkspaces()
  return existing[0] ?? (await store.createWorkspace('My workshop'))
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const query = useQuery({ queryKey: ['workspace'], queryFn: loadOrCreateWorkspace })
  const [unit, setUnitState] = useState<LengthUnit>(
    () => (localStorage.getItem(UNIT_KEY) as LengthUnit | null) ?? 'mm',
  )

  if (query.isPending) return <p className="muted">Opening your workshop…</p>
  if (query.isError) return <p className="error">Could not load your workspace: {query.error.message}</p>

  const setUnit = (next: LengthUnit) => {
    localStorage.setItem(UNIT_KEY, next)
    setUnitState(next)
  }

  return (
    <WorkspaceContext.Provider value={{ workspace: query.data, unit, setUnit }}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return value
}
