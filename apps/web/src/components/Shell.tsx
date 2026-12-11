import { Link, Outlet } from '@tanstack/react-router'
import type { LengthUnit } from '@woodworks/core'
import { signOut } from '../lib/auth'
import { useAuth } from '../lib/session'
import { WorkspaceProvider, useWorkspace } from '../lib/workspace'
import { SignInPage } from '../routes/SignInPage'
import { Select } from './fields'

const units: { value: LengthUnit; label: string }[] = [
  { value: 'mm', label: 'mm' },
  { value: 'cm', label: 'cm' },
  { value: 'in', label: 'inch' },
]

function Shell() {
  const { workspace, unit, setUnit } = useWorkspace()
  const auth = useAuth()
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          Woodworks
        </Link>
        <nav>
          <Link to="/" activeOptions={{ exact: true }}>
            Projects
          </Link>
          <Link to="/materials">Materials</Link>
          <Link to="/machines">Machines</Link>
          <Link to="/lending">Lending</Link>
        </nav>
        <div className="topbar-end">
          <Select name="unit" value={unit} options={units} onChange={setUnit} />
          {auth.status === 'signed_in' && !auth.demo && (
            <button type="button" className="link" onClick={() => void signOut()}>
              Sign out
            </button>
          )}
        </div>
      </header>
      {auth.status === 'signed_in' && auth.demo && (
        <p className="demo-banner">
          Demo mode: data is saved in this browser only. Set the Supabase keys to sign in and sync.
        </p>
      )}
      <main>
        <p className="muted workspace-name">{workspace.name}</p>
        <Outlet />
      </main>
    </>
  )
}

export function Root() {
  const auth = useAuth()
  if (auth.status === 'loading') return <p className="muted">Loading…</p>
  if (auth.status === 'signed_out') return <SignInPage />
  return (
    <WorkspaceProvider>
      <Shell />
    </WorkspaceProvider>
  )
}

