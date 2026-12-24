import { DashboardSection } from '@/features/dashboard'
import { HealthStatus } from '@/features/health'

export function HomeView() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col px-6 py-10 sm:py-12">
      <DashboardSection headerStatus={<HealthStatus />} />
    </section>
  )
}
