import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { authService } from '../services/services';
import toast from 'react-hot-toast';
import './SettingsPage.css';

const TABS = ['Profile', 'Account', 'Appearance'];

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('Profile');
  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, jobTitle, bio });
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await authService.changePassword({ currentPassword, newPassword });
      toast.success('Password changed!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) { toast.error(err.response?.data?.error?.message || 'Failed'); }
  };

  return (
    <div className="settings-page fade-in">
      <h1>Settings</h1>
      <div className="settings-layout">
        <nav className="settings-nav">
          {TABS.map((tab) => (
            <button key={tab} className={`settings-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab}
            </button>
          ))}
          <button className="settings-tab danger" onClick={logout}>Sign Out</button>
        </nav>

        <div className="settings-content card">
          {activeTab === 'Profile' && (
            <form onSubmit={handleSaveProfile}>
              <h2>Profile Information</h2>
              <div className="profile-avatar-section">
                <div className="avatar avatar-xl">{user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</div>
              </div>
              <div className="form-group"><label>Full Name</label><input value={name} onChange={(e) => setName(e.target.value)} required /></div>
              <div className="form-group"><label>Email</label><input value={user?.email || ''} disabled /><span className="input-hint">Email cannot be changed</span></div>
              <div className="form-group"><label>Job Title</label><input placeholder="e.g. UI/UX Designer" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} /></div>
              <div className="form-group"><label>Bio</label><textarea placeholder="Tell us about yourself..." value={bio} onChange={(e) => setBio(e.target.value)} rows={3} /></div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          )}

          {activeTab === 'Account' && (
            <form onSubmit={handleChangePassword}>
              <h2>Change Password</h2>
              <div className="form-group"><label>Current Password</label><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required /></div>
              <div className="form-group"><label>New Password</label><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} /></div>
              <div className="form-actions"><button type="submit" className="btn btn-primary">Change Password</button></div>
            </form>
          )}

          {activeTab === 'Appearance' && (
            <div>
              <h2>Appearance</h2>
              <div className="appearance-option">
                <div><h3>Theme</h3><p>Choose between light and dark mode</p></div>
                <button className="btn btn-outline" onClick={toggleTheme}>
                  {theme === 'light' ? '🌙 Switch to Dark' : '☀️ Switch to Light'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
