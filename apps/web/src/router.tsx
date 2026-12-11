import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { Root } from './components/Shell'
import { LendingPage } from './routes/LendingPage'
import { MachinesPage } from './routes/MachinesPage'
import { MaterialsPage } from './routes/MaterialsPage'
import { ProjectPage } from './routes/ProjectPage'
import { ProjectsPage } from './routes/ProjectsPage'

const rootRoute = createRootRoute({ component: Root })

const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects/$projectId',
  component: function ProjectRoute() {
    const { projectId } = projectRoute.useParams()
    return <ProjectPage key={projectId} projectId={projectId} />
  },
})

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: '/', component: ProjectsPage }),
  projectRoute,
  createRoute({ getParentRoute: () => rootRoute, path: '/materials', component: MaterialsPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/machines', component: MachinesPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/lending', component: LendingPage }),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
