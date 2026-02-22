import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

import Auth from '@/pages/Auth'
import Dashboard from '@/pages/Dashboard'
import PipelineDetail from '@/pages/PipelineDetail'
import Admin from '@/pages/Admin'
import NotFound from '@/pages/NotFound'
import { RequireAuth, RequireRole } from '@/components/ProtectedRoute'
import { useAuthStore } from '@/store/useAuthStore'

export default function App() {
  const token = useAuthStore((s) => s.token)
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to={token ? '/app' : '/auth'} replace />} />
        <Route path="/auth" element={<Auth />} />
        <Route
          path="/app"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pipelines/:pipelineId"
          element={
            <RequireAuth>
              <PipelineDetail />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <RequireRole role="admin">
                <Admin />
              </RequireRole>
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  )
}
