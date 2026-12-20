import { createBrowserRouter, type RouteObject } from 'react-router'

import { AppLayout } from '@/components/layout'
import { FileDetailView } from '@/views/file-detail'
import { HomeView } from '@/views/home'
import { NotFoundView } from '@/views/not-found'
import { ProjectDetailView } from '@/views/project-detail'
import { ProjectsView } from '@/views/projects'
import { RouteErrorView } from '@/views/route-error'
import { SettingsView } from '@/views/settings'

export const routes: RouteObject[] = [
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
      {
        path: 'projects/:projectId',
        element: <ProjectDetailView />,
        errorElement: <RouteErrorView />,
      },
      {
        path: 'projects/:projectId/folders/:folderId',
        element: <ProjectDetailView />,
        errorElement: <RouteErrorView />,
      },
      {
        path: 'projects/:projectId/files/:fileId',
        element: <FileDetailView />,
        errorElement: <RouteErrorView />,
      },
      {
        path: 'settings',
        element: <SettingsView />,
        errorElement: <RouteErrorView />,
      },
      {
        path: '*',
        element: <NotFoundView />,
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
