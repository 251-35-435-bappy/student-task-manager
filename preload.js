const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskAPI', {
  // CRUD Operations
  getAllTasks: () => ipcRenderer.invoke('tasks:getAll'),
  getTaskById: (id) => ipcRenderer.invoke('tasks:getById', id),
  addTask: (task) => ipcRenderer.invoke('tasks:add', task),
  updateTask: (task) => ipcRenderer.invoke('tasks:update', task),
  completeTask: (id) => ipcRenderer.invoke('tasks:complete', id),
  deleteTask: (id) => ipcRenderer.invoke('tasks:delete', id),

  // Window Triggers
  openAddWindow: () => ipcRenderer.send('window:add'),
  openEditWindow: (id) => ipcRenderer.send('window:edit', id),
  openDetailsWindow: (id) => ipcRenderer.send('window:details', id),

  // Receive Task ID in Edit/Details Window & Refresh Event
  onLoadTask: (callback) => ipcRenderer.on('load-task-data', (_event, data) => callback(data)),
  onRefreshDashboard: (callback) => ipcRenderer.on('refresh-dashboard', () => callback())
});