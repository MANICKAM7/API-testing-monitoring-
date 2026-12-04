import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const TopNavbar = ({ title }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <header className="top-navbar">
      <h1 className="top-navbar-title">{title}</h1>

      <div className="top-navbar-actions">
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={
            theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'
          }
          aria-label="Toggle theme"
        >
          <i className={theme === 'light' ? 'bi bi-moon-stars' : 'bi bi-sun'} />
        </button>

        <div className="user-pill">
          <span className="user-avatar">{userInitial}</span>
          <span className="d-none d-sm-inline">{user?.name || 'Developer'}</span>
        </div>

        <button
          type="button"
          className="btn-outline-saas"
          onClick={handleLogout}
        >
          <i className="bi bi-box-arrow-right" />
          <span className="d-none d-md-inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default TopNavbar;
