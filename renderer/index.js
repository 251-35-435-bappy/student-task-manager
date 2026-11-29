let currentFilter = 'All';

async function loadTasks() {
  const tasks = await window.taskAPI.getAllTasks();
  const tbody = document.getElementById('taskTableBody');
  tbody.innerHTML = '';

  const filtered = tasks.filter(task => {
    if (currentFilter === 'All') return true;
    return task.status === currentFilter;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No tasks found.</td></tr>`;
    return;
  }

  filtered.forEach(task => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${task.title}</strong><br><small style="color:#777;">${task.course || ''}</small></td>
      <td>${task.dueDate}</td>
      <td><span class="badge badge-${task.priority}">${task.priority}</span></td>
      <td><span class="status-${task.status}">${task.status}</span></td>
      <td>
        <button class="btn btn-info btn-sm" onclick="window.taskAPI.openDetailsWindow('${task.id}')">Details</button>
        <button class="btn btn-warning btn-sm" onclick="window.taskAPI.openEditWindow('${task.id}')">Edit</button>
        ${task.status === 'Pending' ? `<button class="btn btn-success btn-sm" onclick="completeTask('${task.id}')">Complete</button>` : ''}
        <button class="btn btn-danger btn-sm" onclick="deleteTask('${task.id}')">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function completeTask(id) {
  await window.taskAPI.completeTask(id);
}

async function deleteTask(id) {
  await window.taskAPI.deleteTask(id);
}

document.getElementById('btnAdd').addEventListener('click', () => {
  window.taskAPI.openAddWindow();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    currentFilter = e.target.getAttribute('data-filter');
    loadTasks();
  });
});

window.taskAPI.onRefreshDashboard(() => loadTasks());
loadTasks();