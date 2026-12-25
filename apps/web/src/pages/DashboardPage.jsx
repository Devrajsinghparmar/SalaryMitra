import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CalendarClock,
  Download,
  Tag,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { formatINR, toPaise, toRupees, PAYMENT_MODES } from '@salary-mitra/shared';
import { api } from '../api/client';

const COLORS = ['#10b981', '#38bdf8', '#f59e0b', '#f43f5e', '#a78bfa', '#ec4899', '#14b8a6'];

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [activeModal, setActiveModal] = useState(null); // 'expense' | 'income' | 'topic' | null

  // Form states
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('');
  const [expNote, setExpNote] = useState('');
  const [expMode, setExpMode] = useState('UPI');

  const [incSource, setIncSource] = useState('Monthly Salary');
  const [incAmount, setIncAmount] = useState('');
  const [newTopic, setNewTopic] = useState('');

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['summary'] });
    queryClient.invalidateQueries({ queryKey: ['categories-breakdown'] });
    queryClient.invalidateQueries({ queryKey: ['trend'] });
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['emis'] });
  };

  // Queries
  const { data: summary } = useQuery({
    queryKey: ['summary', month],
    queryFn: async () => (await api.get(`/analytics/summary?month=${month}`)).data,
  });

  const { data: catBreakdown } = useQuery({
    queryKey: ['categories-breakdown', month],
    queryFn: async () => (await api.get(`/analytics/categories?month=${month}`)).data,
  });

  const { data: trendData } = useQuery({
    queryKey: ['trend'],
    queryFn: async () => (await api.get('/analytics/trend?months=6')).data,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data,
  });

  const { data: expensesData } = useQuery({
    queryKey: ['expenses', month],
    queryFn: async () => (await api.get('/expenses?limit=6')).data,
  });

  const { data: emisData } = useQuery({
    queryKey: ['emis'],
    queryFn: async () => (await api.get('/emis')).data,
  });

  // Mutations
  const addExpenseMutation = useMutation({
    mutationFn: (payload) => api.post('/expenses', payload),
    onSuccess: () => {
      setExpAmount('');
      setExpNote('');
      setActiveModal(null);
      invalidateAll();
    },
  });

  const addIncomeMutation = useMutation({
    mutationFn: (payload) => api.post('/incomes', payload),
    onSuccess: () => {
      setIncAmount('');
      setActiveModal(null);
      invalidateAll();
    },
  });

  const addTopicMutation = useMutation({
    mutationFn: (payload) => api.post('/categories', payload),
    onSuccess: () => {
      setNewTopic('');
      setActiveModal(null);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const payEmiMutation = useMutation({
    mutationFn: (emiId) => api.post(`/emis/${emiId}/pay`, { month }),
    onSuccess: invalidateAll,
  });

  const categories = categoriesData?.items || [];
  const selectedCategory = expCategory || categories[0]?._id || '';

  const handleDownloadPdf = async () => {
    const res = await api.get(`/reports/${month}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SalaryMitra-Statement-${month}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const trendChartData = (trendData?.months || []).map((m) => ({
    month: m.month,
    Income: toRupees(m.income),
    Expenses: toRupees(m.expenseTotal),
    Savings: toRupees(m.savings),
  }));

  const pieChartData = (catBreakdown?.items || []).map((c) => ({
    name: c.name,
    value: toRupees(c.spent),
  }));

  const savingsRate = Math.max(0, Math.min(100, summary?.savingsRate ?? 0));

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Overview</h2>
          <p className="text-sm text-slate-400">Track monthly cash flow, safe daily spend, and EMIs</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#0f1626] border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
          <button
            onClick={() => setActiveModal('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm shadow-lg shadow-emerald-500/15 transition cursor-pointer"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add Expense
          </button>
          <button
            onClick={() => setActiveModal('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f1626] hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-sm transition cursor-pointer"
          >
            <ArrowUpRight size={16} className="text-emerald-400" />
            Add Income
          </button>
          <button
            onClick={() => setActiveModal('topic')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f1626] hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-sm transition cursor-pointer"
          >
            <Tag size={15} className="text-violet-400" />
            Topic
          </button>
          <button
            onClick={handleDownloadPdf}
            title="Download PDF Statement"
            className="p-2 rounded-xl bg-[#0f1626] hover:bg-slate-800 border border-slate-800 text-slate-300 transition cursor-pointer"
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      {/* EMI Warning Banner */}
      {summary?.emiWarning && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          <AlertTriangle size={18} className="text-amber-400 shrink-0" />
          <span>
            Your EMI burden is <strong>{summary.emiRatio}%</strong> of your income (recommended limit is under 40%).
          </span>
        </div>
      )}

      {/* Hero Card + 3 Metric Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hero Net Savings Card */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0f1f2e] via-[#0d1626] to-[#0b101d] border border-emerald-500/20 p-6 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Net Available Savings
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300">
                {savingsRate}% Saved
              </span>
            </div>
            <p className="text-3xl sm:text-4xl font-extrabold text-white mt-3 tabular-nums tracking-tight">
              {formatINR(summary?.savings ?? 0)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              After {formatINR((summary?.expenseTotal ?? 0) + (summary?.emiTotal ?? 0))} in expenses & EMIs
            </p>
          </div>

          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Monthly Savings Goal Progress</span>
              <span className="text-slate-200 font-medium">{savingsRate}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${savingsRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right 3 Metric Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            icon={ArrowUpRight}
            iconBg="bg-emerald-500/15 text-emerald-400"
            title="Total Income"
            value={formatINR(summary?.income ?? 0)}
            sub="Credited this month"
          />
          <MetricCard
            icon={ShieldCheck}
            iconBg="bg-sky-500/15 text-sky-400"
            title="Safe Daily Limit"
            value={formatINR(summary?.safeDailyLimit ?? 0)}
            sub={`${summary?.daysLeft ?? 0} days remaining`}
          />
          <MetricCard
            icon={CalendarClock}
            iconBg="bg-amber-500/15 text-amber-400"
            title="Monthly EMIs"
            value={formatINR(summary?.emiTotal ?? 0)}
            sub={
              summary?.nextEmi
                ? `Next: ${summary.nextEmi.name} (Day ${summary.nextEmi.dueDay})`
                : 'All EMIs settled'
            }
          />
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0b101d] border border-slate-800/80 rounded-3xl p-6">
          <div className="mb-5">
            <h3 className="font-semibold text-white">6-Month Cash Flow</h3>
            <p className="text-xs text-slate-400">Comparison of income, spending, and net savings</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendChartData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Savings" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0b101d] border border-slate-800/80 rounded-3xl p-6">
          <div className="mb-5">
            <h3 className="font-semibold text-white">Spending Breakdown</h3>
            <p className="text-xs text-slate-400">Distribution by category for {month}</p>
          </div>
          <div className="h-72">
            {pieChartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-medium text-slate-300">No expenses logged yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click "Add Expense" above to see your category breakdown.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {pieChartData.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Feed: Recent Activity & EMIs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Expenses */}
        <div className="bg-[#0b101d] border border-slate-800/80 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recent Expenses</h3>
            <span className="text-xs text-slate-400">Latest 6 entries</span>
          </div>
          <div className="divide-y divide-slate-800/70">
            {(expensesData?.items || []).length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No expenses recorded yet.</p>
            )}
            {(expensesData?.items || []).map((exp) => (
              <div key={exp._id} className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                    <ArrowDownRight size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-100">
                      {exp.note || exp.categoryId?.name || 'Expense'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {exp.categoryId?.name} • {exp.paymentMode}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-rose-400 tabular-nums">
                  -{formatINR(exp.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly EMIs */}
        <div className="bg-[#0b101d] border border-slate-800/80 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Upcoming & Active EMIs</h3>
            <span className="text-xs text-slate-400">{month}</span>
          </div>
          <div className="divide-y divide-slate-800/70">
            {(emisData?.items || []).length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No active EMIs configured.</p>
            )}
            {(emisData?.items || []).map((emi) => (
              <div key={emi._id} className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-100">{emi.name}</p>
                  <p className="text-xs text-slate-400">
                    Due Day {emi.dueDay} • {formatINR(emi.amount)}
                  </p>
                </div>
                {emi.paidThisMonth ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
                    <CheckCircle2 size={13} /> Paid
                  </span>
                ) : (
                  <button
                    onClick={() => payEmiMutation.mutate(emi._id)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                  >
                    Mark Paid
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Quick-Action Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0f1626] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {activeModal === 'expense' && 'Log Quick Expense'}
                {activeModal === 'income' && 'Record Salary / Income'}
                {activeModal === 'topic' && 'Create Expense Topic'}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {activeModal === 'expense' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!expAmount || !selectedCategory) return;
                  addExpenseMutation.mutate({
                    categoryId: selectedCategory,
                    amount: toPaise(expAmount),
                    date: new Date().toISOString(),
                    note: expNote,
                    paymentMode: expMode,
                  });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    autoFocus
                    placeholder="0.00"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#060913] border border-slate-800 text-lg font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-slate-800 text-sm text-white"
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Mode</label>
                    <select
                      value={expMode}
                      onChange={(e) => setExpMode(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-slate-800 text-sm text-white"
                    >
                      {PAYMENT_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Note</label>
                  <input
                    type="text"
                    placeholder="e.g., Groceries, Fuel, Lunch"
                    value={expNote}
                    onChange={(e) => setExpNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-slate-800 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addExpenseMutation.isPending}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  {addExpenseMutation.isPending ? 'Saving...' : 'Save Expense'}
                </button>
              </form>
            )}

            {activeModal === 'income' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!incAmount) return;
                  addIncomeMutation.mutate({
                    source: incSource || 'Salary',
                    amount: toPaise(incAmount),
                    date: new Date().toISOString(),
                    recurring: true,
                  });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Income Source</label>
                  <input
                    type="text"
                    required
                    value={incSource}
                    onChange={(e) => setIncSource(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    autoFocus
                    placeholder="50000"
                    value={incAmount}
                    onChange={(e) => setIncAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#060913] border border-slate-800 text-lg font-bold text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addIncomeMutation.isPending}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  {addIncomeMutation.isPending ? 'Adding...' : 'Record Income'}
                </button>
              </form>
            )}

            {activeModal === 'topic' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTopic.trim()) return;
                  addTopicMutation.mutate({ name: newTopic.trim(), icon: 'layers' });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Topic Name</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g., Office Travel, Medical, Investments"
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-slate-800 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addTopicMutation.isPending}
                  className="w-full py-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  Create Topic
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon: Icon, iconBg, title, value, sub }) {
  return (
    <div className="bg-[#0b101d] border border-slate-800/80 rounded-3xl p-5 flex flex-col justify-between hover:border-slate-700/80 transition">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${iconBg}`}>
        <Icon size={20} />
      </div>
      <div className="mt-5">
        <p className="text-xs font-medium text-slate-400">{title}</p>
        <p className="text-xl font-bold text-white mt-1 tabular-nums">{value}</p>
        <p className="text-xs text-slate-500 mt-1">{sub}</p>
      </div>
    </div>
  );
}