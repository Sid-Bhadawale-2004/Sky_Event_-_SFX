import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Film,
  Upload,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import './AdminLayout.css'

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/videos', label: 'Video Library', icon: Film, end: true },
  { to: '/admin/videos/upload', label: 'Upload Video', icon: Upload, end: true },
]

export default function AdminLayout({ title, subtitle, actions, children }) {
  const { user, profile, role, signOut } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const closeSidebar = () => setSidebarOpen(false)

  return (
    <div className="admin-layout">
      <aside
        className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar--open' : ''}`}
        aria-label="Admin Navigation"
      >
        <div className="admin-sidebar__top">
          <div className="admin-sidebar__brand-row">
            <Link to="/admin" className="admin-sidebar__brand" onClick={closeSidebar}>
              SKY EVENTS
            </Link>
            <button
              type="button"
              className="admin-sidebar__close"
              onClick={closeSidebar}
              aria-label="Close admin menu"
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <p className="admin-sidebar__tag">Production Studio</p>
        </div>

        <nav className="admin-sidebar__nav">
          <ul>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `admin-sidebar__link ${isActive ? 'admin-sidebar__link--active' : ''}`
                    }
                  >
                    <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__user">
            <div className="admin-sidebar__user-meta">
              <span className="admin-sidebar__user-name">
                {profile?.full_name || user?.email}
              </span>
              <span className="admin-role-badge">{role}</span>
            </div>
            {profile?.full_name && (
              <span className="admin-sidebar__user-email">{user?.email}</span>
            )}
          </div>

          <div className="admin-sidebar__footer-actions">
            <Link to="/" className="admin-sidebar__utility" onClick={closeSidebar}>
              <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Public Website</span>
            </Link>
            <button
              type="button"
              className="admin-sidebar__utility admin-sidebar__utility--danger"
              onClick={() => signOut()}
            >
              <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-topbar__menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu size={20} strokeWidth={1.75} />
            </button>
            <div>
              <h1 className="admin-topbar__title">{title}</h1>
              {subtitle && <p className="admin-topbar__subtitle">{subtitle}</p>}
            </div>
          </div>

          {actions && <div className="admin-topbar__actions">{actions}</div>}
        </header>

        <div className="admin-content">{children}</div>
      </div>
    </div>
  )
}
