import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.patch('/auth/me/password', data),
  updatePreferences: (data) => api.patch('/auth/me/preferences', data),
};

export const projectService = {
  getAll: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.patch(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  addMember: (id, data) => api.post(`/projects/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/projects/${id}/members/${userId}`),
};

export const taskService = {
  getAll: (params) => api.get('/tasks', { params }),
  getById: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.patch(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  updateStatus: (id, data) => api.patch(`/tasks/${id}/status`, data),
  getMyTasks: () => api.get('/tasks/my'),
  getTodayTasks: () => api.get('/tasks/today'),
  getUpcomingTasks: () => api.get('/tasks/upcoming'),
  getComments: (taskId) => api.get(`/tasks/${taskId}/comments`),
  addComment: (taskId, data) => api.post(`/tasks/${taskId}/comments`, data),
  deleteComment: (taskId, commentId) => api.delete(`/tasks/${taskId}/comments/${commentId}`),
};

export const calendarService = {
  getEvents: (params) => api.get('/calendar/events', { params }),
  createEvent: (data) => api.post('/calendar/events', data),
  updateEvent: (id, data) => api.patch(`/calendar/events/${id}`, data),
  deleteEvent: (id) => api.delete(`/calendar/events/${id}`),
  syncDeadlines: (params) => api.get('/calendar/sync', { params }),
};

export const channelService = {
  getAll: (params) => api.get('/channels', { params }),
  create: (data) => api.post('/channels', data),
  getMessages: (id, params) => api.get(`/channels/${id}/messages`, { params }),
  sendMessage: (id, data) => api.post(`/channels/${id}/messages`, data),
  deleteMessage: (id, msgId) => api.delete(`/channels/${id}/messages/${msgId}`),
};

export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  dismiss: (id) => api.delete(`/notifications/${id}`),
};

export const dashboardService = {
  getLayout: (params) => api.get('/dashboard/layout', { params }),
  saveLayout: (data) => api.put('/dashboard/layout', data),
  getStats: () => api.get('/dashboard/stats'),
  getActivity: () => api.get('/dashboard/activity'),
  getWeeklyProgress: () => api.get('/dashboard/weekly-progress'),
};
