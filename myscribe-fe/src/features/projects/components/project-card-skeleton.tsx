import { Skeleton } from '@/components/ui/skeleton'

export function ProjectCardSkeleton() {
  return (
    <li aria-hidden="true">
      <div className="project-card-shape bg-muted p-5 pt-9">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="mt-4 h-5 w-3/4" />
        <Skeleton className="mt-2 h-3.5 w-full" />
        <Skeleton className="mt-1.5 h-3.5 w-2/3" />
        <Skeleton className="mt-7 h-3 w-28" />
      </div>
    </li>
  )
}
