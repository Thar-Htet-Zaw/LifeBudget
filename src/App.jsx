import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Calculator from './pages/Calculator.jsx'
import Results from './pages/Results.jsx'
import Placeholder from './pages/Placeholder.jsx'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/calculator/results" element={<Results />} />
        <Route path="/comparison" element={<Placeholder title="Comparison" note="Coming next: compare any number of accommodations." />} />
        <Route path="/simulation" element={<Placeholder title="Simulation" note="Coming soon." />} />
        <Route path="/plans" element={<Placeholder title="Saved Plans" note="Coming soon. Plans you save are already stored in this browser." />} />
        <Route path="/settings" element={<Placeholder title="Settings" note="Coming with accounts." />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
    </Layout>
  )
}
