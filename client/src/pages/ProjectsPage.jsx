import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { projectService } from '../services/services';
import { HiOutlinePlus, HiOutlineX } from 'react-icons/hi';
import toast from 'react-hot-toast';
import './ProjectsPage.css';

export default function ProjectsPage() {
  const { currentWorkspace } = useAuth();
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', description: '', color: '#2D5A3D' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const res = await projectService.getAll({ workspaceId: currentWorkspace?._id });
        setProjects(res.data.data.projects);
      } catch { /* ignore */ }
    };
    loadProjects();
  }, [currentWorkspace, reloadKey]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await projectService.create({ ...newProject, workspaceId: currentWorkspace?._id });
      setShowForm(false);
      setNewProject({ name: '', description: '', color: '#2D5A3D' });
      setReloadKey((k) => k + 1);
      toast.success('Project created!');
    } catch (err) { toast.error(err.response?.data?.error?.message || 'Failed'); }
  };

  return (
    <div className="projects-page fade-in">
      <div className="page-header"><h1>Projects</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}><HiOutlinePlus /> New Project</button>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2>Create Project</h2><button className="btn btn-ghost btn-icon" onClick={() => setShowForm(false)}><HiOutlineX /></button></div>
            <form onSubmit={handleCreate} className="task-form">
              <div className="form-group"><label>Project Name</label><input placeholder="My Project" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} required /></div>
              <div className="form-group"><label>Description</label><textarea placeholder="What's this project about?" value={newProject.description} onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} rows={3} /></div>
              <div className="form-group"><label>Color</label><input type="color" value={newProject.color} onChange={(e) => setNewProject({ ...newProject, color: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Project</button>
            </form>
          </div>
        </div>
      )}

      <div className="projects-grid">
        {projects.map((p) => (
          <div key={p._id} className="project-card card">
            <div className="project-color-bar" style={{ background: p.color }} />
            <h3>{p.icon} {p.name}</h3>
            <p className="project-desc">{p.description || 'No description'}</p>
            <div className="project-stats">
              <div><strong>{p.stats?.total || 0}</strong><span>Tasks</span></div>
              <div><strong>{p.stats?.completed || 0}</strong><span>Done</span></div>
              <div><strong>{p.stats?.progress || 0}%</strong><span>Progress</span></div>
            </div>
            <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${p.stats?.progress || 0}%` }} /></div>
            <div className="project-members">
              <div className="avatar-stack">
                {p.members?.slice(0, 4).map((m, i) => (
                  <div key={i} className="avatar avatar-sm">{m.userId?.name?.[0] || 'U'}</div>
                ))}
              </div>
              <span className="member-count">{p.members?.length || 0} members</span>
            </div>
          </div>
        ))}
        {projects.length === 0 && <div className="empty-state"><p>No projects yet. Create your first project to get started!</p></div>}
      </div>
    </div>
  );
}
