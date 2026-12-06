/* Корень приложения: маршруты и таб-бар.
   HashRouter (#/today) — чтобы всё работало на GitHub Pages и офлайн без настройки сервера. */
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './lib/store'
import { TabBar } from './components/TabBar'
import { TodayScreen } from './features/today/TodayScreen'
import { TrackScreen } from './features/track/TrackScreen'
import { CalendarScreen } from './features/calendar/CalendarScreen'
import { GoalsScreen } from './features/goals/GoalsScreen'
import { MoreScreen, PlaceholderScreen } from './features/more/MoreScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<TodayScreen />} />
          <Route path="/track" element={<Navigate to="/track/sport" replace />} />
          <Route path="/track/:tab" element={<TrackScreen />} />
          <Route path="/calendar" element={<CalendarScreen />} />
          <Route path="/goals" element={<GoalsScreen />} />
          <Route path="/more" element={<MoreScreen />} />
          <Route path="/more/settings" element={<SettingsScreen />} />
          <Route path="/more/reflection" element={<PlaceholderScreen titleKey="more.reflection" />} />
          <Route path="/more/stats" element={<PlaceholderScreen titleKey="more.stats" />} />
          <Route path="/more/achievements" element={<PlaceholderScreen titleKey="more.achievements" />} />
          <Route path="/finale" element={<PlaceholderScreen titleKey="more.finale" />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
        <TabBar />
      </HashRouter>
    </AppProvider>
  )
}
