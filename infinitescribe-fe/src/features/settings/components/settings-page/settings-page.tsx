import { useTranslation } from 'react-i18next'

import { AppearanceSection } from './appearance-section'
import { SystemRequirementsSection } from './system-requirements-section'
import { TranscriptionDefaultsSection } from './transcription-defaults-section'
import { TranscriptionModelsSection } from './transcription-models-section'

export function SettingsPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t('settings.title')}
        </h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {t('settings.description')}
        </p>
      </header>

      <div className="flex flex-col gap-8">
        <AppearanceSection />
        <TranscriptionDefaultsSection />
        <TranscriptionModelsSection />
        <SystemRequirementsSection />
      </div>
    </div>
  )
}
