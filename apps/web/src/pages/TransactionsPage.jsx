import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { api } from '../api/client';

export default function TransactionsPage() {
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);

  const [source, setSource] = useState('Monthly Salary');
  const [incomeAmt, setIncomeAmt] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [note, setNote] = useState('');

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data,
  });

  const { data: expensesData } = useQuery({
    queryKey: ['expenses', month],
    queryFn: async () => (await api.get(`/expenses?month=${month}`)).data,
  });

  const { data: incomesData } = useQuery({
    queryKey: ['incomes', month],
    queryFn: async () => (await api.get(`/incomes?month=${month}`)).data,
  });

  const addIncome = useMutation({
    mutationFn: (payload) => api.post('/incomes', payload),
    onSuccess: () => {
      setIncomeAmt('');
      queryClient.invalidateQueries({ queryKey: ['incomes'] });
      queryClient.invalidateQueries({ queryKey: ['summary'] });
    },
  });

  const addExpense = useMutation({
    mutationFn: (payload) => api.post('/expenses', payload),
    onSuccess: () => {
      setExpAmt('');
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['summary'] });
    },
  });

  const categories = categoriesData?.items || [];
  const activeCatId = categoryId || categories[0]?._id || '';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Transactions</h2>
        <p className="text-sm text-slate-400">Record income and expenses for {month}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Add Income */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!incomeAmt) return;
            addIncome.mutate({
              source,
              amount: toPaise(incomeAmt),
              date: new Date().toISOString(),
            });
          }}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-semibold text-white">Log Income / Salary</h3>
          <input
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white"
            placeholder="Source (e.g. Salary, Freelance)"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
          <input
            type="number"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white"
            placeholder="Amount (₹)"
            value={incomeAmt}
            onChange={(e) => setIncomeAmt(e.target.value)}
          />
          <button className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer">
            Add Income
          </button>
        </form>

        {/* Add Expense */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!expAmt || !activeCatId) return;
            addExpense.mutate({
              categoryId: activeCatId,
              amount: toPaise(expAmt),
              date: new Date().toISOString(),
              paymentMode,
              note,
            });
          }}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-semibold text-white">Log Expense</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white"
              placeholder="Amount (₹)"
              value={expAmt}
              onChange={(e) => setExpAmt(e.target.value)}
            />
            <select
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white"
              value={activeCatId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            >
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
            </select>
            <input
              className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white"
              placeholder="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button className="w-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer">
            Record Expense
          </button>
        </form>
      </div>

      {/* Ledger */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-4">Income Entries</h3>
          <div className="space-y-3">
            {(incomesData?.items || []).map((inc) => (
              <div key={inc._id} className="flex justify-between items-center py-2 border-b border-slate-800/80">
                <div>
                  <p className="text-sm font-medium text-white">{inc.source}</p>
                  <p className="text-xs text-slate-400">{new Date(inc.date).toLocaleDateString()}</p>
                </div>
                <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                  +{formatINR(inc.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-4">Expense Entries</h3>
          <div className="space-y-3">
            {(expensesData?.items || []).map((exp) => (
              <div key={exp._id} className="flex justify-between items-center py-2 border-b border-slate-800/80">
                <div>
                  <p className="text-sm font-medium text-white">{exp.note || exp.categoryId?.name || 'Expense'}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(exp.date).toLocaleDateString()} • {exp.paymentMode}
                  </p>
                </div>
                <span className="text-sm font-semibold text-rose-400 tabular-nums">
                  -{formatINR(exp.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}