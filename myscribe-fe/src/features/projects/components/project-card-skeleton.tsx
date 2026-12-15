import { Skeleton } from '@/components/ui/skeleton'

export function ProjectCardSkeleton() {
  return (
    <li aria-hidden="true">
      <div className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
        <Skeleton className="size-9 rounded-lg" />
        <Skeleton className="mt-4 h-5 w-3/4" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-1.5 h-4 w-2/3" />
        <div className="mt-5 flex items-center gap-4 border-t border-border/70 pt-3.5">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-14" />
        </div>
      </div>
    </li>
  )
}
