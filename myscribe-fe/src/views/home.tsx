import { HealthStatus } from '@/features/health'

export function HomeView() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-24">
      <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
        Transcription workspace
      </p>
      <h1 className="font-heading text-4xl font-semibold tracking-tight text-foreground">
        MyScribe
      </h1>
      <p className="max-w-prose text-base text-muted-foreground">
        Turn audio and video into text. The frontend shell is ready for the
        transcription domain to move in.
      </p>
      <HealthStatus />
    </section>
  )
}
