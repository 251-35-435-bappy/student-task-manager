document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  const course = document.getElementById('course').value.trim();
  const description = document.getElementById('description').value.trim();
  const dueDate = document.getElementById('dueDate').value;
  const priority = document.getElementById('priority').value;

  // Validation for Title & Due Date
  if (!title || !dueDate) {
    document.getElementById('errorMsg').textContent = 'Title and Due Date are required!';
    return;
  }

  await window.taskAPI.addTask({ title, course, description, dueDate, priority });
});