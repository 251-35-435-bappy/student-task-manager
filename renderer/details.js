window.taskAPI.onLoadTask((task) => {
  const container = document.getElementById('detailsContainer');
  if (!task) {
    container.innerHTML = '<p>Task not found.</p>';
    return;
  }

  container.innerHTML = `
    <div class="detail-row"><strong>Task ID:</strong> ${task.id}</div>
    <div class="detail-row"><strong>Title:</strong> ${task.title}</div>
    <div class="detail-row"><strong>Course / Category:</strong> ${task.course || 'N/A'}</div>
    <div class="detail-row"><strong>Description:</strong> ${task.description || 'No description provided.'}</div>
    <div class="detail-row"><strong>Due Date:</strong> ${task.dueDate}</div>
    <div class="detail-row"><strong>Priority:</strong> <span class="badge badge-${task.priority}">${task.priority}</span></div>
    <div class="detail-row"><strong>Status:</strong> <span class="status-${task.status}">${task.status}</span></div>
  `;
});