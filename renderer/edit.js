window.taskAPI.onLoadTask((task) => {
  if (!task) return;
  document.getElementById('taskId').value = task.id;
  document.getElementById('title').value = task.title;
  document.getElementById('course').value = task.course || '';
  document.getElementById('description').value = task.description || '';
  document.getElementById('dueDate').value = task.dueDate;
  document.getElementById('priority').value = task.priority;
  document.getElementById('status').value = task.status;
});

document.getElementById('editForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('taskId').value;
  const title = document.getElementById('title').value.trim();
  const course = document.getElementById('course').value.trim();
  const description = document.getElementById('description').value.trim();
  const dueDate = document.getElementById('dueDate').value;
  const priority = document.getElementById('priority').value;
  const status = document.getElementById('status').value;

  if (!title || !dueDate) {
    document.getElementById('errorMsg').textContent = 'Title and Due Date are required!';
    return;
  }

  await window.taskAPI.updateTask({ id, title, course, description, dueDate, priority, status });
});