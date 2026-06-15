import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { taskService, projectService } from '../services/services';
import { HiOutlinePlus, HiOutlineViewGrid, HiOutlineViewList, HiOutlineX } from 'react-icons/hi';
import toast from 'react-hot-toast';
import './TasksPage.css';

const STATUSES = ['todo', 'in_progress', 'in_review', 'completed'];
const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', in_review: 'In Review', completed: 'Done' };
const STATUS_COLORS = { todo: 'var(--status-todo)', in_progress: 'var(--status-progress)', in_review: 'var(--status-review)', completed: 'var(--status-done)' };

export default function TasksPage() {
  const { currentWorkspace } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [view, setView] = useState('board');
  const [showForm, setShowForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', status: 'todo', projectId: '', dueDate: '' });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes] = await Promise.allSettled([
          projectService.getAll({ workspaceId: currentWorkspace?._id }),
        ]);
        if (projectsRes.status === 'fulfilled') {
          const proj = projectsRes.value.data.data.projects;
          setProjects(proj);
          if (proj.length > 0) {
            setSelectedProject(proj[0]._id);
            const tasksRes = await taskService.getAll({ projectId: proj[0]._id });
            setTasks(tasksRes.data.data.tasks);
          }
        }
      } catch { /* best effort */ }
    };
    loadData();
  }, [currentWorkspace]);

  const handleProjectChange = async (projectId) => {
    setSelectedProject(projectId);
    try {
      const res = await taskService.getAll({ projectId });
      setTasks(res.data.data.tasks);
    } catch { /* ignore */ }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!selectedProject) {
      toast.error('Please create a project first! Go to Projects page.');
      return;
    }
    try {
      const res = await taskService.create({ ...newTask, projectId: selectedProject });
      setTasks((prev) => [...prev, res.data.data.task]);
      setShowForm(false);
      setNewTask({ title: '', description: '', priority: 'medium', status: 'todo', projectId: '', dueDate: '' });
      toast.success('Task created!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create task');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await taskService.updateStatus(taskId, { status: newStatus, position: 0 });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
      toast.success('Status updated!');
    } catch { toast.error('Failed to update'); }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await taskService.delete(taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success('Task deleted');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="tasks-page fade-in">
      <div className="page-header">
        <h1>Tasks</h1>
        <div className="header-actions">
          {projects.length > 0 && (
            <select value={selectedProject} onChange={(e) => handleProjectChange(e.target.value)} className="project-select">
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          )}
          <div className="view-toggle">
            <button className={`btn btn-ghost btn-sm ${view === 'board' ? 'active' : ''}`} onClick={() => setView('board')}><HiOutlineViewGrid /> Board</button>
            <button className={`btn btn-ghost btn-sm ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}><HiOutlineViewList /> List</button>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}><HiOutlinePlus /> Add Task</button>
        </div>
      </div>

      {/* Create Task Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Task</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowForm(false)}><HiOutlineX /></button>
            </div>
            <form onSubmit={handleCreateTask} className="task-form">
              <div className="form-group"><label>Title</label><input placeholder="Task title" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} required /></div>
              <div className="form-group"><label>Description</label><textarea placeholder="Describe the task" value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} rows={3} /></div>
              <div className="form-row">
                <div className="form-group"><label>Priority</label>
                  <select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="form-group"><label>Due Date</label><input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Task</button>
            </form>
          </div>
        </div>
      )}

      {/* Board View */}
      {projects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <h3 style={{ marginBottom: '8px' }}>No projects yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Create a project first to start adding tasks.</p>
          <a href="/projects" className="btn btn-primary">Go to Projects</a>
        </div>
      ) : view === 'board' ? (
        <div className="kanban-board">
          {STATUSES.map((status) => {
            const columnTasks = tasks.filter((t) => t.status === status);
            return (
              <div key={status} className="kanban-column">
                <div className="column-header">
                  <span className="column-dot" style={{ background: STATUS_COLORS[status] }} />
                  <h3>{STATUS_LABELS[status]}</h3>
                  <span className="column-count">{columnTasks.length}</span>
                </div>
                <div className="column-tasks">
                  {columnTasks.map((task) => (
                    <div key={task._id} className="task-card card">
                      <div className="task-card-header">
                        <h4>{task.title}</h4>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDeleteTask(task._id)}><HiOutlineX /></button>
                      </div>
                      {task.description && <p className="task-desc">{task.description.slice(0, 80)}</p>}
                      <div className="task-card-footer">
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        {task.dueDate && <span className="task-due">{new Date(task.dueDate).toLocaleDateString()}</span>}
                      </div>
                      {task.status !== 'completed' && (
                        <div className="task-status-actions">
                          {STATUSES.filter((s) => s !== task.status).map((s) => (
                            <button key={s} className="btn btn-ghost btn-sm" onClick={() => handleStatusChange(task._id, s)}>
                              → {STATUS_LABELS[s]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="task-list card">
          <table className="task-table">
            <thead>
              <tr><th>Title</th><th>Status</th><th>Priority</th><th>Due Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task._id}>
                  <td><strong>{task.title}</strong></td>
                  <td><span className="status-dot" style={{ background: STATUS_COLORS[task.status] }} />{STATUS_LABELS[task.status]}</td>
                  <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                  <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}</td>
                  <td><button className="btn btn-ghost btn-sm" onClick={() => handleDeleteTask(task._id)}>Delete</button></td>
                </tr>
              ))}
              {tasks.length === 0 && <tr><td colSpan={5} className="empty-table">No tasks yet. Click "Add Task" to get started.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
