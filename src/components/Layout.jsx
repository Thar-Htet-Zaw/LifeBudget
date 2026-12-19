import Sidebar from './Sidebar.jsx'
import TopBar from './TopBar.jsx'
import SiteFooter from './SiteFooter.jsx'

// The frame shared by every page: top bar + sidebar + page content.
export default function Layout({ children }) {
  return (
    <div className="app">
      <TopBar />
      <div className="app-body">
        <Sidebar />
        <main className="main">{children}<SiteFooter /></main>
      </div>
    </div>
  )
}
