import { HiOutlineSearch, HiOutlineBell } from 'react-icons/hi';
import { HiSparkles } from 'react-icons/hi2';
import { useAuth } from '../../hooks/useAuth';
import './Topbar.css';

export default function Topbar() {
  const { user } = useAuth();

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';

  return (
    <header className="topbar">
      <div className="topbar-search">
        <HiOutlineSearch className="search-icon" />
        <input type="text" placeholder="Search task" className="search-input" />
      </div>

      <div className="topbar-actions">
        <button className="ai-button">
          <HiSparkles />
          <span>AI Assistance</span>
        </button>

        <button className="topbar-icon-btn">
          <HiOutlineBell />
          <span className="notification-dot" />
        </button>

        <div className="topbar-user">
          <div className="avatar">{initials}</div>
          <span className="user-name">{user?.name || 'User'}</span>
        </div>
      </div>
    </header>
  );
}
