const { app, BrowserWindow, ipcMain, Menu, dialog, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

const API_BASE = 'http://127.0.0.1:8000/api/tasks/';
const DATA_FILE = path.join(__dirname, 'tasks.json');

let mainWindow = null;
let addWindow = null;
let editWindow = null;
let detailsWindow = null;
let selectedTaskId = null;

// ================= Offline Backup Helpers =================

function readTasks() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data || '[]');
  } catch (err) {
    return [];
  }
}

function writeTasks(tasks) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write backup:', err);
  }
}

// ================= Window Management =================

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1150,
    height: 760,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

function createChildWindow(htmlFile, width = 520, height = 620) {
  const win = new BrowserWindow({
    width,
    height,
    parent: mainWindow,
    modal: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', htmlFile));
  return win;
}

app.whenReady().then(() => {
  createMainWindow();

  const menuTemplate = [
    {
      label: 'File',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'BLC Sync',
      submenu: [
        {
          label: 'Sync BLC Now',
          click: async () => {
            try {
              await fetch(API_BASE + 'sync_blc/', { method: 'POST' });
              if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
            } catch (err) {
              console.error('BLC Sync failed:', err);
            }
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ================= Child Window Triggers =================

ipcMain.on('window:openAdd', () => {
  if (addWindow) { addWindow.focus(); return; }
  addWindow = createChildWindow('add.html', 520, 620);
  addWindow.on('closed', () => { addWindow = null; });
});

ipcMain.on('window:openEdit', (_e, id) => {
  selectedTaskId = id;
  if (editWindow) { editWindow.focus(); return; }
  editWindow = createChildWindow('edit.html', 520, 640);
  editWindow.on('closed', () => { editWindow = null; });
});

ipcMain.on('window:openDetails', (_e, id) => {
  selectedTaskId = id;
  if (detailsWindow) { detailsWindow.focus(); return; }
  detailsWindow = createChildWindow('details.html', 520, 560);
  detailsWindow.on('closed', () => { detailsWindow = null; });
});

ipcMain.handle('window:getSelectedId', () => selectedTaskId);

// ================= IPC Handlers (Django API + Offline Fallback) =================

// 1. সব টাস্ক আনা
ipcMain.handle('tasks:getAll', async () => {
  try {
    const res = await fetch(API_BASE);
    const tasks = await res.json();
    writeTasks(tasks);
    triggerDesktopAlerts(tasks);
    return tasks;
  } catch (err) {
    return readTasks();
  }
});

// 2. নির্দিষ্ট একটি টাস্ক আনা (Edit এবং Details পেজের জন্য)
ipcMain.handle('tasks:getById', async (_e, id) => {
  const targetId = id || selectedTaskId;
  try {
    const res = await fetch(`${API_BASE}${targetId}/`);
    if (res.ok) return await res.json();
  } catch (err) {
    // অফলাইন ফলব্যাক
  }
  const tasks = readTasks();
  return tasks.find(t => String(t.id) === String(targetId)) || null;
});

// 3. নতুন টাস্ক যোগ করা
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

// 4. টাস্ক আপডেট করা
ipcMain.handle('tasks:update', async (_e, updatedTask) => {
  const id = updatedTask.id || selectedTaskId;
  await fetch(`${API_BASE}${id}/`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedTask)
  });
  if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
  if (editWindow) editWindow.close();
  return true;
});

// 5. টাস্ক কমপ্লিট মার্ক করা
ipcMain.handle('tasks:complete', async (_e, id) => {
  await fetch(`${API_BASE}${id}/complete/`, { method: 'PATCH' });
  if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
});

// 6. টাস্ক ডিলিট করা
ipcMain.handle('tasks:delete', async (_e, id) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    buttons: ['Cancel', 'Delete'],
    defaultId: 1,
    title: 'Confirm Delete',
    message: 'Are you sure you want to delete this task?'
  });
  if (result.response === 1) {
    await fetch(`${API_BASE}${id}/`, { method: 'DELETE' });
    if (mainWindow) mainWindow.webContents.send('refresh-dashboard');
  }
});

// ডেস্কটপ পপ-আপ নোটিফিকেশন
function triggerDesktopAlerts(tasks) {
  const today = new Date().toISOString().split('T')[0];
  tasks.forEach(t => {
    if (t.status === 'Pending' && t.dueDate <= today) {
      new Notification({
        title: `📌 ${t.course}: ${t.title}`,
        body: `Deadline: ${t.dueDate} (${t.priority} Priority)`
      }).show();
    }
  });
}