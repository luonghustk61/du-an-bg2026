import React from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Button, Card, Input, PageHeader, Select, Textarea } from '../components/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

const blankForm = {
  employee: '',
  type: 'paid',
  startDate: '',
  endDate: '',
  leaveShift: 'full',
  reason: '',
  overrideByAdmin: false,
  overrideReason: ''
};

const typeLabels = {
  sick: { vi: 'Nghỉ ốm', en: 'Sick leave' },
  personal: { vi: 'Việc cá nhân', en: 'Personal leave' },
  paid: { vi: 'Nghỉ phép có lương', en: 'Paid leave' },
  unpaid: { vi: 'Nghỉ không lương - không làm việc, trừ ngày công', en: 'Unpaid non-working leave - deduct paid workday' },
  remote: { vi: 'Xin làm remote', en: 'Remote work' },
  emergency_personal: { vi: 'Nghỉ đột xuất việc cá nhân', en: 'Emergency personal leave' }
};

const shiftLabels = {
  morning: { vi: 'Nghỉ ca sáng (09:00 - 13:00)', en: 'Morning leave (09:00 - 13:00)' },
  afternoon: { vi: 'Nghỉ ca chiều (13:00 - 17:00)', en: 'Afternoon leave (13:00 - 17:00)' },
  full: { vi: 'Nghỉ cả ngày', en: 'Full-day leave' }
};

