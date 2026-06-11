import React from 'react';
import { RefreshCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Button, Card, PageHeader, Stat } from '../components/UI.jsx';

export default function Payroll() {
  const [rows, setRows] = useState([]);
  const month = new Date().toISOString().slice(0, 7);

  async function load() {
    const { data } = await api.get(`/payroll/preview?month=${month}`);
    setRows(data);
  }

  useEffect(() => { load(); }, []);

  const total = rows.reduce((sum, row) => sum + row.totalPay, 0);

  return (
    <>
      <PageHeader title="Payroll Calculator" eyebrow="Salary prorate + KPI bonus" actions={<Button variant="secondary" onClick={load}><RefreshCcw size={16} />Refresh</Button>} />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Stat label="Employees" value={rows.length} />
        <Stat label="Payroll Total" value={total.toLocaleString()} tone="mint" />
        <Stat label="Month" value={month} tone="slate" />
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2">Employee</th><th>Role</th><th>Base</th><th>Actual Days</th><th>Standard</th><th>Prorated</th><th>KPI Bonus</th><th>Total Pay</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.employee._id}>
                  <td className="py-3 font-medium">{row.employee.name}</td>
                  <td>{row.employee.role}</td>
                  <td>{row.baseSalary.toLocaleString()}</td>
                  <td>{row.actualWorkingDays}</td>
                  <td>{row.standardWorkingDays}</td>
                  <td>{row.proratedSalary.toLocaleString()}</td>
                  <td>{row.kpiBonus.toLocaleString()}</td>
                  <td className="font-semibold text-brand">{row.totalPay.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
