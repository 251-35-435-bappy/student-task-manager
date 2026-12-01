const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

const state = {
  tasks: [],
  filter: 'All',
  query: '',
  sort: 'due'
};

const el = {
  tbody: document.getElementById('taskTableBody'),
  empty: document.getElementById('emptyState'),
  emptyText: document.getElementById('emptyText'),
  footer: document.getElementById('footerInfo'),
  search: document.getElementById('searchInput'),
  clear: document.getElementById('clearSearch'),
  sort: document.getElementById('sortSelect'),
  filterGroup: document.getElementById('filterGroup'),
  today: document.getElementById('todayLabel')
};

/* ---------- Helpers ---------- */

function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Local date as YYYY-MM-DD (avoids UTC off-by-one issues)
function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

const sorters = {
  due: (a, b) =>
    (a.status === b.status ? 0 : a.status === 'Completed' ? 1 : -1) ||
    a.dueDate.localeCompare(b.dueDate),
  priority: (a, b) =>
    (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9) ||
    a.dueDate.localeCompare(b.dueDate),
  title: (a, b) => a.title.localeCompare(b.title)
};

/* ---------- Rendering ---------- */

function renderStats(today) {
  let pending = 0, completed = 0, overdue = 0, high = 0;

  for (const t of state.tasks) {
    if (t.status === 'Completed') {
      completed++;
    } else {
      pending++;
      if (t.dueDate < today) overdue++;
      if (t.priority === 'High') high++;
    }
  }

  el.footer.dataset.total = state.tasks.length;
  document.getElementById('statTotal').textContent = state.tasks.length;
  document.getElementById('statPending').textContent = pending;
  document.getElementById('statCompleted').textContent = completed;
  document.getElementById('statOverdue').textContent = overdue;
  document.getElementById('statHigh').textContent = high;

  document.getElementById('cntAll').textContent = state.tasks.length;
  document.getElementById('cntPending').textContent = pending;
  document.getElementById('cntCompleted').textContent = completed;
}

function getVisibleTasks() {
  const q = state.query;
  return state.tasks
    .filter(t => {
      const matchStatus = state.filter === 'All' || t.status === state.filter;
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.course || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    })
    .sort(sorters[state.sort]);
}

function rowHTML(task, today) {
  const id = escapeHTML(task.id);
  const overdue = task.status === 'Pending' && task.dueDate < today;

  return `
    <tr class="${overdue ? 'row-overdue' : ''}">
      <td>
        <div class="task-title">${escapeHTML(task.title)}</div>
        ${task.course ? `<span class="task-course">${escapeHTML(task.course)}</span>` : ''}
      </td>
      <td>
        <div class="due">${formatDate(task.dueDate)}</div>
        ${overdue ? '<span class="tag tag-danger">Overdue</span>' : ''}
      </td>
      <td><span class="badge badge-${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span></td>
      <td><span class="status status-${escapeHTML(task.status)}">${escapeHTML(task.status)}</span></td>
      <td class="actions">
        <button class="btn btn-info btn-sm" data-action="details" data-id="${id}">Details</button>
        <button class="btn btn-warning btn-sm" data-action="edit" data-id="${id}">Edit</button>
        ${task.status === 'Pending'
          ? `<button class="btn btn-success btn-sm" data-action="complete" data-id="${id}">Done</button>`
          : ''}
        <button class="btn btn-danger btn-sm" data-action="delete" data-id="${id}">Delete</button>
      </td>
    </tr>`;
}

function render() {
  const today = todayISO();
  renderStats(today);

  const visible = getVisibleTasks();

  if (visible.length === 0) {
    el.tbody.innerHTML = '';
    el.empty.hidden = false;
    el.emptyText.textContent = state.tasks.length === 0
      ? 'No tasks yet. Click "+ New Task" to get started.'
      : 'No tasks match your filter or search.';
  } else {
    el.empty.hidden = true;
    el.tbody.innerHTML = visible.map(t => rowHTML(t, today)).join('');
  }

  el.footer.textContent = `Showing ${visible.length} of ${state.tasks.length} task(s)`;
}

async function loadTasks() {
  state.tasks = await window.taskAPI.getAllTasks();
  render();
}

/* ---------- Events ---------- */

// One delegated listener for all row actions
el.tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  switch (action) {
    case 'details':  window.taskAPI.openDetailsWindow(id); break;
    case 'edit':     window.taskAPI.openEditWindow(id); break;
    case 'complete': await window.taskAPI.completeTask(id); break;
    case 'delete':   await window.taskAPI.deleteTask(id); break;
  }
});

document.getElementById('btnAdd').addEventListener('click', () => {
  window.taskAPI.openAddWindow();
});

el.filterGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;

  el.filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.filter = btn.dataset.filter;
  render();
});

el.sort.addEventListener('change', () => {
  state.sort = el.sort.value;
  render();
});

// Debounced search: waits 150ms after typing stops
let searchTimer = null;
el.search.addEventListener('input', () => {
  el.clear.hidden = el.search.value === '';
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = el.search.value.toLowerCase().trim();
    render();
  }, 150);
});

el.clear.addEventListener('click', () => {
  el.search.value = '';
  el.clear.hidden = true;
  state.query = '';
  render();
  el.search.focus();
});

// Ctrl+F focuses search instead of opening a browser find bar
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    el.search.focus();
    el.search.select();
  }
});

// Show today's date in the header
el.today.textContent = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
});

window.taskAPI.onRefreshDashboard(() => loadTasks());

loadTasks();