export default function Leaves() {
  const { isAdmin } = useAuth();
  const { language } = useLanguage();
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');

  async function load() {
    const [leaveRes, employeeRes] = await Promise.all([
      api.get('/leaves'),
      isAdmin ? api.get('/employees') : Promise.resolve({ data: [] })
    ]);
    setLeaves(leaveRes.data);
    setEmployees(employeeRes.data);
  }

  useEffect(() => { load(); }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post('/leaves', form);
      setForm(blankForm);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit request');
    }
  }

  async function review(id, status) {
    await api.patch(`/leaves/${id}/review`, { status });
    await load();
  }

  const isVi = language === 'vi';

  return (
    <>
      <PageHeader title={isVi ? '\u0110\u01a1n ngh\u1ec9 ph\u00e9p & Remote' : 'Leave & Remote Requests'} eyebrow={isVi ? 'Duy\u1ec7t ngh\u1ec9 ph\u00e9p / remote' : 'Approval workflow'} />
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card className="border-brand/20 bg-brand/5">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ShieldAlert size={16} />{isVi ? 'Quy t\u1eafc xin remote' : 'Remote request rule'}</h2>
          <p className="text-sm text-slate-600">
            {isVi
              ? 'Xin l\u00e0m remote ph\u1ea3i \u0111\u0103ng k\u00fd tr\u01b0\u1edbc \u00edt nh\u1ea5t 24 ti\u1ebfng so v\u1edbi ng\u00e0y b\u1eaft \u0111\u1ea7u. N\u1ebfu \u0111\u0103ng k\u00fd mu\u1ed9n, nh\u00e2n vi\u00ean kh\u00f4ng g\u1eedi \u0111\u01b0\u1ee3c v\u00e0 c\u1ea7n admin m\u1edf ngo\u1ea1i l\u1ec7.'
              : 'Remote work must be requested at least 24 hours before the start date. Late employee requests are blocked unless admin grants an exception.'}
          </p>
        </Card>
        <Card className="border-coral/20 bg-coral/5">
          <h2 className="mb-2 text-sm font-semibold text-ink">{isVi ? 'Tr\u01b0\u1eddng h\u1ee3p hy h\u1eefu' : 'Emergency exception'}</h2>
          <p className="text-sm text-slate-600">
            {isVi
              ? 'Admin c\u00f3 quy\u1ec1n m\u1edf ngo\u1ea1i l\u1ec7 cho \u0111\u0103ng k\u00fd remote mu\u1ed9n ho\u1eb7c ngh\u1ec9 \u0111\u1ed9t xu\u1ea5t do vi\u1ec7c c\u00e1 nh\u00e2n sau khi xem x\u00e9t t\u00ecnh hu\u1ed1ng.'
              : 'Admin may grant exceptions for late remote requests or emergency personal leave after reviewing the situation.'}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card>
          <form onSubmit={submit} className="space-y-4">
            {isAdmin && (
              <Select label={isVi ? 'Nh\u00e2n vi\u00ean' : 'Employee'} value={form.employee} onChange={(event) => setForm({ ...form, employee: event.target.value })}>
                <option value="">{isVi ? 'T\u1ea1o cho ch\u00ednh t\u00f4i' : 'Create for myself'}</option>
                {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} ({employee.role})</option>)}
              </Select>
            )}
            <Select label={isVi ? 'Lo\u1ea1i \u0111\u01a1n' : 'Request type'} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
              {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label[language]}</option>)}
            </Select>
            <Input label={isVi ? 'Ng\u00e0y b\u1eaft \u0111\u1ea7u' : 'Start Date'} type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} required />
            <Input label={isVi ? 'Ng\u00e0y k\u1ebft th\u00fac' : 'End Date'} type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} required />
            <Select label={isVi ? 'Ca ngh\u1ec9' : 'Leave shift'} value={form.leaveShift} onChange={(event) => setForm({ ...form, leaveShift: event.target.value })}>
              {Object.entries(shiftLabels).map(([value, label]) => <option key={value} value={value}>{label[language]}</option>)}
            </Select>
            <Textarea label={isVi ? 'L\u00fd do' : 'Reason'} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} required />

            {isAdmin && (
              <div className="rounded-md border border-line bg-slate-50 p-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input type="checkbox" checked={form.overrideByAdmin} onChange={(event) => setForm({ ...form, overrideByAdmin: event.target.checked })} />
                  {isVi ? 'Admin m\u1edf ngo\u1ea1i l\u1ec7 cho \u0111\u0103ng k\u00fd mu\u1ed9n/\u0111\u1ed9t xu\u1ea5t' : 'Admin exception for late/emergency request'}
                </label>
                {form.overrideByAdmin && (
                  <Input className="mt-3" label={isVi ? 'L\u00fd do ngo\u1ea1i l\u1ec7' : 'Exception reason'} value={form.overrideReason} onChange={(event) => setForm({ ...form, overrideReason: event.target.value })} />
                )}
              </div>
            )}

            {error && <p className="rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">{error}</p>}
            <Button>{isVi ? 'G\u1eedi \u0111\u01a1n' : 'Submit Request'}</Button>
          </form>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2">{isVi ? 'Nh\u00e2n vi\u00ean' : 'Employee'}</th>
                  <th>{isVi ? 'Lo\u1ea1i' : 'Type'}</th>
                  <th>{isVi ? 'Th\u1eddi gian' : 'Period'}</th>
                  <th>{isVi ? 'Ca ngh\u1ec9' : 'Shift'}</th>
                  <th>{isVi ? 'L\u00fd do' : 'Reason'}</th>
                  <th>{isVi ? 'Tr\u1ea1ng th\u00e1i' : 'Status'}</th>
                  <th>{isVi ? 'Ghi ch\u00fa' : 'Flags'}</th>
                  <th>{isVi ? 'H\u00e0nh \u0111\u1ed9ng' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {leaves.map((leave) => (
                  <tr key={leave._id}>
                    <td className="py-3 font-medium">{leave.employee?.name || 'Me'}</td>
                    <td>{typeLabels[leave.type]?.[language] || leave.type}</td>
                    <td>{new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</td>
                    <td>{shiftLabels[leave.leaveShift || 'full']?.[language] || leave.leaveShift}</td>
                    <td className="max-w-xs truncate">{leave.reason}</td>
                    <td><span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold capitalize">{leave.status}</span></td>
                    <td>
                      <div className="space-y-1">
                        {leave.isLateRequest && <span className="block rounded-md bg-coral/10 px-2 py-1 text-xs font-semibold text-coral">{isVi ? '\u0110\u0103ng k\u00fd mu\u1ed9n' : 'Late request'}</span>}
                        {leave.requiresAdminOverride && <span className="block rounded-md bg-brand/10 px-2 py-1 text-xs font-semibold text-brand">{isVi ? 'C\u1ea7n admin xem x\u00e9t' : 'Needs admin review'}</span>}
                        {leave.overrideByAdmin && <span className="block rounded-md bg-mint/20 px-2 py-1 text-xs font-semibold text-teal-800">{isVi ? 'Admin m\u1edf ngo\u1ea1i l\u1ec7' : 'Admin exception'}</span>}
                      </div>
                    </td>
                    <td>
                      {isAdmin && leave.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button className="h-7 px-2 py-1 text-xs" onClick={() => review(leave._id, 'approved')}><Check size={14} /></Button>
                          <Button variant="danger" className="h-7 px-2 py-1 text-xs" onClick={() => review(leave._id, 'rejected')}><X size={14} /></Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
