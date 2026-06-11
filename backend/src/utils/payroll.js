export function calculatePayroll({ baseSalary, actualWorkingDays, standardWorkingDays, kpiBonus }) {
  const denominator = standardWorkingDays > 0 ? standardWorkingDays : 22;
  const proratedSalary = Number(baseSalary || 0) * (Number(actualWorkingDays || 0) / denominator);
  const bonus = Number(kpiBonus || 0);

  return {
    baseSalary: Number(baseSalary || 0),
    actualWorkingDays: Number(actualWorkingDays || 0),
    standardWorkingDays: denominator,
    proratedSalary: Math.round(proratedSalary),
    kpiBonus: bonus,
    totalPay: Math.round(proratedSalary + bonus)
  };
}

