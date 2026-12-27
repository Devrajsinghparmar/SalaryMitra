import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Flag, Plus, Trash2, Sparkles } from 'lucide-react';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { api } from '../api/client';

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [addAmounts, setAddAmounts] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => (await api.get('/goals')).data,
  });

  const createGoal = useMutation({
    mutationFn: (payload) => api.post('/goals', payload),
    onSuccess: () => {
      setName('');
      setTarget('');
      setDeadline('');
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });

  const contribute = useMutation({
    mutationFn: ({ id, amount }) => api.post(`/goals/${id}/contribute`, { amount }),
    onSuccess: (_res, vars) => {
      setAddAmounts((prev) => ({ ...prev, [vars.id]: '' }));
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });

  const deleteGoal = useMutation({
    mutationFn: (id) => api.delete(`/goals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim() || !target || Number(target) <= 0) return;
    createGoal.mutate({
      name: name.trim(),
      targetAmount: toPaise(target),
      deadline: deadline || null,
    });
  };

  const goals = data?.items || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Flag size={18} />
            </span>
            2027 Savings Goals
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Set targets for your emergency fund, big purchases, or tax reserves and track progress.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium self-start">
          <Sparkles size={12} /> {goals.length} active {goals.length === 1 ? 'goal' : 'goals'}
        </span>
      </div>

      {/* Create Goal Form */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0b101d] border border-slate-800 rounded-2xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
          Create a New Goal
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Goal name (e.g., Emergency Fund)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="md:col-span-2 bg-[#060913] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="Target amount (₹)"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="bg-[#060913] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="bg-[#060913] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={createGoal.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          {createGoal.isPending ? 'Creating...' : 'Create Goal'}
        </button>
      </form>

      {/* Goals Grid */}
      {isLoading ? (
        <div className="bg-[#0b101d] border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
          Loading goals...
        </div>
      ) : goals.length === 0 ? (
        <div className="bg-[#0b101d] border border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <Flag size={28} className="mx-auto text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No savings goals yet</p>
          <p className="text-xs text-slate-500">
            Create your first 2027 target above to start tracking contributions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
            return (
              <div
                key={g._id}
                className="bg-[#0b101d] border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">{g.name}</h3>
                    {g.deadline && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        Target date: {new Date(g.deadline).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold tabular-nums">
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteGoal.mutate(g._id)}
                      title="Delete goal"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-[#060913] overflow-hidden border border-slate-800/80">
                    <div
                      className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 tabular-nums">
                    <span className="text-white font-semibold">{formatINR(g.savedAmount)}</span>{' '}
                    saved of {formatINR(g.targetAmount)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Add amount (₹)"
                    value={addAmounts[g._id] || ''}
                    onChange={(e) =>
                      setAddAmounts((prev) => ({ ...prev, [g._id]: e.target.value }))
                    }
                    className="flex-1 bg-[#060913] border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={contribute.isPending}
                    onClick={() => {
                      const val = Number(addAmounts[g._id]);
                      if (!val || val <= 0) return;
                      contribute.mutate({ id: g._id, amount: toPaise(val) });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition cursor-pointer"
                  >
                    <Plus size={15} strokeWidth={2.5} />
                    Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}