/* Корень приложения: маршруты и таб-бар.
   HashRouter (#/today) — чтобы всё работало на GitHub Pages и офлайн без настройки сервера. */
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useSettings } from './lib/store'
import { Onboarding } from './features/onboarding/Onboarding'
import { TabBar } from './components/TabBar'
import { TodayScreen } from './features/today/TodayScreen'
import { TrackScreen } from './features/track/TrackScreen'
import { CalendarScreen } from './features/calendar/CalendarScreen'
import { GoalsScreen } from './features/goals/GoalsScreen'
import { MoreScreen, PlaceholderScreen } from './features/more/MoreScreen'
import { JournalScreen } from './features/journal/JournalScreen'
import { NoteEditor } from './features/journal/NoteEditor'
import { WeighInPrompt } from './features/sport/WeighInPrompt'
import { FocusScreen } from './features/exams/FocusScreen'
import { FocusPill } from './features/exams/FocusPill'
import { DayScreen } from './features/calendar/DayScreen'
import { ProjectDetail } from './features/projects/ProjectDetail'
import { SphereDetail } from './features/goals/SphereDetail'
import { SettingsScreen } from './features/settings/SettingsScreen'

export default function App() {
  return (
    <AppProvider>
      <Main />
    </AppProvider>
  )
}

/** Пока онбординг не пройден — показываем его вместо приложения. */
function Main() {
  const s = useSettings()
  if (!s.onboarded) return <Onboarding />
  return (
      <HashRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<TodayScreen />} />
          <Route path="/track" element={<Navigate to="/track/sport" replace />} />
          <Route path="/track/:tab" element={<TrackScreen />} />
          <Route path="/calendar" element={<CalendarScreen />} />
          <Route path="/goals" element={<GoalsScreen />} />
          <Route path="/goals/:tab" element={<GoalsScreen />} />
          <Route path="/more" element={<MoreScreen />} />
          <Route path="/day/:date" element={<DayScreen />} />
          <Route path="/project/:id" element={<ProjectDetail />} />
          <Route path="/sphere/:id" element={<SphereDetail />} />
          <Route path="/focus" element={<FocusScreen />} />
          <Route path="/journal" element={<JournalScreen />} />
          <Route path="/journal/:id" element={<NoteEditor />} />
          <Route path="/more/settings" element={<SettingsScreen />} />
          <Route path="/more/reflection" element={<PlaceholderScreen titleKey="more.reflection" />} />
          <Route path="/more/stats" element={<PlaceholderScreen titleKey="more.stats" />} />
          <Route path="/more/achievements" element={<PlaceholderScreen titleKey="more.achievements" />} />
          <Route path="/finale" element={<PlaceholderScreen titleKey="more.finale" />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
        <TabBar />
        <WeighInPrompt />
        <FocusPill />
      </HashRouter>
  )
}
