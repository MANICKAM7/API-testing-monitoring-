import { NavLink } from 'react-router-dom';

const Sidebar = () => {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <i className="bi bi-activity" />
        </div>
        <span className="sidebar-brand-text">APIWatch</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-grid-1x2" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/apis"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-hdd-network" />
          <span>API Monitors</span>
        </NavLink>

        <NavLink
          to="/testing"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-send" />
          <span>API Testing</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-cron-note">
          <i className="bi bi-clock-history text-primary" />
          <span>Auto-checks run every 5 minutes</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
