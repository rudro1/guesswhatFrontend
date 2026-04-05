export function extractTasksFromBundle(data) {
  if (!data || typeof data !== 'object') return [];
  if (Array.isArray(data)) {
    return data.filter((t) => t?.taskId != null);
  }
  if (Array.isArray(data.tasks)) {
    return data.tasks.filter((t) => t?.taskId != null);
  }
  if (data.taskId != null) return [data];
  return [];
}
