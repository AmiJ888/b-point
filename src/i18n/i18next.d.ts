// Подсказки TypeScript по ключам переводов: t('today.untilFreeze') проверяется при сборке.
import 'i18next'
import type { Translation } from './ru'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Translation }
  }
}
