import { useRouteError } from 'react-router'

import { describeRouteError } from '@/utils/route-error'

export function RouteErrorView() {
  const error = useRouteError()

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-20">
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        Something went wrong
      </h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
        {describeRouteError(error)}
      </p>
    </section>
  )
}
