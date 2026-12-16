import { Skeleton } from '@/components/ui/skeleton'

export function ProjectDetailLoading() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10 sm:py-14"
    >
      <span className="sr-only">Loading project…</span>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full rounded-lg" aria-hidden="true" />
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]" aria-hidden="true">
        <Skeleton className="hidden h-56 rounded-xl lg:block" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </section>
  )
}
