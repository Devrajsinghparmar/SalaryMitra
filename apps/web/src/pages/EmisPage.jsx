import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatINR } from '@salary-mitra/shared';
import { api } from '../api/client';

export default function ReportsPage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const { data: summary } = useQuery({
    queryKey: ['report-summary', month],
    queryFn: async () => (await api.get(`/analytics/summary?month=${month}`)).data,
  });

  const handleDownloadPdf = async () => {
    const res = await api.get(`/reports/monthly/pdf?month=${month}`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SalaryMitra-Statement-${month}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Monthly Statements</h2>
          <p className="text-sm text-slate-400">Download PDF statements and review monthly savings ratios</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white"
          />
          <button
            onClick={handleDownloadPdf}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm transition cursor-pointer"
          >
            Download PDF
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase">Total Income</p>
          <p className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">{formatINR(summary?.income ?? 0)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase">Total EMIs</p>
          <p className="text-xl font-bold text-amber-400 mt-1 tabular-nums">{formatINR(summary?.emiTotal ?? 0)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase">Expenses</p>
          <p className="text-xl font-bold text-rose-400 mt-1 tabular-nums">{formatINR(summary?.expenseTotal ?? 0)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase">Net Savings</p>
          <p className="text-xl font-bold text-sky-400 mt-1 tabular-nums">{formatINR(summary?.savings ?? 0)}</p>
        </div>
      </div>
    </div>
  );
}