import {
  ArrowClockwiseIcon,
  FolderSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { AppState } from '@/components/common/app-state'
import { Button, buttonVariants } from '@/components/ui/button'

import { useDashboard } from '../../hooks/use-dashboard'
import { DashboardMetrics } from './dashboard-metrics'
import { DashboardSkeleton } from './dashboard-skeleton'
import { RecentFilesPanel } from './recent-files-panel'

export function DashboardSection() {
  const { data, isError, isPending, refetch } = useDashboard()

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Completed transcription volume and recent activity across your
            projects.
          </p>
        </div>
        <Link to="/projects" className={buttonVariants()}>
          <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
          Open projects
        </Link>
      </div>

      {isPending ? (
        <DashboardSkeleton />
      ) : isError ? (
        <AppState
          icon={<WarningCircleIcon aria-hidden="true" />}
          title="Couldn't load dashboard"
          description="Check that the backend is reachable, then try loading the overview again."
          primaryAction={
            <Button
              type="button"
              onClick={() => {
                void refetch()
              }}
            >
              <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
              Try again
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">
          <DashboardMetrics
            completedDurationSeconds={data.completed_duration_seconds}
            completedFileCount={data.completed_file_count}
            projectCount={data.project_count}
          />
          <RecentFilesPanel files={data.recent_files} />
        </div>
      )}
    </div>
  )
}
