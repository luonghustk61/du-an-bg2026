import React from 'react';
import { CalendarDays, Check, Filter, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { Button, Card, Input, PageHeader, Select, Textarea } from '../components/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

const statusLabels = {
  scheduled: 'canWork',
  present: 'present',
  late: 'late',
  early_leave: 'earlyLeave',
  partial: 'partial',
  absent: 'absent',
  remote: 'remote',
  leave: 'leave',
  holiday: 'holiday',
  weekend: 'weekend',
  excused: 'approved'
};

const statusTone = {
  present: 'bg-mint/20 text-teal-800',
  remote: 'bg-brand/10 text-brand',
  leave: 'bg-brand/10 text-brand',
  holiday: 'bg-slate-100 text-slate-600',
  weekend: 'bg-slate-100 text-slate-600',
  scheduled: 'bg-white text-slate-600 border border-line',
  late: 'bg-coral/10 text-coral',
  early_leave: 'bg-coral/10 text-coral',
  partial: 'bg-coral/10 text-coral',
  absent: 'bg-coral/10 text-coral'
};

const explanationTone = {
  not_required: 'bg-slate-100 text-slate-600',
  required: 'bg-coral/10 text-coral',
  submitted: 'bg-brand/10 text-brand',
  approved: 'bg-mint/20 text-teal-800',
  rejected: 'bg-coral/10 text-coral'
};

const explanationLabels = {
  not_required: 'notRequired',
  required: 'requiredStatus',
  submitted: 'submitted',
  approved: 'approved',
  rejected: 'rejected'
};

const workFormTone = {
  offline: 'bg-mint/20 text-teal-800',
  half_day: 'bg-amber-100 text-amber-800',
  remote: 'bg-brand/10 text-brand',
  leave_unrequested: 'bg-coral/10 text-coral',
  leave_requested: 'bg-slate-100 text-slate-700',
  legal_leave: 'bg-violet-100 text-violet-800',
  holiday: 'bg-slate-100 text-slate-600',
  weekend: 'bg-slate-100 text-slate-600',
  scheduled: 'bg-white text-slate-600 border border-line'
};

const localText = {
  vi: {
    workForm: 'Hình thức làm việc',
    offline: 'Offline',
    halfDay: 'Làm nửa công (4 tiếng / ca)',
    remote: 'Làm remote',
    leaveUnrequested: 'Nghỉ phép không xin',
    leaveRequested: 'Nghỉ phép có xin',
    legalLeave: 'Nghỉ phép theo pháp chế',
    scheduled: 'Chưa ghi nhận',
    workMode: 'Hình thức',
    officeOption: 'Offline',
    remoteOption: 'Remote',
    leaveOption: 'Nghỉ phép có xin',
    holidayOption: 'Ngày nghỉ',
    weekendOption: 'Cuối tuần',
    makeupOption: 'Làm bù',
    selectEmployee: 'Chọn nhân viên',
    workDate: 'Ngày làm',
    adminNote: 'Ghi chú admin',
    saveRecord: 'Lưu chấm công',
    lateGraceNote: 'Cho phép đến muộn tối đa 5 phút. Quá 5 phút sẽ bị tính là đi muộn và cần giải trình. Nếu đi muộn từ 1 tiếng trở lên theo ca làm sẽ bị trừ 0.5 ngày công; muộn từ 2 tiếng trở lên sẽ bị trừ cả ngày công.',
    unpaidWorkNote: 'Lưu ý: Tự ý nghỉ không đi làm hoặc đi làm mà không ghi báo cáo đầu việc sẽ bị tính là ngày không tính lương.',
    makeupShift: 'Ca làm bù',
    makeupMorning: 'Ca sáng 09:00-13:00 (0.5 ngày)',
    makeupAfternoon: 'Ca chiều 13:00-17:00 (0.5 ngày)',
    makeupFull: 'Cả ngày 09:00-17:00 (1 ngày)'
  },
  en: {
    workForm: 'Work arrangement',
    offline: 'Offline',
    halfDay: 'Half-day work (4 hours / shift)',
    remote: 'Remote work',
    leaveUnrequested: 'Leave without request',
    leaveRequested: 'Approved leave request',
    legalLeave: 'Statutory / policy leave',
    scheduled: 'Not recorded',
    workMode: 'Work arrangement',
    officeOption: 'Offline',
    remoteOption: 'Remote',
    leaveOption: 'Approved leave',
    holidayOption: 'Holiday',
    weekendOption: 'Weekend',
    makeupOption: 'Makeup work',
    selectEmployee: 'Select employee',
    workDate: 'Work date',
    adminNote: 'Admin note',
    saveRecord: 'Save record',
    lateGraceNote: 'Cho phép đến muộn tối đa 5 phút. Quá 5 phút sẽ bị tính là đi muộn và cần giải trình. Nếu đi muộn từ 1 tiếng trở lên theo ca làm sẽ bị trừ 0.5 ngày công; muộn từ 2 tiếng trở lên sẽ bị trừ cả ngày công.',
    unpaidWorkNote: 'Note: Unauthorized absence or working without submitting a task report is counted as unpaid.',
    makeupShift: 'Makeup shift',
    makeupMorning: 'Morning 09:00-13:00 (0.5 day)',
    makeupAfternoon: 'Afternoon 13:00-17:00 (0.5 day)',
    makeupFull: 'Full day 09:00-17:00 (1 day)'
  }
};

function toDateInput(date) {
  if (!date) return '';
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayName(dateKey, language) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'short' }).format(new Date(year, month - 1, day));
}

