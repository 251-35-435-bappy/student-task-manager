const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_FILE = path.join(__dirname, 'tasks.json');
let mainWindow = null;
let addWindow = null;
let editWindow = null;
let detailsWindow = null;

// Helper: Read & Write JSON
function readTasks() {
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]));
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}
function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 950, height: 650,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  mainWindow.loadFile('renderer/index.html');

  // Custom Application Menu
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        { label: 'New Task', accelerator: 'CmdOrCtrl+N', click: () => openAddWindow() },
        { label: 'Refresh', accelerator: 'CmdOrCtrl+R', click: () => mainWindow.webContents.send('refresh-dashboard') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);
}

// Single Instance Child Windows
function openAddWindow() {
  if (addWindow) { addWindow.focus(); return; }
  addWindow = new BrowserWindow({
    width: 450, height: 550, parent: mainWindow,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), nodeIntegration: false, contextIsolation: true }
  });
  addWindow.loadFile('renderer/add.html');
  addWindow.on('closed', () => { addWindow = null; });
}

function openEditWindow(taskId) {
  if (editWindow) { editWindow.focus(); return; }
  editWindow = new BrowserWindow({
    width: 450, height: 550, parent: mainWindow,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), nodeIntegration: false, contextIsolation: true }
  });
  editWindow.loadFile('renderer/edit.html');
  editWindow.webContents.once('did-finish-load', () => {
    const task = readTasks().find(t => t.id === taskId);
    editWindow.webContents.send('load-task-data', task);
  });
  editWindow.on('closed', () => { editWindow = null; });
}

function openDetailsWindow(taskId) {
  if (detailsWindow) { detailsWindow.focus(); return; }
  detailsWindow = new BrowserWindow({
    width: 450, height: 450, parent: mainWindow,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), nodeIntegration: false, contextIsolation: true }
  });
  detailsWindow.loadFile('renderer/details.html');
  detailsWindow.webContents.once('did-finish-load', () => {
    const task = readTasks().find(t => t.id === taskId);
    detailsWindow.webContents.send('load-task-data', task);
  });
  detailsWindow.on('closed', () => { detailsWindow = null; });
}

// IPC Listeners & Handlers
ipcMain.on('window:add', openAddWindow);
ipcMain.on('window:edit', (_e, id) => openEditWindow(id));
ipcMain.on('window:details', (_e, id) => openDetailsWindow(id));

ipcMain.handle('tasks:getAll', () => readTasks());
ipcMain.handle('tasks:getById', (_e, id) => readTasks().find(t => t.id === id));

ipcMain.handle('tasks:add', (_e, newTask) => {
  const tasks = readTasks();
  newTask.id = 'TSK-' + Date.now().toString().slice(-5); // Auto-generated ID
  newTask.status = 'Pending';
  tasks.push(newTask);
  writeTasks(tasks);
  mainWindow.webContents.send('refresh-dashboard');
  if (addWindow) addWindow.close();
  return true;
});

ipcMain.handle('tasks:update', (_e, updatedTask) => {
  const tasks = readTasks().map(t => (t.id === updatedTask.id ? updatedTask : t));
  writeTasks(tasks);
  mainWindow.webContents.send('refresh-dashboard');
  if (editWindow) editWindow.close();
  return true;
});

ipcMain.handle('tasks:complete', (_e, id) => {
  const tasks = readTasks().map(t => (t.id === id ? { ...t, status: 'Completed' } : t));
  writeTasks(tasks);
  mainWindow.webContents.send('refresh-dashboard');
});

ipcMain.handle('tasks:delete', async (_e, id) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    buttons: ['Cancel', 'Delete'],
    defaultId: 1,
    title: 'Confirm Delete',
    message: 'Are you sure you want to delete this task?'
  });
  if (result.response === 1) {
    const tasks = readTasks().filter(t => t.id !== id);
    writeTasks(tasks);
    mainWindow.webContents.send('refresh-dashboard');
  }
});

app.whenReady().then(createMainWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });