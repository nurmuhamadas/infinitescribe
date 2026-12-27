import { SettingsPage } from '@/features/settings'
import { useSettingsTour } from '@/lib/tour'

export function SettingsView() {
  useSettingsTour()

  return <SettingsPage />
}