function formatLocalDate(date) {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function weekRange(weekValue) {
  if (!weekValue) return null;
  const [yearPart, weekPart] = weekValue.split('-W');
  const year = Number(yearPart);
  const week = Number(weekPart);
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - jan4Day + 1 + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { startDate: formatLocalDate(monday), endDate: formatLocalDate(sunday) };
}

function currentWeekValue() {
  const now = new Date();
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export default function Attendance() {
  const { isAdmin } = useAuth();
  const { language, t } = useLanguage();
  const l = localText[language] || localText.vi;
  const [mine, setMine] = useState([]);
  const [teamCalendars, setTeamCalendars] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [filterMode, setFilterMode] = useState('month');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [week, setWeek] = useState(currentWeekValue());
  const [range, setRange] = useState({ startDate: '', endDate: '' });
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [notes, setNotes] = useState({});
  const [editingNotes, setEditingNotes] = useState({});
  const [savedNotes, setSavedNotes] = useState({});
  const [makeupMessages, setMakeupMessages] = useState({});
  const [makeupShifts, setMakeupShifts] = useState({});
  const calendarRef = useRef(null);
  const [holidayForm, setHolidayForm] = useState({ date: '', name: '', type: 'company', isApproved: true });
  const [recordForm, setRecordForm] = useState({
    employee: '',
    workDate: new Date().toISOString().slice(0, 10),
    scheduleStart: '09:00',
    workMode: 'office',
    status: 'present',
    checkInAt: '',
    checkOutAt: '',
    adminNote: ''
  });

  const query = useMemo(() => {
    if (filterMode === 'week') {
      const value = weekRange(week);
      if (value) return `startDate=${value.startDate}&endDate=${value.endDate}`;
    }
    if (filterMode === 'range' && range.startDate && range.endDate) return `startDate=${range.startDate}&endDate=${range.endDate}`;
    return `year=${month.slice(0, 4)}&month=${month.slice(5, 7)}`;
  }, [filterMode, month, week, range]);

  async function load() {
    const [myRes, holidayRes, employeeRes, teamRes] = await Promise.all([
      api.get(`/attendance/me?${query}`),
      api.get(`/holidays?year=${month.slice(0, 4)}${filterMode === 'month' ? `&month=${month.slice(5, 7)}` : ''}`),
      isAdmin ? api.get('/employees') : Promise.resolve({ data: [] }),
      isAdmin ? api.get(`/attendance/team?${query}${selectedEmployee ? `&employee=${selectedEmployee}` : ''}`) : Promise.resolve({ data: [] })
    ]);
    setMine(myRes.data);
    setHolidays(holidayRes.data);
    setEmployees(employeeRes.data);
    setTeamCalendars(teamRes.data);
  }

  useEffect(() => { load(); }, [query, selectedEmployee]);

  async function saveExplanation(row, employeeId) {
    await api.post('/attendance/explanation', {
      employee: employeeId,
      workDate: row.workDate,
      explanation: notes[row.dateKey] ?? row.explanation
    });
    setEditingNotes({ ...editingNotes, [row.dateKey]: false });
    setSavedNotes({ ...savedNotes, [row.dateKey]: true });
    await load();
  }

  async function saveHoliday(event) {
    event.preventDefault();
    await api.post('/holidays', holidayForm);
    setHolidayForm({ date: '', name: '', type: 'company', isApproved: true });
    await load();
  }

  async function deleteHoliday(id) {
    await api.delete(`/holidays/${id}`);
    await load();
  }

  async function approveHoliday(id) {
    await api.patch(`/holidays/${id}`, { isApproved: true });
    await load();
  }

  async function reviewExplanation(row, status) {
    await api.patch(`/attendance/${row._id}/explanation-review`, { status });
    await load();
  }

  async function requestMakeup(row) {
    try {
      const { data } = await api.post('/attendance/makeup-request', { workDate: row.workDate, shiftType: makeupShifts[row.dateKey] || 'full' });
      setMakeupMessages({ ...makeupMessages, [row.dateKey]: data.message });
      await load();
    } catch (error) {
      setMakeupMessages({
        ...makeupMessages,
        [row.dateKey]: error.response?.data?.message || 'Dang ky lam bu qua muon. Khong chap nhan tinh luong.'
      });
      await load();
    }
  }

  function handleMonthView() {
    setFilterMode('month');
    setRange({ startDate: '', endDate: '' });
    load();
    setTimeout(() => calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function saveRecord(event) {
    event.preventDefault();
    await api.post('/attendance/record', recordForm);
    await load();
  }

  const rowsForTable = isAdmin && selectedEmployee
    ? teamCalendars.find((calendar) => calendar.employee._id === selectedEmployee)?.rows || []
    : mine;

  function rowClass(row) {
    if (['late', 'early_leave', 'partial', 'absent'].includes(row.status)) return 'border-l-4 border-coral bg-coral/5';
    if (row.status === 'holiday') return 'border-l-4 border-brand bg-brand/5';
    if (row.status === 'weekend') return 'border-l-4 border-slate-300 bg-slate-50';
    if (row.expectedWorkday) return 'border-l-4 border-mint bg-white';
    return 'border-l-4 border-transparent bg-white';
  }

  function workForm(row) {
    const leaveType = row.leaveType || row.leave?.type;
    const minutes = Number(row.totalWorkingMinutes || 0);
    if (row.status === 'holiday' || row.workMode === 'holiday') return { key: 'holiday', label: t('holiday') };
    if (row.status === 'weekend' || row.workMode === 'weekend') return { key: 'weekend', label: t('weekend') };
    if (row.workMode === 'remote' || leaveType === 'remote') return { key: 'remote', label: l.remote };
    if (row.workMode === 'leave' || leaveType) {
      if (['sick', 'paid'].includes(leaveType)) return { key: 'legal_leave', label: l.legalLeave };
      return { key: 'leave_requested', label: l.leaveRequested };
    }
    if (row.status === 'absent') return { key: 'leave_unrequested', label: l.leaveUnrequested };
    if (minutes > 0 && minutes <= 270) return { key: 'half_day', label: l.halfDay };
    if (['present', 'late', 'early_leave', 'partial'].includes(row.status) || row.workMode === 'office') return { key: 'offline', label: l.offline };
    return { key: 'scheduled', label: l.scheduled };
  }

  return (
    <>
      <div className="sticky top-16 z-20 -mx-4 mb-6 border-b border-line bg-surface/95 px-4 py-4 backdrop-blur md:-mx-6 md:px-6">
        <PageHeader
          title={t('attendanceCalendar')}
          eyebrow={t('attendanceEyebrow')}
          actions={
            <div className="flex flex-wrap items-end gap-2">
              <Select label={t('filterMode')} value={filterMode} onChange={(event) => setFilterMode(event.target.value)}>
                <option value="month">{t('monthView')}</option>
                <option value="week">{t('weekView')}</option>
                <option value="range">{t('rangeView')}</option>
              </Select>
              {filterMode === 'month' && <Input label={t('month')} type="month" value={month} onChange={(event) => setMonth(event.target.value)} />}
              {filterMode === 'week' && <Input label={t('week')} type="week" value={week} onChange={(event) => setWeek(event.target.value)} />}
              {filterMode === 'range' && (
                <>
                  <Input label={t('from')} type="date" value={range.startDate} onChange={(event) => setRange({ ...range, startDate: event.target.value })} />
                  <Input label={t('to')} type="date" value={range.endDate} onChange={(event) => setRange({ ...range, endDate: event.target.value })} />
                </>
              )}
              <Button variant="secondary" onClick={handleMonthView}><Filter size={16} />{t('monthView')}</Button>
            </div>
          }
        />
      </div>

      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <p className="text-sm font-semibold text-ink">{t('workTime')}</p>
            <p className="mt-1 text-sm text-slate-600">{t('workTimeNote')}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">{t('explanationRequired')}</p>
            <p className="mt-1 text-sm text-slate-600">{t('explanationNote')}</p>
            <p className="mt-1 text-sm text-coral">{l.lateGraceNote}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">{t('holidays')}</p>
            <p className="mt-1 text-sm text-slate-600">{t('holidayNote')}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">{t('makeupWork')}</p>
            <p className="mt-1 text-sm text-slate-600">{t('makeupRule')}</p>
            <p className="mt-1 text-sm text-coral">{l.unpaidWorkNote}</p>
          </div>
        </div>
      </Card>

      {isAdmin && (
        <div className="mb-6 grid gap-6 xl:grid-cols-2">
          <Card>
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><CalendarDays size={18} />{t('adminHolidaySetup')}</h2>
            <form onSubmit={saveHoliday} className="grid gap-4 md:grid-cols-[1fr_1.4fr_1fr_1fr_auto]">
              <Input label="Date" type="date" value={holidayForm.date} onChange={(event) => setHolidayForm({ ...holidayForm, date: event.target.value })} required />
              <Input label="Name" value={holidayForm.name} onChange={(event) => setHolidayForm({ ...holidayForm, name: event.target.value })} placeholder="VD: Quoc khanh 2/9" required />
              <Select label="Type" value={holidayForm.type} onChange={(event) => setHolidayForm({ ...holidayForm, type: event.target.value })}>
                <option value="public">Public</option><option value="company">Company</option><option value="custom">Custom</option>
              </Select>
              <Select label={t('holidayApproval')} value={holidayForm.isApproved ? 'approved' : 'pending'} onChange={(event) => setHolidayForm({ ...holidayForm, isApproved: event.target.value === 'approved' })}>
                <option value="approved">{t('approved')}</option><option value="pending">{t('pendingApproval')}</option>
              </Select>
              <Button className="self-end"><Plus size={16} />{t('add')}</Button>
            </form>
            <div className="mt-4 divide-y divide-line">
              {holidays.map((holiday) => (
                <div key={holiday._id} className="flex items-center justify-between py-2 text-sm">
                  <span><b>{toDateInput(holiday.date)}</b> - {holiday.name} {!holiday.isApproved && <em className="ml-2 text-coral">({t('pendingApproval')})</em>}</span>
                  <div className="flex gap-2">
                    {!holiday.isApproved && <Button className="px-2 py-1" onClick={() => approveHoliday(holiday._id)}><Check size={14} />{t('approve')}</Button>}
                    <Button variant="secondary" className="px-2 py-1" onClick={() => deleteHoliday(holiday._id)}><Trash2 size={14} /></Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-semibold">{t('adminAttendanceRecord')}</h2>
            <form onSubmit={saveRecord} className="grid gap-4 md:grid-cols-2">
              <Select label={t('employeeView')} value={recordForm.employee} onChange={(event) => setRecordForm({ ...recordForm, employee: event.target.value })} required>
                <option value="">{l.selectEmployee}</option>
                {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} ({employee.role})</option>)}
              </Select>
              <Input label={l.workDate} type="date" value={recordForm.workDate} onChange={(event) => setRecordForm({ ...recordForm, workDate: event.target.value })} required />
              <Select label="Shift" value={recordForm.scheduleStart} onChange={(event) => setRecordForm({ ...recordForm, scheduleStart: event.target.value })}>
                <option value="09:00">09:00-17:00</option><option value="08:30">08:30-16:30</option>
              </Select>
              <Select label={l.workMode} value={recordForm.workMode} onChange={(event) => setRecordForm({ ...recordForm, workMode: event.target.value })}>
                <option value="office">{l.officeOption}</option>
                <option value="remote">{l.remoteOption}</option>
                <option value="leave">{l.leaveOption}</option>
                <option value="holiday">{l.holidayOption}</option>
                <option value="weekend">{l.weekendOption}</option>
                <option value="makeup">{l.makeupOption}</option>
              </Select>
              <Select label={t('status')} value={recordForm.status} onChange={(event) => setRecordForm({ ...recordForm, status: event.target.value })}>
                <option value="present">{t('present')}</option><option value="late">{t('late')}</option><option value="early_leave">{t('earlyLeave')}</option><option value="absent">{t('absent')}</option><option value="remote">{t('remote')}</option><option value="leave">{t('leave')}</option>
              </Select>
              <Input label="Check in" type="datetime-local" value={recordForm.checkInAt} onChange={(event) => setRecordForm({ ...recordForm, checkInAt: event.target.value })} />
              <Input label="Check out" type="datetime-local" value={recordForm.checkOutAt} onChange={(event) => setRecordForm({ ...recordForm, checkOutAt: event.target.value })} />
              <Input label={l.adminNote} value={recordForm.adminNote} onChange={(event) => setRecordForm({ ...recordForm, adminNote: event.target.value })} />
              <Button className="md:col-span-2"><Save size={16} />{l.saveRecord}</Button>
            </form>
          </Card>
        </div>
      )}

      {isAdmin && (
        <Card className="mb-6">
          <Select label="View employee calendar" value={selectedEmployee} onChange={(event) => setSelectedEmployee(event.target.value)}>
            <option value="">My calendar</option>
            {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} ({employee.role})</option>)}
          </Select>
        </Card>
      )}

      <Card>
        <h2 ref={calendarRef} className="mb-4 scroll-mt-40 text-lg font-semibold">{t('monthlyWorkCalendar')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1900px] table-fixed text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="w-28 py-2">{t('date')}</th>
                <th className="w-20">{t('day')}</th>
                <th className="w-20">{t('required')}</th>
                <th className="w-24">{t('shift')}</th>
                <th className="w-52">{l.workForm}</th>
                <th className="w-24">{t('status')}</th>
                <th className="w-40">{t('time')}</th>
                <th className="w-28">{t('lateEarly')}</th>
                <th className="w-28">{t('holidayLeave')}</th>
                <th className="w-[390px]">{t('explanation')}</th>
                <th className="w-48 px-4">{t('explanationStatus')}</th>
                <th className="w-56">{t('makeupWork')}</th>
                <th className="w-36">{t('action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rowsForTable.map((row) => (
                <tr key={row.dateKey} className={rowClass(row)}>
                  <td className="py-3 font-medium">{row.dateKey}</td>
                  <td>{dayName(row.dateKey, language)}</td>
                  <td>{row.expectedWorkday ? t('yes') : t('no')}</td>
                  <td>{row.shiftLabel}</td>
                  <td>
                    {(() => {
                      const value = workForm(row);
                      return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${workFormTone[value.key] || workFormTone.scheduled}`}>{value.label}</span>;
                    })()}
                  </td>
                  <td><span className={`rounded-md px-2 py-1 text-xs font-semibold ${statusTone[row.status] || 'bg-slate-100 text-slate-600'}`}>{t(statusLabels[row.status]) || row.status}</span></td>
                  <td>{row.checkInAt ? new Date(row.checkInAt).toLocaleTimeString() : '-'} / {row.checkOutAt ? new Date(row.checkOutAt).toLocaleTimeString() : '-'}</td>
                  <td>{row.lateMinutes || 0}m / {row.earlyLeaveMinutes || 0}m</td>
                  <td>{row.holiday?.name || row.leave?.type || '-'}</td>
                  <td className="pr-6">
                    {row.requiresExplanation && (!row.explanation || editingNotes[row.dateKey]) ? (
                      <div className="max-w-[360px]">
                        <Textarea
                          label=""
                          value={notes[row.dateKey] ?? row.explanation ?? ''}
                          onChange={(event) => setNotes({ ...notes, [row.dateKey]: event.target.value })}
                          placeholder={t('enterExplanation')}
                        />
                      </div>
                    ) : (
                      <div className="flex max-w-[360px] items-center gap-2">
                        <span className="truncate text-slate-600">{row.explanation || '-'}</span>
                        {row.requiresExplanation && <button className="text-xs font-semibold text-brand" onClick={() => setEditingNotes({ ...editingNotes, [row.dateKey]: true })}>{t('edit')}</button>}
                      </div>
                    )}
                  </td>
                  <td className="px-4">
                    <span className={`rounded-md px-2 py-1 text-xs font-semibold ${explanationTone[row.explanationStatus] || explanationTone.not_required}`}>
                      {t(explanationLabels[row.explanationStatus] || 'notRequired')}
                    </span>
                    {isAdmin && row._id && row.explanationStatus === 'submitted' && (
                      <div className="mt-2 flex gap-2">
                        <Button className="px-2 py-1" onClick={() => reviewExplanation(row, 'approved')}>{t('approve')}</Button>
                        <Button variant="danger" className="px-2 py-1" onClick={() => reviewExplanation(row, 'rejected')}>{t('rejected')}</Button>
                      </div>
                    )}
                  </td>
                  <td className="pr-4">
                    {row.status === 'weekend' ? (
                      <div className="space-y-1">
                        {row.makeupRequest?.status && row.makeupRequest.status !== 'none' ? (
                          <div className="space-y-1">
                            <span className={`rounded-md px-2 py-1 text-xs font-semibold ${row.makeupRequest.status === 'late' ? 'bg-coral/10 text-coral' : 'bg-brand/10 text-brand'}`}>
                              {t(`makeup${row.makeupRequest.status.charAt(0).toUpperCase()}${row.makeupRequest.status.slice(1)}`)}
                            </span>
                            {row.makeupRequest.shiftType && <p className="text-xs text-slate-500">{row.shiftLabel} - {row.makeupRequest.workdayCredit || row.workdayCredit || 0} ngày</p>}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <Select label={l.makeupShift} value={makeupShifts[row.dateKey] || 'full'} onChange={(event) => setMakeupShifts({ ...makeupShifts, [row.dateKey]: event.target.value })}>
                              <option value="morning">{l.makeupMorning}</option>
                              <option value="afternoon">{l.makeupAfternoon}</option>
                              <option value="full">{l.makeupFull}</option>
                            </Select>
                            <Button className="h-8 whitespace-nowrap px-2.5 py-1 text-xs" onClick={() => requestMakeup(row)}>{t('requestMakeup')}</Button>
                          </div>
                        )}
                        {makeupMessages[row.dateKey] && <p className="text-xs text-coral">{makeupMessages[row.dateKey]}</p>}
                        {row.makeupRequest?.message && <p className="text-xs text-slate-500">{row.makeupRequest.message}</p>}
                      </div>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="pr-3">
                    {row.requiresExplanation && (!row.explanation || editingNotes[row.dateKey]) ? (
                      <Button className="h-8 whitespace-nowrap px-2.5 py-1 text-xs" onClick={() => saveExplanation(row, selectedEmployee || row.employee)}><Check size={12} />{t('save')}</Button>
                    ) : row.requiresExplanation && savedNotes[row.dateKey] ? (
                      <span className="text-xs font-semibold text-brand">{t('saved')}</span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

