/* Настройка переводов. Язык по умолчанию — русский. */
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ru from './ru'
import en from './en'
import type { Lang } from '../db/types'

i18n.use(initReactI18next).init({
  resources: { ru: { translation: ru }, en: { translation: en } },
  lng: 'ru',
  fallbackLng: 'ru',
  interpolation: { escapeValue: false }, // React сам экранирует
  returnNull: false,
})

export function setLanguage(lang: Lang) {
  if (i18n.language !== lang) i18n.changeLanguage(lang)
  document.documentElement.lang = lang
}

export default i18n
