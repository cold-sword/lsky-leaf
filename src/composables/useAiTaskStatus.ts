import { useI18n } from 'vue-i18n'

export function useAiTaskStatus() {
  const { t } = useI18n()

  function statusType(status: string): 'default' | 'info' | 'success' | 'error' {
    switch (status) {
      case 'pending': return 'default'
      case 'processing': return 'info'
      case 'completed': return 'success'
      case 'failed': return 'error'
      default: return 'default'
    }
  }

  function statusLabel(status: string): string {
    switch (status) {
      case 'pending': return t('Pending')
      case 'processing': return t('Processing')
      case 'completed': return t('Completed')
      case 'failed': return t('Failed')
      default: return status
    }
  }

  return { statusType, statusLabel }
}
