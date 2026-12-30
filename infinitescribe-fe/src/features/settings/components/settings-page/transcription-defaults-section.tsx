import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  SelectInput,
  type SelectOption,
} from '@/components/common/select-input'
import { Label } from '@/components/ui/label'
import {
  getLanguageModelError,
  LanguageCombobox,
  readTranscriptionDefaults,
  TRANSCRIPTION_MODELS,
  useSystemCapabilities,
  writeTranscriptionDefaults,
  type DefaultTranscriptionModel,
  type TranscriptionDefaults,
  type TranscriptionModel,
} from '@/features/files'

export function TranscriptionDefaultsSection() {
  const { t } = useTranslation()
  const modelId = useId()
  const languageId = useId()
  const languageErrorId = useId()
  const [defaults, setDefaults] = useState<TranscriptionDefaults>(
    readTranscriptionDefaults,
  )
  const { data } = useSystemCapabilities()

  const installedModels = useMemo<TranscriptionModel[]>(() => {
    const availabilityByModel = new Map<TranscriptionModel, boolean>(
      (data?.models ?? []).map((item) => [item.name, item.available]),
    )
    return TRANSCRIPTION_MODELS.filter(
      (model) => availabilityByModel.get(model) === true,
    )
  }, [data])

  const modelOptions = useMemo<SelectOption<DefaultTranscriptionModel>[]>(
    () => [
      {
        value: 'auto',
        label: t('settings.defaults.autoModelOption'),
      },
      ...installedModels.map((model) => ({
        value: model,
        label: model,
      })),
    ],
    [installedModels, t],
  )

  const resolveEffectiveModel = (
    model: DefaultTranscriptionModel,
  ): DefaultTranscriptionModel =>
    model === 'auto' || installedModels.includes(model) ? model : 'auto'

  const selectedModelValue = resolveEffectiveModel(defaults.defaultModel)

  const compatibilityError = getLanguageModelError(
    defaults.defaultLanguage,
    selectedModelValue,
  )

  const updateDefaults = (patch: Partial<TranscriptionDefaults>) => {
    setDefaults((prev) => {
      const next: TranscriptionDefaults = { ...prev, ...patch }
      if (
        getLanguageModelError(
          next.defaultLanguage,
          resolveEffectiveModel(next.defaultModel),
        ) === null
      ) {
        writeTranscriptionDefaults(next)
      }
      return next
    })
  }

  return (
    <section
      data-tour="settings-defaults"
      aria-labelledby="settings-defaults-heading"
      className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-defaults-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          {t('settings.defaults.heading')}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('settings.defaults.description')}
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={modelId}>{t('settings.defaults.modelLabel')}</Label>
            <SelectInput
              id={modelId}
              ariaLabel={t('settings.defaults.modelLabel')}
              value={selectedModelValue}
              options={modelOptions}
              onValueChange={(value) => {
                updateDefaults({ defaultModel: value })
              }}
              triggerClassName="w-full"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={languageId}>
              {t('settings.defaults.languageLabel')}
            </Label>
            <LanguageCombobox
              id={languageId}
              ariaLabel={t('settings.defaults.languageLabel')}
              ariaInvalid={compatibilityError !== null}
              ariaDescribedBy={
                compatibilityError !== null ? languageErrorId : undefined
              }
              value={defaults.defaultLanguage}
              selectedModel={selectedModelValue}
              onValueChange={(value) => {
                updateDefaults({ defaultLanguage: value })
              }}
            />
            {compatibilityError !== null ? (
              <p
                id={languageErrorId}
                role="alert"
                className="text-xs text-destructive"
              >
                {compatibilityError}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
