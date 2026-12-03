const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskAPI', {
  getAllTasks: () => ipcRenderer.invoke('tasks:getAll'),
  getTaskById: (id) => ipcRenderer.invoke('tasks:getById', id),
  addTask: (task) => ipcRenderer.invoke('tasks:add', task),
  updateTask: (task) => ipcRenderer.invoke('tasks:update', task),
  completeTask: (id) => ipcRenderer.invoke('tasks:complete', id),
  deleteTask: (id) => ipcRenderer.invoke('tasks:delete', id),

  openAddWindow: () => ipcRenderer.send('window:openAdd'),
  openEditWindow: (id) => ipcRenderer.send('window:openEdit', id),
  openDetailsWindow: (id) => ipcRenderer.send('window:openDetails', id),
  getSelectedTaskId: () => ipcRenderer.invoke('window:getSelectedId'),

  onRefreshDashboard: (callback) => {
    ipcRenderer.on('refresh-dashboard', () => callback());
  }
});