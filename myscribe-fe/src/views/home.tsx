import { Separator } from '@/components/ui/separator'
import { DashboardSection } from '@/features/dashboard'
import { HealthStatus } from '@/features/health'

export function HomeView() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10 sm:py-12">
      <DashboardSection />
      <Separator />
      <div className="flex items-center justify-between gap-4">
        <HealthStatus />
      </div>
    </section>
  )
}
