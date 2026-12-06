# B point

Личное PWA-приложение: трекер 3-месячного челленджа «Версия 2.0».
Данные хранятся только на телефоне (IndexedDB).

Адрес: https://amij888.github.io/b-point/

Инструкция для пользователя (установка, обновления, бэкап): [docs/ИНСТРУКЦИЯ.md](docs/ИНСТРУКЦИЯ.md)

## Команды
- `npm install` — установить зависимости
- `npm run dev` — запустить локально
- `npm run build` — собрать в папку `dist`
- `node scripts/make-icons.mjs` — пересоздать иконки из `logo.png`

## Структура
- `src/db` — схема базы (Dexie), типы, стартовые данные, бэкап (`backup.ts`)
- `src/i18n` — тексты на русском (`ru.ts`) и английском (`en.ts`)
- `src/theme` — цвета и стили
- `src/components` — общие компоненты (таб-бар, шторка, иконки)
- `src/features/*` — экраны по разделам (journal — дневник, finance — финансы)
- `src/lib` — даты, расчёты челленджа, состояние

Деплой: GitHub Actions (`.github/workflows/deploy.yml`) публикует на GitHub Pages при каждом push в `main`.
