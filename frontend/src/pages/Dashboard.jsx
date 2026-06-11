import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { Card, PageHeader, ProgressBar, Stat } from '../components/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const { language, t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDayMetric, setSelectedDayMetric] = useState(null);
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');
  const [taskRoleFilter, setTaskRoleFilter] = useState('all');
  const month = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    api.get(isAdmin ? `/dashboard/manager?month=${month}` : `/dashboard/employee?month=${month}`)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [isAdmin, month]);

  const chartData = useMemo(() => {
    if (!data?.kpis) return [];
    return data.kpis.map((row) => ({
      name: row.employee?.name || row.metric,
      metric: row.metric,
      target: row.targetValue,
      actual: row.actual
    }));
  }, [data]);

  if (loading) return <p className="text-sm text-slate-500">Loading dashboard...</p>;

  const dashboardLabels = {
    vi: {
      workCalendar: 'Lịch tổng quan ngày công',
      legend: 'Chú giải',
      selectedType: 'Đang xem',
      allStatuses: 'Tất cả trạng thái',
      allRoles: 'Tất cả vị trí',
      filterStatus: 'Lọc trạng thái',
      filterRole: 'Lọc vị trí',
      taskDate: 'Ngày làm',
      createdAt: 'Tạo lúc',
      noTasks: 'Không có công việc phù hợp bộ lọc.',
      offlineDays: 'Ngày offline',
      remoteDays: 'Ngày remote',
      makeupDays: 'Ngày làm bù',
      leaveDays: 'Ngày nghỉ phép',
      unpaidDays: 'Ngày nghỉ không tính lương',
      unpaidNotice: 'Lưu ý: Tự ý nghỉ không đi làm hoặc đi làm mà không ghi báo cáo đầu việc sẽ bị tính là ngày không tính lương.',
      requiredWorkdays: 'Ngày cần làm',
      totalCreditedWorkDays: 'Tổng ngày công'
    },
    en: {
      workCalendar: 'Monthly work calendar',
      legend: 'Legend',
      selectedType: 'Viewing',
      allStatuses: 'All statuses',
      allRoles: 'All positions',
      filterStatus: 'Status filter',
      filterRole: 'Position filter',
      taskDate: 'Task date',
      createdAt: 'Created at',
      noTasks: 'No tasks match this filter.',
      offlineDays: 'Offline days',
      remoteDays: 'Remote days',
      makeupDays: 'Makeup days',
      leaveDays: 'Leave days',
      unpaidDays: 'Unpaid days',
      unpaidNotice: 'Note: Unauthorized absence or working without submitting a task report is counted as unpaid.',
      requiredWorkdays: 'Required days',
      totalCreditedWorkDays: 'Total credited days'
    }
  }[language] || {};

  const dayMetricMeta = {
    offlineDays: { label: dashboardLabels.offlineDays, className: 'bg-mint/25 text-teal-900 border-teal-200' },
    remoteDays: { label: dashboardLabels.remoteDays, className: 'bg-brand/15 text-brand border-brand/20' },
    makeupDays: { label: dashboardLabels.makeupDays, className: 'bg-slate-200 text-slate-800 border-slate-300' },
    leaveDays: { label: dashboardLabels.leaveDays, className: 'bg-amber-100 text-amber-900 border-amber-200' },
    unpaidDays: { label: dashboardLabels.unpaidDays, className: 'bg-red-100 text-red-800 border-red-200' },
    requiredWorkdays: { label: dashboardLabels.requiredWorkdays, className: 'bg-sky-100 text-sky-900 border-sky-200' },
    totalCreditedWorkDays: { label: dashboardLabels.totalCreditedWorkDays, className: 'bg-coral/10 text-coral border-coral/20' }
  };
  const calculationText = {
    vi: {
      offlineDays: 'Tính các ngày đi làm tại văn phòng có chấm công hợp lệ.',
      remoteDays: 'Tính các ngày làm remote đã được duyệt và có ghi nhận trên lịch.',
      makeupDays: 'Tính ca làm bù cuối tuần đã được duyệt: ca sáng/chiều = 0.5 ngày, cả ngày = 1 ngày.',
      totalCreditedWorkDays: 'Tổng ngày công = offline + remote + làm bù đã duyệt. Ngày đi làm nhưng không ghi báo cáo đầu việc sẽ bị loại khỏi ngày công tính lương.',
      requiredWorkdays: 'Ngày cần làm = Thứ 2 đến Thứ 6, trừ ngày lễ được duyệt và nghỉ phép có lương, cộng thêm làm bù đã duyệt.',
      leaveDays: 'Chỉ tính đơn Nghỉ phép có lương đã được duyệt. Nghỉ nửa ca tính 0.5 ngày, nghỉ cả ngày tính 1 ngày.',
      unpaidDays: 'Tính ngày/ca không lương khi tự ý nghỉ trong ngày cần làm hoặc làm bù đã duyệt, hoặc có đi làm nhưng không ghi báo cáo đầu việc. Thứ 7/CN thường không bị tính nếu không có làm bù.'
    },
    en: {
      offlineDays: 'Counts valid office working days.',
      remoteDays: 'Counts approved remote working days shown on the calendar.',
      makeupDays: 'Counts approved weekend makeup work: morning/afternoon = 0.5 day, full day = 1 day.',
      totalCreditedWorkDays: 'Total credited days = office + remote + approved makeup. Workdays without task reports are excluded from payroll credit.',
      requiredWorkdays: 'Required days = Monday to Friday, excluding approved holidays and paid leave, plus approved makeup work.',
      leaveDays: 'Counts approved paid leave only. Half-day leave is 0.5 day, full-day leave is 1 day.',
      unpaidDays: 'Counts unpaid day/shift for unauthorized absence on required workdays or approved makeup days, or working without submitting a task report. Normal weekends are not counted without makeup work.'
    }
  }[language] || {};

  function detailText(key) {
    const dates = data?.monthlyStats?.details?.[key] || [];
    const empty = language === 'vi' ? 'Chưa có ngày nào trong tháng này.' : 'No dates in this month.';
    const dateText = dates.length ? dates.join(', ') : empty;
    return `${calculationText[key] || ''}\n${dateText}`;
  }

  function StatWithTooltip({ label, value, tone, detailKey }) {
    return (
      <button type="button" onClick={() => setSelectedDayMetric(detailKey)} className="group relative block w-full text-left">
        <Stat label={label} value={value} tone={tone} />
        <div className="pointer-events-none absolute left-3 right-3 top-full z-30 mt-2 rounded-md border border-line bg-white p-3 text-xs text-slate-600 opacity-0 shadow-soft transition group-hover:opacity-100">
          <p className="mb-1 font-semibold text-ink">{label}</p>
          <p className="max-h-28 whitespace-pre-line overflow-y-auto leading-5">{detailText(detailKey)}</p>
        </div>
      </button>
    );
  }

  function monthDays() {
    const [year, monthNumber] = month.split('-').map(Number);
    const first = new Date(year, monthNumber - 1, 1);
    const start = new Date(first);
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function dayTypes(key) {
    const details = data?.monthlyStats?.details || {};
    return Object.keys(dayMetricMeta).filter((metric) => (details[metric] || []).includes(key));
  }

  function WorkCalendar() {
    if (!selectedDayMetric) return null;
    const [year, monthNumber] = month.split('-').map(Number);
    return (
      <Card className="mt-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold">{dashboardLabels.workCalendar}</h2>
            <p className="mt-1 text-sm text-slate-500">{dashboardLabels.selectedType}: {dayMetricMeta[selectedDayMetric]?.label}</p>
          </div>
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-semibold text-ink">{dashboardLabels.legend}</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(dayMetricMeta).map(([key, meta]) => (
                <span key={key} className={`rounded-md border px-2 py-1 text-xs font-semibold ${meta.className}`}>{meta.label}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
          {(language === 'vi' ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map((day) => <div key={day} className="py-2">{day}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {monthDays().map((date) => {
            const key = dateKey(date);
            const types = dayTypes(key);
            const primary = types.includes(selectedDayMetric) ? selectedDayMetric : types[0];
            const inMonth = date.getFullYear() === year && date.getMonth() === monthNumber - 1;
            return (
              <div key={key} className={`min-h-20 rounded-md border p-2 text-xs ${inMonth ? 'bg-white' : 'bg-slate-50 text-slate-300'} ${primary ? dayMetricMeta[primary].className : 'border-line'}`}>
                <div className="font-semibold">{date.getDate()}</div>
                <div className="mt-2 space-y-1 text-left">
                  {types.slice(0, 2).map((type) => <p key={type} className="truncate">{dayMetricMeta[type].label}</p>)}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    );
  }

  const taskRoles = ['all', ...new Set((data?.tasks || []).map((task) => task.roleType).filter(Boolean))];
  const filteredRecentTasks = (data?.tasks || []).filter((task) => {
    const statusMatch = taskStatusFilter === 'all' || task.status === taskStatusFilter;
    const roleMatch = taskRoleFilter === 'all' || task.roleType === taskRoleFilter;
    return statusMatch && roleMatch;
  });

  function formatDateTime(value) {
    if (!value) return '-';
    return new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(value));
  }

  if (!isAdmin) {
    return (
      <>
        <PageHeader title={t('myPerformance')} eyebrow={t('employeeView')} />
        <div className="grid gap-4 md:grid-cols-4">
          <StatWithTooltip label={t('offlineDays')} value={data.monthlyStats?.offlineDays || 0} detailKey="offlineDays" />
          <StatWithTooltip label={t('remoteDays')} value={data.monthlyStats?.remoteDays || 0} tone="mint" detailKey="remoteDays" />
          <StatWithTooltip label={t('makeupDays')} value={data.monthlyStats?.makeupDays || 0} tone="slate" detailKey="makeupDays" />
          <StatWithTooltip label={t('totalCreditedWorkDays')} value={data.monthlyStats?.totalCreditedWorkDays || 0} tone="coral" detailKey="totalCreditedWorkDays" />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <StatWithTooltip label={t('requiredWorkdays')} value={data.monthlyStats?.requiredWorkdays || 0} detailKey="requiredWorkdays" />
          <StatWithTooltip label={t('leaveDays')} value={data.monthlyStats?.leaveDays || 0} tone="slate" detailKey="leaveDays" />
          <StatWithTooltip label={dashboardLabels.unpaidDays} value={data.monthlyStats?.unpaidDays || 0} tone="coral" detailKey="unpaidDays" />
          <Stat label={t('remainingAnnualLeave')} value={data.leaveBalance?.remainingAnnualLeaveDays ?? 0} tone="coral" />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <Stat label={t('activeTasks')} value={data.tasks?.filter((task) => task.status !== 'completed').length || 0} tone="mint" />
        </div>
        <WorkCalendar />
        <Card className="mt-6 border-brand/20 bg-brand/5">
          <p className="text-sm font-medium text-slate-700">{t('attendanceNotice')}</p>
          <p className="mt-2 text-sm font-semibold text-coral">{dashboardLabels.unpaidNotice}</p>
        </Card>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-4 text-lg font-semibold">{t('currentMonthKpi')}</h2>
            <div className="max-h-80 space-y-4 overflow-y-auto pr-2">
              {data.kpis?.map((kpi) => (
                <div key={kpi._id || kpi.metric}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{kpi.metric}</span>
                    <span>{kpi.actual} / {kpi.targetValue}</span>
                  </div>
                  <ProgressBar value={kpi.progress} />
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <h2 className="text-lg font-semibold">{t('recentTasks')}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-500">{dashboardLabels.filterStatus}</span>
                  <select value={taskStatusFilter} onChange={(event) => setTaskStatusFilter(event.target.value)} className="focus-ring w-full rounded-md border border-line bg-white px-3 py-2 text-sm">
                    <option value="all">{dashboardLabels.allStatuses}</option>
                    <option value="todo">Todo</option>
                    <option value="in_progress">In progress</option>
                    <option value="blocked">Blocked</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-500">{dashboardLabels.filterRole}</span>
                  <select value={taskRoleFilter} onChange={(event) => setTaskRoleFilter(event.target.value)} className="focus-ring w-full rounded-md border border-line bg-white px-3 py-2 text-sm">
                    {taskRoles.map((role) => <option key={role} value={role}>{role === 'all' ? dashboardLabels.allRoles : role}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <div className="max-h-80 divide-y divide-line overflow-y-auto pr-2">
              {!filteredRecentTasks.length && <p className="py-8 text-center text-sm text-slate-500">{dashboardLabels.noTasks}</p>}
              {filteredRecentTasks.map((task) => (
                <div className="py-3" key={task._id}>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium">{task.title}</p>
                      <p className="text-sm text-slate-500">{task.roleType} - {task.status}</p>
                    </div>
                    <div className="shrink-0 text-xs text-slate-500 sm:text-right">
                      <p>{dashboardLabels.taskDate}: {formatDateTime(task.taskDate)}</p>
                      <p>{dashboardLabels.createdAt}: {formatDateTime(task.createdAt)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('teamAnalytics')} eyebrow={t('managerView')} />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Employees" value={data.totals?.employees || 0} />
        <Stat label="Tasks" value={data.totals?.tasks || 0} tone="slate" />
        <Stat label="Completed" value={data.totals?.completedTasks || 0} tone="mint" />
        <Stat label="Avg KPI" value={`${data.totals?.averageKpi || 0}%`} tone="coral" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Target vs Actual</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="target" fill="#176B87" />
                <Bar dataKey="actual" fill="#64CCC5" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Leaderboard</h2>
          <div className="space-y-3">
            {data.leaderboard?.map((row, index) => (
              <div key={row.employee._id} className="flex items-center justify-between rounded-md border border-line px-3 py-2">
                <div>
                  <p className="font-medium">{index + 1}. {row.employee.name}</p>
                  <p className="text-sm text-slate-500">{row.completedTasks} completed tasks</p>
                </div>
                <span className="font-semibold text-brand">{row.score}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-6">
        <h2 className="mb-4 text-lg font-semibold">Attendance Overview</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Employee</th><th>Role</th><th>Working</th><th>Late</th><th>Early Leave</th><th>Absent</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.attendanceSummary?.map((row) => (
                <tr key={row.employee._id}><td className="py-3 font-medium">{row.employee.name}</td><td>{row.employee.role}</td><td>{row.workingDays}</td><td>{row.lateDays}</td><td>{row.earlyLeaveDays}</td><td>{row.absentDays}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}


