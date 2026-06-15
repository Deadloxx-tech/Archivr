import { NavLink } from 'react-router-dom';
import { HiOutlineViewGrid, HiOutlineClipboardCheck, HiOutlineCalendar, HiOutlineChatAlt2, HiOutlineCog } from 'react-icons/hi';
import './Sidebar.css';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: HiOutlineViewGrid },
  { path: '/tasks', label: 'Task', icon: HiOutlineClipboardCheck },
  { path: '/calendar', label: 'Calendar', icon: HiOutlineCalendar },
  { path: '/messages', label: 'Message', icon: HiOutlineChatAlt2 },
  { path: '/settings', label: 'Settings', icon: HiOutlineCog },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">A</div>
        <span className="logo-text">Archivr.</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
          >
            <item.icon className="nav-icon" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
