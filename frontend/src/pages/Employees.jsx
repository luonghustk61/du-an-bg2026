import React from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Button, Card, Input, PageHeader, Select } from '../components/UI.jsx';

const workTypes = ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer'];
const roleOptions = ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer', 'Admin'];
const blank = {
  name: '',
  email: '',
  role: 'Editor',
  positionTitle: '',
  assignedWorkTypes: ['Editor'],
  employmentType: 'fulltime',
  parttimeShift: 'none',
  joinDate: '',
  baseSalary: '',
  password: 'Password123!'
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);

  async function load() {
    const { data } = await api.get('/employees');
    setEmployees(data);
  }

  useEffect(() => { load(); }, []);

  function toggleWorkType(type) {
    const current = form.assignedWorkTypes || [];
    setForm({
      ...form,
      assignedWorkTypes: current.includes(type) ? current.filter((item) => item !== type) : [...current, type]
    });
  }

  async function submit(event) {
    event.preventDefault();
    const payload = { ...form, baseSalary: Number(form.baseSalary), positionTitle: form.positionTitle || form.assignedWorkTypes.join('/') };
    if (editingId) {
      await api.patch(`/employees/${editingId}`, payload);
    } else {
      await api.post('/employees', payload);
    }
    setEditingId(null);
    setForm(blank);
    await load();
  }

  function edit(employee) {
    setEditingId(employee._id);
    setForm({
      name: employee.name,
      email: employee.email,
      role: employee.role,
      positionTitle: employee.positionTitle || employee.role,
      assignedWorkTypes: employee.assignedWorkTypes?.length ? employee.assignedWorkTypes : [employee.role],
      employmentType: employee.employmentType || 'fulltime',
      parttimeShift: employee.parttimeShift || 'none',
      joinDate: new Date(employee.joinDate).toISOString().slice(0, 10),
      baseSalary: employee.baseSalary,
      password: 'Password123!'
    });
  }

  async function remove(id) {
    await api.delete(`/employees/${id}?hard=true`);
    await load();
  }

  return (
    <>
      <PageHeader title="Quản lý nhân viên / Employee Management" eyebrow="Tạo, sửa, xóa account và phân công vị trí" />
      <div className="grid gap-6 xl:grid-cols-[460px_1fr]">
        <Card>
          <form onSubmit={submit} className="space-y-4">
            <Input label="Tên / Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            <Select label="Quyền chính / Main role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              {roleOptions.map((role) => <option key={role}>{role}</option>)}
            </Select>
            <Input label="Vị trí hiển thị / Display position" value={form.positionTitle} onChange={(event) => setForm({ ...form, positionTitle: event.target.value })} placeholder="Editor/Content Writer, Seller, Support..." />
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Công việc được giao / Assigned work types</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {workTypes.map((type) => (
                  <label key={type} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm">
                    <input type="checkbox" checked={form.assignedWorkTypes?.includes(type)} onChange={() => toggleWorkType(type)} />
                    {type}
                  </label>
                ))}
              </div>
            </div>
            <Select label="Loại ca / Employment type" value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })}>
              <option value="fulltime">Fulltime</option>
              <option value="parttime">Parttime</option>
            </Select>
            {form.employmentType === 'parttime' && (
              <Select label="Ca parttime / Parttime shift" value={form.parttimeShift} onChange={(event) => setForm({ ...form, parttimeShift: event.target.value })}>
                <option value="morning">Ca sáng / Morning</option>
                <option value="afternoon">Ca chiều / Afternoon</option>
              </Select>
            )}
            <Input label="Ngày vào / Join Date" type="date" value={form.joinDate} onChange={(event) => setForm({ ...form, joinDate: event.target.value })} required />
            <Input label="Lương cơ bản / Base Salary" type="number" value={form.baseSalary} onChange={(event) => setForm({ ...form, baseSalary: event.target.value })} required />
            {!editingId && <Input label="Mật khẩu ban đầu / Initial Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />}
            <Button>{editingId ? <Save size={16} /> : <Plus size={16} />}{editingId ? 'Lưu account / Save' : 'Tạo account / Create'}</Button>
          </form>
        </Card>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="text-slate-500"><tr><th className="py-2">Tên / Name</th><th>Email</th><th>Vị trí / Position</th><th>Công việc / Work types</th><th>Loại ca / Type</th><th>Lương / Salary</th><th>Trạng thái / Status</th><th>Hành động / Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {employees.map((employee) => (
                  <tr key={employee._id}>
                    <td className="py-3 font-medium">{employee.name}</td>
                    <td>{employee.email}</td>
                    <td>{employee.positionTitle || employee.role}</td>
                    <td>{employee.assignedWorkTypes?.join(', ') || employee.role}</td>
                    <td>{employee.employmentType}{employee.parttimeShift !== 'none' ? ` - ${employee.parttimeShift}` : ''}</td>
                    <td>{employee.baseSalary.toLocaleString()}</td>
                    <td className="capitalize">{employee.status}</td>
                    <td><div className="flex gap-2"><Button className="h-7 px-2 py-1 text-xs" onClick={() => edit(employee)}>Edit</Button><Button variant="danger" className="h-7 px-2 py-1 text-xs" onClick={() => remove(employee._id)}><Trash2 size={14} /></Button></div></td>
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
