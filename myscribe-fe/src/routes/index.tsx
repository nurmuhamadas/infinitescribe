import { createBrowserRouter } from 'react-router'

import { AppLayout } from '@/components/layout'
import { HomeView } from '@/views/home'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <HomeView />,
      },
    ],
  },
])
