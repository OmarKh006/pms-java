import { Route, Routes } from 'react-router'
import { PublicOnly, RequireAdmin, RequireAuth } from './auth/guards'
import AppLayout from './layout/AppLayout'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import HomePage from './pages/HomePage'
import MyTasksPage from './pages/MyTasksPage'
import TeamsPage from './pages/TeamsPage'
import BoardPage from './pages/BoardPage'
import MembersPage from './pages/MembersPage'
import SettingsPage from './pages/SettingsPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/signup" element={<PublicOnly><SignupPage /></PublicOnly>} />

      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<HomePage />} />
        <Route path="tasks" element={<MyTasksPage />} />
        <Route path="teams" element={<RequireAdmin><TeamsPage /></RequireAdmin>} />
        <Route path="teams/:teamId" element={<BoardPage />} />
        <Route path="teams/:teamId/members" element={<MembersPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
