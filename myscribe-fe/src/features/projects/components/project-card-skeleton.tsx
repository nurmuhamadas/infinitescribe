import { cn } from '@/lib/utils'

const shimmerClassName = cn(
  // shadcn's shimmer paints text; switch it to a block fill for skeleton bars.
  'shimmer shimmer-duration-1600 rounded-md bg-muted-foreground/15 text-muted-foreground/20',
  'bg-clip-border! [-webkit-background-clip:border-box]! [-webkit-text-fill-color:currentColor]!',
)

interface SkeletonBarProps {
  className?: string
}

function SkeletonBar({ className }: SkeletonBarProps) {
  return <div className={cn(shimmerClassName, className)} />
}

export function ProjectCardSkeleton() {
  return (
    <li aria-hidden="true">
      <div className="project-card-shape bg-muted p-5 pt-9">
        <SkeletonBar className="h-2.5 w-20" />
        <SkeletonBar className="mt-4 h-5 w-3/4" />
        <SkeletonBar className="mt-2 h-3.5 w-full" />
        <SkeletonBar className="mt-1.5 h-3.5 w-2/3" />
        <SkeletonBar className="mt-7 h-3 w-28" />
      </div>
    </li>
  )
}
