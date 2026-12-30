import { useTranslation } from 'react-i18next'

import { NotFound } from '@/components/layout'

export function NotFoundView() {
  const { t } = useTranslation()

  return (
    <NotFound
      title={t('notFound.title')}
      description={t('notFound.description')}
    />
  )
}
