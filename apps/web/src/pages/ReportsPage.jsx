import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { formatINR } from '@salary-mitra/shared';
import { api } from '../api/client';

export default function ReportsPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [downloading, setDownloading] = useState(false);

  const { data: summary } = useQuery({
    queryKey: ['report-summary', month],
    queryFn: async () => (await api.get(`/analytics/summary?month=${month}`)).data,
  });

  const { data: catBreakdown } = useQuery({
    queryKey: ['categories-breakdown', month],
    queryFn: async () => (await api.get(`/analytics/categories?month=${month}`)).data,
  });

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const res = await api.get(`/reports/${month}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `SalaryMitra-Statement-${month}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const items = catBreakdown?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Monthly Statements</h2>
          <p className="text-sm text-slate-400">Download PDF statements and review monthly cash-flow ratios</p>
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
            disabled={downloading}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm transition cursor-pointer"
          >
            <Download size={16} />
            {downloading ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total Income</p>
          <p className="text-2xl font-bold text-emerald-400 mt-2 tabular-nums">
            {formatINR(summary?.income ?? 0)}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total EMIs</p>
          <p className="text-2xl font-bold text-amber-400 mt-2 tabular-nums">
            {formatINR(summary?.emiTotal ?? 0)}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total Expenses</p>
          <p className="text-2xl font-bold text-rose-400 mt-2 tabular-nums">
            {formatINR(summary?.expenseTotal ?? 0)}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Net Savings</p>
          <p className="text-2xl font-bold text-sky-400 mt-2 tabular-nums">
            {formatINR(summary?.savings ?? 0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Savings Rate: {summary?.savingsRate ?? 0}%</p>
        </div>
      </div>

      {/* Statement Breakdown Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h3 className="font-semibold text-white">Category Statement ({month})</h3>
        </div>
        {items.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No expense entries recorded for {month}.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3 text-right">Amount Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {items.map((item) => (
                <tr key={item.categoryId || item.name}>
                  <td className="px-6 py-3.5 font-medium text-slate-200">{item.name}</td>
                  <td className="px-6 py-3.5 text-right font-semibold text-slate-100 tabular-nums">
                    {formatINR(item.spent ?? item.total ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}