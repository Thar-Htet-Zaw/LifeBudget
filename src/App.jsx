import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ImportDialog from './components/ImportDialog.jsx'
import DeletionPending from './components/DeletionPending.jsx'
import { useAuth } from './auth/AuthProvider.jsx'
import Home from './pages/Home.jsx'
import Calculator from './pages/Calculator.jsx'
import Results from './pages/Results.jsx'
import Comparison from './pages/Comparison.jsx'
import ComparisonResults from './pages/ComparisonResults.jsx'
import Settings from './pages/Settings.jsx'
import SavedPlans from './pages/SavedPlans.jsx'
import Simulation from './pages/Simulation.jsx'
import PlanView from './pages/PlanView.jsx'
import Placeholder from './pages/Placeholder.jsx'
import Login from './pages/auth/Login.jsx'
import Signup from './pages/auth/Signup.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import ResetPassword from './pages/auth/ResetPassword.jsx'
import Privacy from './pages/legal/Privacy.jsx'
import Terms from './pages/legal/Terms.jsx'

function AppPages() {
  const { user, profile, dataVersion, loading, needsImport } = useAuth()
  if (user && profile?.deletion_requested_at) return <Layout><DeletionPending /></Layout>
  if (loading && !needsImport) return <Layout><div className="page"><p className="muted loading">Loading your data…</p></div></Layout>
  return (
    <Layout>
      {/* key: pages re-read browser storage after login, import or logout */}
      <Routes key={dataVersion}>
        <Route path="/" element={<Home />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/calculator/results" element={<Results />} />
        <Route path="/comparison" element={<Comparison />} />
        <Route path="/comparison/results" element={<ComparisonResults />} />
        <Route path="/simulation" element={<Simulation />} />
        <Route path="/plans" element={<SavedPlans />} />
        <Route path="/plans/view" element={<PlanView />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
      <ImportDialog />
    </Layout>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/*" element={<AppPages />} />
    </Routes>
  )
}
