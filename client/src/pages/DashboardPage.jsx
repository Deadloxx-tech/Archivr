import { useState, useEffect } from 'react';
import { dashboardService, taskService } from '../services/services';
import { HiOutlinePlus, HiOutlineClipboardCheck, HiOutlineClock, HiOutlineExclamation, HiOutlineCheck } from 'react-icons/hi';
import './DashboardPage.css';

export default function DashboardPage() {
  const [stats, setStats] = useState({ total: 0, todo: 0, in_progress: 0, completed: 0, overdue: 0, completionRate: 0 });
  const [todayTasks, setTodayTasks] = useState([]);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [statsRes, todayRes, upcomingRes, activityRes] = await Promise.allSettled([
          dashboardService.getStats(),
          taskService.getTodayTasks(),
          taskService.getUpcomingTasks(),
          dashboardService.getActivity(),
        ]);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.data.stats);
        if (todayRes.status === 'fulfilled') setTodayTasks(todayRes.value.data.data.tasks);
        if (upcomingRes.status === 'fulfilled') setUpcomingTasks(upcomingRes.value.data.data.tasks);
        if (activityRes.status === 'fulfilled') setActivity(activityRes.value.data.data.activity);
      } catch {
        // Dashboard loads best-effort
      }
    };
    loadDashboard();
  }, []);

  const currentDate = new Date();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();
  const today = currentDate.getDate();
  const daysInMonth = new Date(year, currentDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(year, currentDate.getMonth(), 1).getDay();

  return (
    <div className="dashboard-page fade-in">
      <div className="page-header">
        <h1>Dashboard</h1>
        <button className="btn btn-outline btn-sm"><HiOutlinePlus /> New Widget</button>
      </div>

      {/* Stats Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon blue"><HiOutlineClipboardCheck /></div>
          <div><p className="stat-value">{stats.total}</p><p className="stat-label">Total Tasks</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow"><HiOutlineClock /></div>
          <div><p className="stat-value">{stats.in_progress}</p><p className="stat-label">In Progress</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><HiOutlineCheck /></div>
          <div><p className="stat-value">{stats.completed}</p><p className="stat-label">Completed</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><HiOutlineExclamation /></div>
          <div><p className="stat-value">{stats.overdue}</p><p className="stat-label">Overdue</p></div>
        </div>
      </div>

      {/* Widget Grid */}
      <div className="dashboard-grid">
        {/* Task Today */}
        <div className="widget card task-today-widget">
          <h3>Task Today</h3>
          {todayTasks.length > 0 ? (
            todayTasks.slice(0, 3).map((task) => (
              <div key={task._id} className="today-task-item">
                <div className="today-task-header">
                  <h4>{task.title}</h4>
                  <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                </div>
                <p className="today-task-project">{task.projectId?.name || 'No project'}</p>
                {task.dueDate && (
                  <p className="today-task-deadline">Due: {new Date(task.dueDate).toLocaleDateString()}</p>
                )}
              </div>
            ))
          ) : (
            <div className="empty-widget">
              <p>No tasks due today 🎉</p>
              <p className="text-muted">Enjoy your day!</p>
            </div>
          )}
        </div>

        {/* Mini Calendar */}
        <div className="widget card calendar-widget">
          <h3>{monthName} {year}</h3>
          <div className="mini-calendar">
            <div className="cal-grid">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={i} className="cal-head">{d}</span>
              ))}
              {Array.from({ length: firstDay }).map((_, i) => (
                <span key={`empty-${i}`} className="cal-empty" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => (
                <span key={i + 1} className={`cal-date ${i + 1 === today ? 'cal-today' : ''}`}>
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="widget card upcoming-widget">
          <h3>Upcoming Tasks</h3>
          {upcomingTasks.length > 0 ? (
            upcomingTasks.slice(0, 5).map((task) => (
              <div key={task._id} className="upcoming-item">
                <div className="upcoming-dot" style={{ background: task.priority === 'urgent' ? 'var(--priority-urgent)' : task.priority === 'high' ? 'var(--priority-high)' : 'var(--primary)' }} />
                <div className="upcoming-info">
                  <span className="upcoming-title">{task.title}</span>
                  <span className="upcoming-due">
                    {task.dueDate ? `${Math.ceil((new Date(task.dueDate) - new Date()) / (1000 * 60 * 60 * 24))} days left` : 'No deadline'}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-widget"><p>No upcoming tasks</p></div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="widget card activity-widget">
          <h3>Recent Activity</h3>
          {activity.length > 0 ? (
            activity.slice(0, 6).map((item, i) => (
              <div key={i} className="activity-item">
                <div className="avatar avatar-sm">{item.user?.name?.[0] || 'U'}</div>
                <div className="activity-info">
                  <p><strong>{item.user?.name}</strong> {item.type === 'task_completed' ? 'completed' : 'updated'} <em>{item.title}</em></p>
                  <span className="activity-time">{new Date(item.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-widget"><p>No recent activity</p></div>
          )}
        </div>

        {/* Weekly Progress */}
        <div className="widget progress-widget">
          <h3>Weekly Progress</h3>
          <p className="progress-subtitle">{stats.in_progress} tasks in progress</p>
          <div className="progress-ring">
            <span className="progress-value">{stats.completionRate}%</span>
          </div>
        </div>

        {/* Statistics */}
        <div className="widget card stats-widget">
          <div className="stats-widget-header">
            <h3>Statistics</h3>
            <span className="text-muted">This week</span>
          </div>
          <div className="stats-bars">
            <div className="stats-bar-group">
              <div className="stats-bar" style={{ height: `${Math.min(stats.todo * 15, 100)}%` }} />
              <span>To Do</span>
            </div>
            <div className="stats-bar-group">
              <div className="stats-bar active" style={{ height: `${Math.min(stats.in_progress * 15, 100)}%` }} />
              <span>Active</span>
            </div>
            <div className="stats-bar-group">
              <div className="stats-bar done" style={{ height: `${Math.min(stats.completed * 15, 100)}%` }} />
              <span>Done</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
