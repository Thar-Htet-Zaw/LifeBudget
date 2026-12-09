import { Link } from 'react-router-dom'

export default function Placeholder({ title, note }) {
  return (
    <div className="page">
      <h1 className="page-title">{title}</h1>
      <div className="card empty-card">
        <p className="empty-title">This page is not built yet</p>
        <p className="muted">{note || 'Check the address and try again.'}</p>
        <Link className="btn btn-primary" to="/">Back to Home</Link>
      </div>
    </div>
  )
}
