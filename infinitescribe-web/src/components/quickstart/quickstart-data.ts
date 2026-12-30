import {
  LANDING_COPY,
  LAUNCH_COMMAND,
  type CopyQuickstartBadge,
  type CopyQuickstartStep,
} from '../../lib/landing-copy.ts'

export type QuickstartStep = CopyQuickstartStep
export type QuickstartBadgeKind = CopyQuickstartBadge['kind']
export type QuickstartBadge = CopyQuickstartBadge

export { LAUNCH_COMMAND }

export const QUICKSTART_STEPS: readonly QuickstartStep[] =
  LANDING_COPY.en.quickstart.steps

export const QUICKSTART_BADGES: readonly QuickstartBadge[] =
  LANDING_COPY.en.quickstart.badges
