const API_BASE = 'http://127.0.0.1:8000/api/tasks/';

// 1. Get All Tasks (tasks:getAll)
ipcMain.handle('tasks:getAll', async () => {
  const res = await fetch(API_BASE);
  return await res.json();
});

// 2. Add Task (tasks:add)
ipcMain.handle('tasks:add', async (_e, newTask) => {
  await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newTask)
  });
  if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
  if (addWindow) addWindow.close();
  return true;
});

// 3. Complete Task (tasks:complete)
ipcMain.handle('tasks:complete', async (_e, id) => {
  await fetch(`${API_BASE}${id}/complete/`, { method: 'PATCH' });
  if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
});