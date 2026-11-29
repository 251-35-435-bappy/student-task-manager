let currentFilter = 'All';
let searchQuery = '';

function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadTasks() {
  const tasks = await window.taskAPI.getAllTasks();

  document.getElementById('statTotal').textContent = tasks.length;
  document.getElementById('statPending').textContent =
    tasks.filter(t => t.status === 'Pending').length;
  document.getElementById('statCompleted').textContent =
    tasks.filter(t => t.status === 'Completed').length;
  document.getElementById('statHigh').textContent =
    tasks.filter(t => t.priority === 'High' && t.status === 'Pending').length;

  const filtered = tasks.filter(task => {
    const matchesStatus = currentFilter === 'All' || task.status === currentFilter;
    const q = searchQuery;
    const matchesSearch =
      task.title.toLowerCase().includes(q) ||
      (task.course && task.course.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const tbody = document.getElementById('taskTableBody');
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty">No matching tasks found.</td></tr>`;
    return;
  }

  filtered.forEach(task => {
    const id = escapeHTML(task.id);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <div class="task-title">${escapeHTML(task.title)}</div>
        ${task.course ? `<span class="task-course">${escapeHTML(task.course)}</span>` : ''}
      </td>
      <td>${escapeHTML(task.dueDate)}</td>
      <td><span class="badge badge-${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span></td>
      <td><span class="status status-${escapeHTML(task.status)}">${escapeHTML(task.status)}</span></td>
      <td>
        <button class="btn btn-info btn-sm" data-action="details" data-id="${id}">Details</button>
        <button class="btn btn-warning btn-sm" data-action="edit" data-id="${id}">Edit</button>
        ${task.status === 'Pending'
          ? `<button class="btn btn-success btn-sm" data-action="complete" data-id="${id}">Done</button>`
          : ''}
        <button class="btn btn-danger btn-sm" data-action="delete" data-id="${id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Event delegation for action buttons (safer than inline onclick)
document.getElementById('taskTableBody').addEventListener('click', async (e) => {
  const button = e.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  if (action === 'details') window.taskAPI.openDetailsWindow(id);
  if (action === 'edit') window.taskAPI.openEditWindow(id);
  if (action === 'complete') await window.taskAPI.completeTask(id);
  if (action === 'delete') await window.taskAPI.deleteTask(id);
});

document.getElementById('btnAdd').addEventListener('click', () => {
  window.taskAPI.openAddWindow();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    loadTasks();
  });
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  loadTasks();
});

window.taskAPI.onRefreshDashboard(() => loadTasks());

loadTasks();