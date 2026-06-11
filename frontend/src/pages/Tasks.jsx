import React from 'react';
import { AlertTriangle, Check, Pencil, Play, Plus, Send, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { Button, Card, Input, PageHeader, ProgressBar, Select, Textarea } from '../components/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

const allWorkTypes = ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer'];
const metrics = ['all', 'videosCompleted', 'views', 'engagements', 'roas', 'cpl', 'ideasGenerated', 'designsUploaded', 'winningProductsFound', 'salesVolume', 'revenue'];

const text = {
  vi: {
    title: 'Công việc & KPI',
    eyebrow: 'Nhân viên nhập việc, admin giao việc, set KPI và review',
    logTask: 'Nhập đầu việc đã làm',
    assignTask: 'Giao việc cho nhân viên',
    employee: 'Nhân viên',
    selectEmployee: 'Chọn nhân viên',
    position: 'Vị trí công việc',
    taskTitle: 'Tên đầu việc',
    taskDate: 'Ngày làm',
    status: 'Trạng thái',
    videoLink: 'Video Link (optional) - copy link dán vào đây',
    videoLinkPlaceholder: 'Nếu chưa upload thì có thể bỏ qua ô này',
    videoCount: 'Số lượng video đã edit',
    videoDuration: 'Thời lượng video (optional)',
    minutes: 'Phút',
    seconds: 'Giây',
    platform: 'Nền tảng',
    views: 'Views / lượt xem',
    notes: 'Ghi chú',
    notesPlaceholder: 'Điền link chụp màn hình video (dùng Lightshot) chụp lại lúc thời điểm nhập view. Thống kê vào lúc 10h sáng cuối tháng hàng tháng. Các công việc khác cần note gì cứ ghi vào cho dễ hiểu.',
    requirementNotes: 'Ghi chú yêu cầu',
    saveTask: 'Lưu đầu việc',
    sendTask: 'Giao việc',
    setKpi: 'Giao KPI / Set KPI',
    month: 'Tháng',
    metric: 'Metric / Số liệu',
    target: 'Mục tiêu',
    kpiNote: 'Ghi chú KPI hiển thị cho nhân viên',
    kpiNotePlaceholder: 'Ví dụ: Ưu tiên đúng checklist, cần nộp đủ link/video/design.',
    kpiProgress: 'Tiến độ KPI',
    noKpi: 'Chưa có KPI tháng này. Cần admin set KPI để theo dõi tiến độ.',
    kpiWarning: 'Cảnh báo: KPI còn thiếu, cần đẩy nhanh tiến độ.',
    kpiOver: 'Vượt KPI',
    kpiMissing: 'Còn thiếu KPI',
    metricFilter: 'Lọc theo Metric / Số liệu',
    dateFilter: 'Lọc ngày đầu việc',
    monthView: 'Theo tháng',
    dayView: 'Theo ngày',
    rangeView: 'Khoảng ngày',
    from: 'Từ ngày',
    to: 'Đến ngày',
    allMetrics: 'Tất cả Metric',
    todo: 'Các việc cần làm',
    inProgress: 'Đang làm dở / cần xử lý',
    completed: 'Đã hoàn thành - chờ admin review',
    date: 'Ngày',
    task: 'Đầu việc',
    output: 'Kết quả',
    review: 'Admin review',
    action: 'Hành động',
    details: 'Chi tiết nội dung nhân viên đã nhập',
    videoLinkDetail: 'Link video',
    videoCountDetail: 'Số lượng video',
    viewsDetail: 'Lượt xem',
    engagementsDetail: 'Tương tác',
    durationDetail: 'Thời lượng',
    platformDetail: 'Nền tảng',
    notesDetail: 'Ghi chú / link ảnh',
    campaignDetail: 'Campaign',
    budgetDetail: 'Ngân sách',
    revenueDetail: 'Doanh thu',
    leadsDetail: 'Lead',
    roasDetail: 'ROAS',
    cplDetail: 'CPL',
    designsDetail: 'Design upload',
    winnersDetail: 'Sản phẩm winner',
    salesDetail: 'Số lượng bán',
    createdAtDetail: 'Thời gian tạo',
    noDetail: 'Chưa có dữ liệu chi tiết',
    filterColumn: 'Lọc...',
    newestFirst: 'Mới nhất trước',
    accept: 'Nhận làm',
    complete: 'Hoàn thành',
    locked: 'Đã khóa, chờ admin review',
    pass: 'Đạt',
    revise: 'Cần sửa',
    reviewNote: 'Ghi chú review...',
    edit: 'Sửa',
    save: 'Lưu',
    cancel: 'Hủy',
    noRows: 'Không có đầu việc phù hợp bộ lọc.',
    todoStatus: 'Cần làm',
    progressStatus: 'Đang làm dở',
    doneStatus: 'Đã hoàn thành',
    blockedStatus: 'Đang vướng',
    pendingReview: 'Chờ admin review',
    passedReview: 'Đạt',
    revisionReview: 'Không đạt / cần sửa'
  },
  en: {
    title: 'Tasks & KPI',
    eyebrow: 'Employees log tasks, admins assign work, set KPI and review',
    logTask: 'Log completed work',
    assignTask: 'Assign task to employee',
    employee: 'Employee',
    selectEmployee: 'Select employee',
    position: 'Work position',
    taskTitle: 'Task title',
    taskDate: 'Task date',
    status: 'Status',
    videoLink: 'Video Link (optional) - copy and paste the link here',
    videoLinkPlaceholder: 'If the video is not uploaded yet, you can skip this field',
    videoCount: 'Edited video quantity',
    videoDuration: 'Video duration (optional)',
    minutes: 'Minutes',
    seconds: 'Seconds',
    platform: 'Platform',
    views: 'Views',
    notes: 'Notes',
    notesPlaceholder: 'Paste the Lightshot screenshot link captured at the time you enter views. Monthly stats are captured at 10:00 AM on the last day of each month. Add any other task notes here.',
    requirementNotes: 'Requirement notes',
    saveTask: 'Save task',
    sendTask: 'Assign task',
    setKpi: 'Set KPI / Giao KPI',
    month: 'Month',
    metric: 'Metric',
    target: 'Target',
    kpiNote: 'KPI note shown to employee',
    kpiNotePlaceholder: 'Example: Follow the checklist and submit all links/videos/designs.',
    kpiProgress: 'KPI Progress',
    noKpi: 'No KPI for this month. Admin needs to set KPI targets.',
    kpiWarning: 'Warning: KPI is behind target.',
    kpiOver: 'KPI exceeded',
    kpiMissing: 'KPI remaining',
    metricFilter: 'Filter by metric',
    dateFilter: 'Task date filter',
    monthView: 'By month',
    dayView: 'By day',
    rangeView: 'Date range',
    from: 'From',
    to: 'To',
    allMetrics: 'All metrics',
    todo: 'To do',
    inProgress: 'In progress / blocked',
    completed: 'Completed - admin review',
    date: 'Date',
    task: 'Task',
    output: 'Output',
    review: 'Admin review',
    action: 'Action',
    details: 'Employee submitted details',
    videoLinkDetail: 'Video link',
    videoCountDetail: 'Video quantity',
    viewsDetail: 'Views',
    engagementsDetail: 'Engagements',
    durationDetail: 'Duration',
    platformDetail: 'Platform',
    notesDetail: 'Notes / screenshot link',
    campaignDetail: 'Campaign',
    budgetDetail: 'Budget',
    revenueDetail: 'Revenue',
    leadsDetail: 'Leads',
    roasDetail: 'ROAS',
    cplDetail: 'CPL',
    designsDetail: 'Design uploads',
    winnersDetail: 'Winning products',
    salesDetail: 'Sales volume',
    createdAtDetail: 'Created at',
    noDetail: 'No detail data yet',
    filterColumn: 'Filter...',
    newestFirst: 'Newest first',
    accept: 'Accept task',
    complete: 'Complete',
    locked: 'Locked, pending admin review',
    pass: 'Pass',
    revise: 'Revise',
    reviewNote: 'Review note...',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    noRows: 'No tasks match this filter.',
    todoStatus: 'To do',
    progressStatus: 'In progress',
    doneStatus: 'Completed',
    blockedStatus: 'Blocked',
    pendingReview: 'Pending admin review',
    passedReview: 'Passed',
    revisionReview: 'Needs revision'
  }
};

const initialForm = {
  roleType: 'Editor',
  title: '',
  taskDate: new Date().toISOString().slice(0, 10),
  status: 'in_progress',
  notes: '',
  durationMinutes: '',
  durationSeconds: ''
};

const initialAssignForm = {
  employee: '',
  roleType: 'Editor',
  title: '',
  taskDate: new Date().toISOString().slice(0, 10),
  notes: ''
};

export default function Tasks() {
  const { isAdmin, user } = useAuth();
  const { language } = useLanguage();
  const labels = text[language] || text.vi;
  const [tasks, setTasks] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [assignForm, setAssignForm] = useState(initialAssignForm);
  const [kpiForm, setKpiForm] = useState({ employee: '', roleType: 'Editor', month: new Date().toISOString().slice(0, 7), metric: 'videosCompleted', targetValue: '', note: '' });
  const [reviewNotes, setReviewNotes] = useState({});
  const [metricFilter, setMetricFilter] = useState('all');
  const [taskDateMode, setTaskDateMode] = useState('month');
  const [taskMonth, setTaskMonth] = useState(new Date().toISOString().slice(0, 7));
  const [taskDate, setTaskDate] = useState(new Date().toISOString().slice(0, 10));
  const [taskRange, setTaskRange] = useState({ startDate: '', endDate: '' });
  const [editingTaskId, setEditingTaskId] = useState('');
  const [editForm, setEditForm] = useState({});
  const [tableControls, setTableControls] = useState({
    todo: { sortBy: 'createdAt', direction: 'desc', filters: {} },
    in_progress: { sortBy: 'createdAt', direction: 'desc', filters: {} },
    completed: { sortBy: 'createdAt', direction: 'desc', filters: {} }
  });

  const allowedWorkTypes = useMemo(() => {
    if (isAdmin) return allWorkTypes;
    return user?.employee?.assignedWorkTypes?.length ? user.employee.assignedWorkTypes : [user?.employee?.role || 'Editor'];
  }, [isAdmin, user]);

  useEffect(() => {
    if (!allowedWorkTypes.includes(form.roleType)) {
      setForm((current) => ({ ...current, roleType: allowedWorkTypes[0] || 'Editor' }));
    }
  }, [allowedWorkTypes, form.roleType]);

  const taskQuery = useMemo(() => {
    if (taskDateMode === 'day') return `startDate=${taskDate}&endDate=${taskDate}`;
    if (taskDateMode === 'range' && taskRange.startDate && taskRange.endDate) return `startDate=${taskRange.startDate}&endDate=${taskRange.endDate}`;
    return `year=${taskMonth.slice(0, 4)}&month=${taskMonth.slice(5, 7)}`;
  }, [taskDateMode, taskMonth, taskDate, taskRange]);

  async function load() {
    const [taskRes, employeeRes, kpiRes] = await Promise.all([
      api.get(`/tasks?${taskQuery}`),
      isAdmin ? api.get('/employees') : Promise.resolve({ data: [] }),
      api.get('/kpis')
    ]);
    setTasks(taskRes.data);
    setEmployees(employeeRes.data);
    setKpis(kpiRes.data);
  }

  useEffect(() => { load(); }, [taskQuery, isAdmin]);

  function patch(value) {
    setForm((current) => ({ ...current, ...value }));
  }

  function durationSeconds() {
    return Number(form.durationMinutes || 0) * 60 + Number(form.durationSeconds || 0);
  }

  function kpiDeltaText(kpi) {
    const actual = Number(kpi.actual || 0);
    const target = Number(kpi.targetValue || 0);
    const progress = Number(kpi.progress || 0);
    if (!target) return '';
    if (kpi.metric === 'cpl') {
      if (kpi.achieved) return `${labels.kpiOver}: +${Math.max(0, progress - 100)}%`;
      return `${labels.kpiMissing}: cần CPL <= ${target}`;
    }
    if (actual >= target) return `${labels.kpiOver}: +${actual - target} (${Math.max(0, progress - 100)}%)`;
    return `${labels.kpiMissing}: ${target - actual} (${Math.max(0, 100 - progress)}%)`;
  }

  async function submit(event) {
    event.preventDefault();
    const payload = { ...form };
    delete payload.durationMinutes;
    delete payload.durationSeconds;
    if (form.roleType === 'Editor') {
      payload.editor = {
        ...payload.editor,
        videoCount: Number(payload.editor?.videoCount || 0),
        videoDurationSeconds: durationSeconds(),
        videoDurationMinutes: Number((durationSeconds() / 60).toFixed(2))
      };
    }
    await api.post('/tasks', payload);
    setForm({ ...initialForm, roleType: allowedWorkTypes[0] || 'Editor' });
    await load();
  }

  async function assignTask(event) {
    event.preventDefault();
    await api.post('/tasks', { ...assignForm, status: 'todo' });
    setAssignForm(initialAssignForm);
    await load();
  }

  async function submitKpi(event) {
    event.preventDefault();
    await api.post('/kpis', { ...kpiForm, targetValue: Number(kpiForm.targetValue) });
    setKpiForm({ employee: '', roleType: 'Editor', month: new Date().toISOString().slice(0, 7), metric: 'videosCompleted', targetValue: '', note: '' });
    await load();
  }

  async function updateTaskStatus(task, status) {
    await api.patch(`/tasks/${task._id}`, { status });
    await load();
  }

  function beginEdit(task) {
    setEditingTaskId(task._id);
    setEditForm({
      title: task.title || '',
      taskDate: task.taskDate ? new Date(task.taskDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      status: task.status || 'todo',
      notes: task.notes || '',
      editor: task.editor || {},
      seller: task.seller || {}
    });
  }

  async function saveEdit(task) {
    await api.patch(`/tasks/${task._id}`, editForm);
    setEditingTaskId('');
    setEditForm({});
    await load();
  }

  async function reviewTask(task, status) {
    await api.patch(`/tasks/${task._id}`, {
      adminReviewStatus: status,
      adminReviewNote: reviewNotes[task._id] || ''
    });
    await load();
  }

  function metricLabel(metric) {
    const map = {
      all: labels.allMetrics,
      videosCompleted: language === 'vi' ? 'S\u1ed1 video ho\u00e0n th\u00e0nh' : 'Videos completed',
      views: language === 'vi' ? 'L\u01b0\u1ee3t xem' : 'Views',
      engagements: language === 'vi' ? 'T\u01b0\u01a1ng t\u00e1c' : 'Engagements',
      roas: 'ROAS',
      cpl: 'CPL',
      ideasGenerated: language === 'vi' ? '\u00dd t\u01b0\u1edfng' : 'Ideas generated',
      designsUploaded: language === 'vi' ? 'Design upload' : 'Designs uploaded',
      winningProductsFound: language === 'vi' ? 'S\u1ea3n ph\u1ea9m winner' : 'Winning products',
      salesVolume: language === 'vi' ? 'S\u1ed1 l\u01b0\u1ee3ng b\u00e1n' : 'Sales volume',
      revenue: language === 'vi' ? 'Doanh thu' : 'Revenue'
    };
    return map[metric] || metric;
  }

  function taskMatchesMetric(task) {
    if (metricFilter === 'all') return true;
    if (task.roleType === 'Editor') return ['videosCompleted', 'views', 'engagements'].includes(metricFilter);
    if (task.roleType === 'Marketer') return ['roas', 'cpl', 'revenue'].includes(metricFilter);
    if (task.roleType === 'Seller' || task.roleType === 'Designer') return ['ideasGenerated', 'designsUploaded', 'winningProductsFound', 'salesVolume', 'revenue'].includes(metricFilter);
    return false;
  }

  const filteredTasks = tasks.filter(taskMatchesMetric);
  const grouped = {
    todo: filteredTasks.filter((task) => task.status === 'todo'),
    in_progress: filteredTasks.filter((task) => task.status === 'in_progress' || task.status === 'blocked'),
    completed: filteredTasks.filter((task) => task.status === 'completed')
  };
  const filteredKpis = metricFilter === 'all' ? kpis : kpis.filter((kpi) => kpi.metric === metricFilter);

  function statusLabel(status) {
    if (status === 'todo') return labels.todoStatus;
    if (status === 'in_progress') return labels.progressStatus;
    if (status === 'completed') return labels.doneStatus;
    if (status === 'blocked') return labels.blockedStatus;
    return status;
  }

  function reviewLabel(status) {
    if (status === 'passed') return labels.passedReview;
    if (status === 'needs_revision') return labels.revisionReview;
    return labels.pendingReview;
  }

  function output(task) {
    if (task.roleType === 'Editor') return `${task.editor?.videoCount || 0} videos / ${task.editor?.views || 0} views`;
    if (task.roleType === 'Marketer') return `${task.marketer?.roas || 0} ROAS`;
    if (task.roleType === 'Seller' || task.roleType === 'Designer') return `${task.seller?.designsUploaded || 0} designs`;
    return task.notes || '-';
  }

  function formatDuration(seconds) {
    const total = Number(seconds || 0);
    if (!total) return '-';
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}m ${secs}s`;
  }

  function detailItems(task) {
    const common = [
      { label: labels.createdAtDetail, value: task.createdAt ? new Date(task.createdAt).toLocaleString() : '-' },
      { label: labels.notesDetail, value: task.notes || '-' }
    ];
    if (task.roleType === 'Editor') {
      return [
        { label: labels.videoLinkDetail, value: task.editor?.videoLink || '-', link: task.editor?.videoLink },
        { label: labels.videoCountDetail, value: task.editor?.videoCount ?? 0 },
        { label: labels.viewsDetail, value: task.editor?.views ?? 0 },
        { label: labels.engagementsDetail, value: task.editor?.engagements ?? 0 },
        { label: labels.durationDetail, value: formatDuration(task.editor?.videoDurationSeconds) },
        { label: labels.platformDetail, value: task.editor?.platform || '-' },
        ...common
      ];
    }
    if (task.roleType === 'Marketer') {
      return [
        { label: labels.campaignDetail, value: task.marketer?.campaignName || task.title || '-' },
        { label: labels.platformDetail, value: task.marketer?.platform || '-' },
        { label: labels.budgetDetail, value: task.marketer?.budgetSpent ?? 0 },
        { label: labels.revenueDetail, value: task.marketer?.revenueGenerated ?? 0 },
        { label: labels.roasDetail, value: task.marketer?.roas ?? 0 },
        { label: labels.cplDetail, value: task.marketer?.cpl ?? 0 },
        { label: labels.leadsDetail, value: task.marketer?.leads ?? 0 },
        ...common
      ];
    }
    if (task.roleType === 'Seller' || task.roleType === 'Designer') {
      return [
        { label: labels.platformDetail, value: task.seller?.platform || '-' },
        { label: labels.designsDetail, value: task.seller?.designsUploaded ?? 0 },
        { label: labels.winnersDetail, value: task.seller?.winningProductsFound ?? 0 },
        { label: labels.salesDetail, value: task.seller?.salesVolume ?? 0 },
        { label: labels.revenueDetail, value: task.seller?.revenueFromNewDesigns ?? 0 },
        ...common
      ];
    }
    return common;
  }

  function tableValue(task, column) {
    if (column === 'date') return task.taskDate ? new Date(task.taskDate).getTime() : 0;
    if (column === 'createdAt') return task.createdAt ? new Date(task.createdAt).getTime() : 0;
    if (column === 'task') return task.title || '';
    if (column === 'position') return task.employee?.positionTitle || task.roleType || '';
    if (column === 'status') return statusLabel(task.status);
    if (column === 'output') return output(task);
    if (column === 'review') return reviewLabel(task.adminReviewStatus);
    return '';
  }

  function tableText(task, column) {
    if (column === 'date') {
      const date = task.taskDate ? new Date(task.taskDate) : null;
      return date ? `${date.toLocaleDateString()} ${date.toISOString().slice(0, 10)}`.toLowerCase() : '';
    }
    if (column === 'createdAt') {
      const date = task.createdAt ? new Date(task.createdAt) : null;
      return date ? `${date.toLocaleString()} ${date.toISOString()}`.toLowerCase() : '';
    }
    const value = tableValue(task, column);
    if (typeof value === 'number') return String(value);
    return String(value || '').toLowerCase();
  }

  function updateTableFilter(tableKey, column, value) {
    setTableControls((current) => ({
      ...current,
      [tableKey]: {
        ...current[tableKey],
        filters: { ...current[tableKey].filters, [column]: value }
      }
    }));
  }

  function toggleTableSort(tableKey, column) {
    setTableControls((current) => {
      const config = current[tableKey];
      const nextDirection = config.sortBy === column && config.direction === 'asc' ? 'desc' : 'asc';
      return { ...current, [tableKey]: { ...config, sortBy: column, direction: nextDirection } };
    });
  }

  function prepareRows(rows, tableKey) {
    const config = tableControls[tableKey] || { sortBy: 'createdAt', direction: 'desc', filters: {} };
    const filtered = rows.filter((task) => Object.entries(config.filters || {}).every(([column, value]) => {
      if (!value) return true;
      return tableText(task, column).includes(value.toLowerCase());
    }));
    return [...filtered].sort((a, b) => {
      const aValue = tableValue(a, config.sortBy);
      const bValue = tableValue(b, config.sortBy);
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return config.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }
      return config.direction === 'asc'
        ? String(aValue).localeCompare(String(bValue))
        : String(bValue).localeCompare(String(aValue));
    });
  }

  function TaskTable({ title, rows, tableKey, completed = false }) {
    const preparedRows = prepareRows(rows, tableKey);
    const columns = [
      { key: 'date', label: labels.date },
      { key: 'task', label: labels.task },
      { key: 'position', label: labels.position },
      { key: 'status', label: labels.status },
      { key: 'output', label: labels.output },
      { key: 'review', label: labels.review }
    ];
    const controls = tableControls[tableKey] || { sortBy: 'createdAt', direction: 'desc', filters: {} };

    function SortableHeader({ column }) {
      const active = controls.sortBy === column.key;
      return (
        <div className="min-w-[120px] space-y-1 pr-2">
          <button
            type="button"
            onClick={() => toggleTableSort(tableKey, column.key)}
            className={`inline-flex items-center gap-1 text-left font-semibold ${active ? 'text-brand' : 'text-slate-500'}`}
            title={active && controls.sortBy === 'createdAt' ? labels.newestFirst : ''}
          >
            {column.label}
            <span className="text-[10px]">{active ? (controls.direction === 'asc' ? 'A-Z' : 'Z-A') : '↕'}</span>
          </button>
          <input
            value={controls.filters?.[column.key] || ''}
            onChange={(event) => updateTableFilter(tableKey, column.key, event.target.value)}
            placeholder={labels.filterColumn}
            className="focus-ring h-7 w-full rounded-md border border-line bg-white px-2 text-xs font-normal text-ink"
          />
        </div>
      );
    }

    return (
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <div className="overflow-x-auto">
        <div className={preparedRows.length > 10 ? 'max-h-[620px] overflow-y-auto pr-1' : ''}>
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-white text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="py-2 align-top"><SortableHeader column={column} /></th>
                ))}
                <th>{labels.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!preparedRows.length && <tr><td colSpan="7" className="py-8 text-center text-slate-500">{labels.noRows}</td></tr>}
              {preparedRows.map((task) => (
                <React.Fragment key={task._id}>
                <tr>
                  <td className="py-3">{new Date(task.taskDate).toLocaleDateString()}</td>
                  <td className="font-medium">{task.title}</td>
                  <td>{task.employee?.positionTitle || task.roleType}</td>
                  <td>{statusLabel(task.status)}</td>
                  <td>{output(task)}</td>
                  <td>
                    <span className={`rounded-md px-2 py-1 text-xs font-semibold ${task.adminReviewStatus === 'passed' ? 'bg-mint/20 text-teal-800' : task.adminReviewStatus === 'needs_revision' ? 'bg-coral/10 text-coral' : 'bg-slate-100 text-slate-600'}`}>
                      {reviewLabel(task.adminReviewStatus)}
                    </span>
                    {task.adminReviewNote && <p className="mt-1 max-w-xs text-xs text-slate-500">{task.adminReviewNote}</p>}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                    {!isAdmin && task.status === 'todo' && <Button className="h-8 px-2 py-1 text-xs" onClick={() => updateTaskStatus(task, 'in_progress')}><Play size={14} />{labels.accept}</Button>}
                    {!completed && !isAdmin && task.status !== 'todo' && <Button className="h-8 px-2 py-1 text-xs" onClick={() => updateTaskStatus(task, 'completed')}><Check size={14} />{labels.complete}</Button>}
                    {!completed && (isAdmin || !task.employeeLocked) && <Button variant="secondary" className="h-8 px-2 py-1 text-xs" onClick={() => beginEdit(task)}><Pencil size={14} />{labels.edit}</Button>}
                    </div>
                    {isAdmin && completed && (
                      <div className="space-y-2">
                        <Input label="" value={reviewNotes[task._id] || ''} onChange={(event) => setReviewNotes({ ...reviewNotes, [task._id]: event.target.value })} placeholder={labels.reviewNote} />
                        <div className="flex gap-2">
                          <Button className="h-7 px-2 py-1 text-xs" onClick={() => reviewTask(task, 'passed')}>{labels.pass}</Button>
                          <Button variant="danger" className="h-7 px-2 py-1 text-xs" onClick={() => reviewTask(task, 'needs_revision')}>{labels.revise}</Button>
                        </div>
                      </div>
                    )}
                    {completed && !isAdmin && <span className="text-xs text-slate-500">{labels.locked}</span>}
                    {isAdmin && !completed && <span className="text-xs text-slate-400">-</span>}
                  </td>
                </tr>
                {isAdmin && (
                  <tr>
                    <td colSpan="7" className="bg-slate-50 px-4 pb-4 pt-1">
                      <div className="rounded-md border border-line bg-white p-3">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{labels.details}</p>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {detailItems(task).map((item) => (
                            <div key={`${task._id}-${item.label}`} className="min-w-0 rounded-md bg-slate-50 p-3">
                              <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                              {item.link && item.value !== '-' ? (
                                <a className="mt-1 block truncate text-sm font-medium text-brand underline-offset-2 hover:underline" href={item.link} target="_blank" rel="noreferrer">
                                  {item.value}
                                </a>
                              ) : (
                                <p className="mt-1 break-words text-sm font-medium text-ink">{item.value === undefined || item.value === null || item.value === '' ? labels.noDetail : item.value}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
                {editingTaskId === task._id && (
                  <tr>
                    <td colSpan="7" className="bg-slate-50 p-4">
                      <div className="grid gap-3 md:grid-cols-[1.4fr_160px_180px_1fr_auto] md:items-end">
                        <Input label={labels.taskTitle} value={editForm.title || ''} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} />
                        <Input label={labels.taskDate} type="date" value={editForm.taskDate || ''} onChange={(event) => setEditForm({ ...editForm, taskDate: event.target.value })} />
                        <Select label={labels.status} value={editForm.status || 'todo'} onChange={(event) => setEditForm({ ...editForm, status: event.target.value })}>
                          <option value="todo">{labels.todoStatus}</option>
                          <option value="in_progress">{labels.progressStatus}</option>
                          <option value="blocked">{labels.blockedStatus}</option>
                          <option value="completed">{labels.doneStatus}</option>
                        </Select>
                        <Input label={labels.notes} value={editForm.notes || ''} onChange={(event) => setEditForm({ ...editForm, notes: event.target.value })} />
                        <div className="flex gap-2">
                          <Button className="h-9 px-2.5 py-1 text-xs" onClick={() => saveEdit(task)}><Check size={14} />{labels.save}</Button>
                          <Button variant="secondary" className="h-9 px-2.5 py-1 text-xs" onClick={() => { setEditingTaskId(''); setEditForm({}); }}><X size={14} />{labels.cancel}</Button>
                        </div>
                      </div>
                      {task.roleType === 'Editor' && (
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <Input label={labels.videoCount} type="number" min="0" value={editForm.editor?.videoCount || ''} onChange={(event) => setEditForm({ ...editForm, editor: { ...editForm.editor, videoCount: Number(event.target.value) } })} />
                          <Input label={labels.views} type="number" min="0" value={editForm.editor?.views || ''} onChange={(event) => setEditForm({ ...editForm, editor: { ...editForm.editor, views: Number(event.target.value) } })} />
                        </div>
                      )}
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <PageHeader title={labels.title} eyebrow={labels.eyebrow} />
      <div className={`grid gap-6 ${isAdmin ? 'xl:grid-cols-[440px_1fr]' : 'xl:grid-cols-[440px_1fr]'}`}>
        <div className="space-y-6">
          {isAdmin ? (
            <Card>
              <h2 className="mb-4 text-lg font-semibold">{labels.assignTask}</h2>
              <form onSubmit={assignTask} className="space-y-4">
                <Select label={labels.employee} value={assignForm.employee} onChange={(event) => setAssignForm({ ...assignForm, employee: event.target.value })} required>
                  <option value="">{labels.selectEmployee}</option>
                  {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} ({employee.positionTitle || employee.role})</option>)}
                </Select>
                <Select label={labels.position} value={assignForm.roleType} onChange={(event) => setAssignForm({ ...assignForm, roleType: event.target.value })}>
                  {allWorkTypes.map((type) => <option key={type}>{type}</option>)}
                </Select>
                <Input label={labels.taskTitle} value={assignForm.title} onChange={(event) => setAssignForm({ ...assignForm, title: event.target.value })} required />
                <Input label={labels.taskDate} type="date" value={assignForm.taskDate} onChange={(event) => setAssignForm({ ...assignForm, taskDate: event.target.value })} required />
                <Textarea label={labels.requirementNotes} value={assignForm.notes} onChange={(event) => setAssignForm({ ...assignForm, notes: event.target.value })} />
                <Button><Send size={16} />{labels.sendTask}</Button>
              </form>
            </Card>
          ) : (
            <Card>
              <h2 className="mb-4 text-lg font-semibold">{labels.logTask}</h2>
              <form onSubmit={submit} className="space-y-4">
                <Select label={labels.position} value={form.roleType} onChange={(event) => patch({ roleType: event.target.value })}>
                  {allowedWorkTypes.map((type) => <option key={type}>{type}</option>)}
                </Select>
                <Input label={labels.taskTitle} value={form.title} onChange={(event) => patch({ title: event.target.value })} required />
                <Input label={labels.taskDate} type="date" value={form.taskDate} onChange={(event) => patch({ taskDate: event.target.value })} required />
                <Select label={labels.status} value={form.status} onChange={(event) => patch({ status: event.target.value })}>
                  <option value="in_progress">{labels.progressStatus}</option>
                  <option value="blocked">{labels.blockedStatus}</option>
                  <option value="completed">{labels.doneStatus}</option>
                </Select>

                {form.roleType === 'Editor' && (
                  <div className="space-y-4">
                    <Input label={labels.videoLink} placeholder={labels.videoLinkPlaceholder} value={form.editor?.videoLink || ''} onChange={(event) => patch({ editor: { ...form.editor, videoLink: event.target.value } })} />
                    <Input label={labels.videoCount} type="number" min="0" value={form.editor?.videoCount || ''} onChange={(event) => patch({ editor: { ...form.editor, videoCount: Number(event.target.value) } })} />
                    <div>
                      <p className="mb-1 text-sm font-medium text-slate-700">{labels.videoDuration}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                      <Input label={labels.minutes} type="number" value={form.durationMinutes} onChange={(event) => patch({ durationMinutes: event.target.value })} />
                      <Input label={labels.seconds} type="number" value={form.durationSeconds} onChange={(event) => patch({ durationSeconds: event.target.value })} />
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select label={labels.platform} value={form.editor?.platform || 'TikTok'} onChange={(event) => patch({ editor: { ...form.editor, platform: event.target.value } })}><option>TikTok</option><option>FB Reels</option><option>YouTube</option><option>Other</option></Select>
                      <Input label={labels.views} type="number" value={form.editor?.views || ''} onChange={(event) => patch({ editor: { ...form.editor, views: Number(event.target.value) } })} />
                    </div>
                  </div>
                )}

                {(form.roleType === 'Seller' || form.roleType === 'Designer') && (
                  <div className="grid gap-4 sm:grid-cols-1">
                    <Input label={metricLabel('designsUploaded')} type="number" value={form.seller?.designsUploaded || ''} onChange={(event) => patch({ seller: { ...form.seller, designsUploaded: Number(event.target.value) } })} />
                  </div>
                )}

                <Textarea label={labels.notes} value={form.notes} onChange={(event) => patch({ notes: event.target.value })} placeholder={labels.notesPlaceholder} />
                <Button><Plus size={16} />{labels.saveTask}</Button>
              </form>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <h2 className="mb-4 text-lg font-semibold">{labels.setKpi}</h2>
              <form onSubmit={submitKpi} className="space-y-4">
                <Select label={labels.employee} value={kpiForm.employee} onChange={(event) => setKpiForm({ ...kpiForm, employee: event.target.value })} required>
                  <option value="">{labels.selectEmployee}</option>
                  {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}
                </Select>
                <Select label={labels.position} value={kpiForm.roleType} onChange={(event) => setKpiForm({ ...kpiForm, roleType: event.target.value })}>{allWorkTypes.map((type) => <option key={type}>{type}</option>)}</Select>
                <Input label={labels.month} type="month" value={kpiForm.month} onChange={(event) => setKpiForm({ ...kpiForm, month: event.target.value })} required />
                <Select label={labels.metric} value={kpiForm.metric} onChange={(event) => setKpiForm({ ...kpiForm, metric: event.target.value })}>
                  {metrics.filter((metric) => metric !== 'all').map((metric) => <option key={metric} value={metric}>{metricLabel(metric)}</option>)}
                </Select>
                <Input label={labels.target} type="number" value={kpiForm.targetValue} onChange={(event) => setKpiForm({ ...kpiForm, targetValue: event.target.value })} required />
                <Input label={labels.kpiNote} value={kpiForm.note} onChange={(event) => setKpiForm({ ...kpiForm, note: event.target.value })} placeholder={labels.kpiNotePlaceholder} />
                <Button><Send size={16} />{labels.setKpi}</Button>
              </form>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-lg font-semibold">{labels.kpiProgress}</h2>
              <Select label={labels.metricFilter} value={metricFilter} onChange={(event) => setMetricFilter(event.target.value)}>
                {metrics.map((metric) => <option key={metric} value={metric}>{metricLabel(metric)}</option>)}
              </Select>
            </div>
            {!filteredKpis.length && <div className="flex items-center gap-2 rounded-md bg-coral/10 p-3 text-sm text-coral"><AlertTriangle size={16} />{labels.noKpi}</div>}
            <div className="grid gap-3 md:grid-cols-2">
              {filteredKpis.map((kpi) => (
                <div key={kpi._id} className="rounded-md border border-line p-3">
                  <div className="mb-2 flex justify-between gap-3 text-sm"><span className="font-medium">{kpi.employee?.name || metricLabel(kpi.metric)}</span><span>{kpi.progress}%</span></div>
                  <ProgressBar value={kpi.progress} />
                  <p className="mt-2 text-xs text-slate-500">{metricLabel(kpi.metric)}: {kpi.actual} / {kpi.targetValue}</p>
                  <p className={`mt-1 text-xs font-semibold ${kpi.achieved ? 'text-teal-700' : 'text-coral'}`}>{kpiDeltaText(kpi)}</p>
                  {kpi.note && <p className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-600">{kpi.note}</p>}
                  {kpi.progress < 70 && <p className="mt-1 text-xs font-semibold text-coral">{labels.kpiWarning}</p>}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="grid gap-3 md:grid-cols-4 md:items-end">
              <Select label={labels.dateFilter} value={taskDateMode} onChange={(event) => setTaskDateMode(event.target.value)}>
                <option value="month">{labels.monthView}</option>
                <option value="day">{labels.dayView}</option>
                <option value="range">{labels.rangeView}</option>
              </Select>
              {taskDateMode === 'month' && <Input label={labels.month} type="month" value={taskMonth} onChange={(event) => setTaskMonth(event.target.value)} />}
              {taskDateMode === 'day' && <Input label={labels.taskDate} type="date" value={taskDate} onChange={(event) => setTaskDate(event.target.value)} />}
              {taskDateMode === 'range' && (
                <>
                  <Input label={labels.from} type="date" value={taskRange.startDate} onChange={(event) => setTaskRange({ ...taskRange, startDate: event.target.value })} />
                  <Input label={labels.to} type="date" value={taskRange.endDate} onChange={(event) => setTaskRange({ ...taskRange, endDate: event.target.value })} />
                </>
              )}
            </div>
          </Card>

          {TaskTable({ title: labels.todo, rows: grouped.todo, tableKey: 'todo' })}
          {TaskTable({ title: labels.inProgress, rows: grouped.in_progress, tableKey: 'in_progress' })}
          {TaskTable({ title: labels.completed, rows: grouped.completed, tableKey: 'completed', completed: true })}
        </div>
      </div>
    </>
  );
}
