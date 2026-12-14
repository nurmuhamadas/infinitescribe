import { createBrowserRouter } from 'react-router'

import { AppLayout } from '@/components/layout'
import { HomeView } from '@/views/home'
import { ProjectsView } from '@/views/projects'
import { RouteErrorView } from '@/views/route-error'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <HomeView />,
        errorElement: <RouteErrorView />,
      },
      {
        path: 'projects',
        element: <ProjectsView />,
        errorElement: <RouteErrorView />,
      },
    ],
  },
])
