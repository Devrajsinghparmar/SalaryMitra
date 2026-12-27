import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { Theme } from '../../constants/theme';

const PAYMENT_MODES = ['UPI', 'CARD', 'CASH', 'NETBANKING'];

export default function OverviewTab() {
  const { logout } = useMobileAuth();
  const user = { name: 'Account', email: undefined };
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [mode, setMode] = useState('UPI');
  const [selectedCat, setSelectedCat] = useState('');

  const {
    data: summary,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['mobile-summary', month],
    queryFn: async () => (await mobileApi.get(`/analytics/summary?month=${month}`)).data,
  });

  const { data: catData } = useQuery({
    queryKey: ['mobile-categories'],
    queryFn: async () => (await mobileApi.get('/categories')).data,
  });

  const { data: expensesData } = useQuery({
    queryKey: ['mobile-expenses', month],
    queryFn: async () => (await mobileApi.get(`/expenses?month=${month}`)).data,
  });

  const categories = catData?.items || [];
  const activeCategory = selectedCat || categories[0]?._id || '';

  const addExpense = useMutation({
    mutationFn: (payload: any) => mobileApi.post('/expenses', payload),
    onSuccess: () => {
      setAmount('');
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['mobile-summary'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-expenses'] });
    },
  });

  const handleSaveExpense = () => {
    if (!amount || Number(amount) <= 0 || !activeCategory) return;
    addExpense.mutate({
      amount: toPaise(amount),
      categoryId: activeCategory,
      paymentMode: mode,
      note: note.trim(),
      date: new Date().toISOString(),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { void refetch(); }}
            tintColor={Theme.emerald}
          />
        }
      >
        {/* Brand Header (Matches Web Sidebar Brand) */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="wallet" size={18} color="#022c22" />
            </View>
            <View>
              <Text style={styles.brandTitle}>Salary Mitra</Text>
              <Text style={styles.brandSub}>Smart Cashflow • {month}</Text>
            </View>
          </View>

          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={18} color={Theme.textMuted} />
          </TouchableOpacity>
        </View>

        {/* EMI Warning Banner */}
        {summary?.emiWarning && (
          <View style={styles.warningBanner}>
            <Ionicons name="warning" size={16} color={Theme.amber} />
            <Text style={styles.warningText}>
              Warning: Your EMI-to-income ratio is {summary.emiRatio}% (above the recommended 40%
              limit).
            </Text>
          </View>
        )}

        {/* 2x2 KPI Grid (Matches Web Dashboard KPI Cards) */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Monthly Income</Text>
            <Text style={[styles.kpiValue, { color: Theme.emerald }]}>
              {formatINR(summary?.income ?? 0)}
            </Text>
            <Text style={styles.kpiSub}>Savings Rate: {summary?.savingsRate ?? 0}%</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Net Savings</Text>
            <Text
              style={[
                styles.kpiValue,
                { color: (summary?.savings ?? 0) >= 0 ? Theme.sky : Theme.rose },
              ]}
            >
              {formatINR(summary?.savings ?? 0)}
            </Text>
            <Text style={styles.kpiSub}>Spent: {formatINR(summary?.expenseTotal ?? 0)}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Safe Daily Limit</Text>
            <Text style={[styles.kpiValue, { color: Theme.violet }]}>
              {formatINR(summary?.safeDailyLimit ?? 0)}
            </Text>
            <Text style={styles.kpiSub}>{summary?.daysLeft ?? 0} days left in month</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Monthly EMIs</Text>
            <Text style={[styles.kpiValue, { color: Theme.amber }]}>
              {formatINR(summary?.emiTotal ?? 0)}
            </Text>
            <Text style={styles.kpiSub} numberOfLines={1}>
              {summary?.nextEmi
                ? `Next: ${summary.nextEmi.name} (Day ${summary.nextEmi.dueDay})`
                : 'No pending EMIs'}
            </Text>
          </View>
        </View>

        {/* Quick Add Expense */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quick Add Expense</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Amount (₹)"
              placeholderTextColor={Theme.textDim}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TextInput
              style={[styles.input, { flex: 1.4 }]}
              placeholder="Note (optional)"
              placeholderTextColor={Theme.textDim}
              value={note}
              onChangeText={setNote}
            />
          </View>

          {/* Payment Modes */}
          <View style={styles.pillRow}>
            {PAYMENT_MODES.map((m) => {
              const active = mode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMode(m)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{m}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Categories */}
          {categories.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 2 }}>
              <View style={styles.pillRow}>
                {categories.map((c: any) => {
                  const active = activeCategory === c._id;
                  return (
                    <TouchableOpacity
                      key={c._id}
                      onPress={() => setSelectedCat(c._id)}
                      style={[styles.pill, active && styles.pillEmerald]}
                    >
                      <Text style={[styles.pillText, active && { color: Theme.emerald }]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={[styles.primaryBtn, addExpense.isPending && { opacity: 0.6 }]}
            onPress={handleSaveExpense}
            disabled={addExpense.isPending}
          >
            <Text style={styles.primaryBtnText}>
              {addExpense.isPending ? 'Saving...' : 'Save Expense'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Expenses */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Expenses</Text>
          {(expensesData?.items || []).length === 0 ? (
            <Text style={styles.empty}>No expenses recorded yet.</Text>
          ) : (
            (expensesData?.items || []).slice(0, 5).map((exp: any) => (
              <View key={exp._id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>
                    {exp.categoryId?.name || 'Expense'}{' '}
                    <Text style={styles.txMode}>({exp.paymentMode})</Text>
                  </Text>
                  {exp.note ? <Text style={styles.txSub}>{exp.note}</Text> : null}
                </View>
                <Text style={styles.txAmount}>-{formatINR(exp.amount)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Account Badge (Matches Web Sidebar Bottom Card) */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{((user?.name || user?.email || 'U')[0]).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name || 'Account'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.bg },
  scroll: { padding: 16, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Theme.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: { fontSize: 16, fontWeight: '800', color: '#fff' },
  brandSub: { fontSize: 11, fontWeight: '500', color: Theme.emerald },
  logoutBtn: {
    padding: 9,
    borderRadius: 12,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.amberSoft,
    borderWidth: 1,
    borderColor: Theme.amberBorder,
    borderRadius: 14,
    padding: 12,
  },
  warningText: { flex: 1, fontSize: 12, color: '#fde68a' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48.3%',
    backgroundColor: Theme.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Theme.border,
    gap: 4,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: Theme.textMuted },
  kpiValue: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  kpiSub: { fontSize: 11, color: Theme.textDim },
  card: {
    backgroundColor: Theme.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.border,
    gap: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Theme.text },
  row: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: Theme.bg,
    color: Theme.text,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.border,
    fontSize: 14,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Theme.bg,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  pillActive: { backgroundColor: Theme.skySoft, borderColor: Theme.sky },
  pillEmerald: { backgroundColor: Theme.emeraldSoft, borderColor: Theme.emeraldBorder },
  pillText: { fontSize: 11, fontWeight: '600', color: Theme.textMuted },
  pillTextActive: { color: Theme.sky },
  primaryBtn: {
    backgroundColor: Theme.emerald,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#022c22', fontWeight: '800', fontSize: 14 },
  empty: { color: Theme.textDim, fontSize: 13 },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Theme.border,
  },
  txTitle: { color: Theme.text, fontWeight: '600', fontSize: 14 },
  txMode: { color: Theme.textMuted, fontSize: 11, fontWeight: '400' },
  txSub: { color: Theme.textDim, fontSize: 12, marginTop: 2 },
  txAmount: { color: Theme.rose, fontWeight: '700', fontSize: 14, fontVariant: ['tabular-nums'] },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: Theme.emeraldSoft,
    borderWidth: 1,
    borderColor: Theme.emeraldBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: Theme.emerald, fontWeight: '800', fontSize: 13 },
  userName: { color: '#fff', fontSize: 13, fontWeight: '700' },
  userEmail: { color: Theme.textMuted, fontSize: 11 },
});