import { Task } from '../models/Task.js';

function normalizeText(value = '') {
  return value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isApprovedCompleted(task) {
  return task.status === 'completed' && task.adminReviewStatus === 'passed';
}

function hasKeyword(task, keyword) {
  return normalizeText(task.title).includes(normalizeText(keyword));
}

export async function actualForMetric({ employee, metric, start, end }) {
  const tasks = await Task.find({ employee, taskDate: { $gte: start, $lte: end } });

  return tasks.reduce((sum, task) => {
    if (metric === 'videosCompleted') {
      const videoCount = Number(task.editor?.videoCount || 0);
      const approvedVideoTask = task.roleType === 'Editor' && isApprovedCompleted(task) && (videoCount > 0 || hasKeyword(task, 'Hoan Thanh Video'));
      if (!approvedVideoTask) return sum;
      return sum + Math.max(1, videoCount);
    }
    if (metric === 'views') return sum + Number(task.editor?.views || 0);
    if (metric === 'engagements') return sum + Number(task.editor?.engagements || 0);
    if (metric === 'roas') {
      const marketerTasks = tasks.filter((row) => row.roleType === 'Marketer');
      const revenue = marketerTasks.reduce((total, row) => total + Number(row.marketer?.revenueGenerated || 0), 0);
      const spent = marketerTasks.reduce((total, row) => total + Number(row.marketer?.budgetSpent || 0), 0);
      return spent > 0 ? Number((revenue / spent).toFixed(2)) : 0;
    }
    if (metric === 'cpl') {
      const marketerTasks = tasks.filter((row) => row.roleType === 'Marketer');
      const spent = marketerTasks.reduce((total, row) => total + Number(row.marketer?.budgetSpent || 0), 0);
      const leads = marketerTasks.reduce((total, row) => total + Number(row.marketer?.leads || 0), 0);
      return leads > 0 ? Number((spent / leads).toFixed(2)) : 0;
    }
    if (metric === 'ideasGenerated') return sum + Number(task.seller?.ideasGenerated || 0);
    if (metric === 'designsUploaded') {
      if (task.roleType === 'Designer') return sum + (isApprovedCompleted(task) && hasKeyword(task, 'Da design') ? 1 : 0);
      return sum + Number(task.seller?.designsUploaded || 0);
    }
    if (metric === 'winningProductsFound') return sum + Number(task.seller?.winningProductsFound || 0);
    if (metric === 'salesVolume') return sum + Number(task.seller?.salesVolume || 0);
    if (metric === 'revenue') {
      return sum + Number(task.marketer?.revenueGenerated || 0) + Number(task.seller?.revenueFromNewDesigns || 0);
    }
    return sum;
  }, 0);
}

export function kpiProgress(metric, actual, targetValue) {
  if (!targetValue) return 0;
  if (metric === 'cpl') return actual > 0 ? Math.round((targetValue / actual) * 100) : 0;
  return Math.round((actual / targetValue) * 100);
}
