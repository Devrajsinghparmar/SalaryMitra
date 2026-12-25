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

export default function OverviewTab() {
  const { logout } = useMobileAuth();
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);

  const [amount, setAmount] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState('');

  const { data: summary, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-summary', month],
    queryFn: async () => (await mobileApi.get(`/analytics/summary?month=${month}`)).data,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['mobile-categories'],
    queryFn: async () => (await mobileApi.get('/categories')).data,
  });

  const addExpense = useMutation({
    mutationFn: (payload: any) => mobileApi.post('/expenses', payload),
    onSuccess: () => {
      setAmount('');
      setNote('');
      setToast('Expense saved');
      setTimeout(() => setToast(''), 2500);
      queryClient.invalidateQueries({ queryKey: ['mobile-summary'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-expenses'] });
    },
  });

  const categories = categoriesData?.items || [];
  const activeCatId = selectedCat || categories[0]?._id || '';

  const handleQuickSave = () => {
    if (!amount || Number(amount) <= 0 || !activeCatId) return;
    addExpense.mutate({
      categoryId: activeCatId,
      amount: toPaise(amount),
      date: new Date().toISOString(),
      note,
      paymentMode,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#10b981" />}
      >
        {/* Top Bar */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>{month}</Text>
            <Text style={styles.title}>Salary Mitra</Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.iconBtn}>
            <Ionicons name="log-out-outline" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Hero Balance Card */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>NET SAVINGS THIS MONTH</Text>
          <Text style={styles.heroAmount}>{formatINR(summary?.savings ?? 0)}</Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatsRow}>
            <View>
              <Text style={styles.miniLabel}>INCOME</Text>
              <Text style={[styles.miniVal, { color: '#10b981' }]}>{formatINR(summary?.income ?? 0)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>EXPENSES</Text>
              <Text style={[styles.miniVal, { color: '#f43f5e' }]}>{formatINR(summary?.expenseTotal ?? 0)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>SAFE / DAY</Text>
              <Text style={[styles.miniVal, { color: '#38bdf8' }]}>{formatINR(summary?.safeDailyLimit ?? 0)}</Text>
            </View>
          </View>
        </View>

        {/* Quick Expense Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Quick Expense</Text>
            {toast ? <Text style={styles.toast}>{toast}</Text> : null}
          </View>

          <View style={styles.amountRow}>
            <Text style={styles.rupee}>₹</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor="#334155"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((cat: any) => {
              const active = cat._id === activeCatId;
              return (
                <TouchableOpacity
                  key={cat._id}
                  onPress={() => setSelectedCat(cat._id)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.modeRow}>
            {['UPI', 'Card', 'Cash'].map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setPaymentMode(mode)}
                style={[styles.modeBtn, paymentMode === mode && styles.modeBtnActive]}
              >
                <Text style={[styles.modeText, paymentMode === mode && styles.modeTextActive]}>{mode}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Add a note (e.g., Lunch, Metro, Groceries)"
            placeholderTextColor="#475569"
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleQuickSave}
            disabled={addExpense.isPending}
          >
            <Ionicons name="add-circle" size={18} color="#042f2e" />
            <Text style={styles.primaryBtnText}>
              {addExpense.isPending ? 'Saving...' : 'Record Expense'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  scroll: { padding: 18, gap: 18, maxWidth: 600, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 12, color: '#10b981', fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: '800', color: '#f8fafc' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  heroLabel: { fontSize: 11, fontWeight: '700', color: '#94a3b8', letterSpacing: 0.8 },
  heroAmount: { fontSize: 34, fontWeight: '800', color: '#f8fafc', marginTop: 6, fontVariant: ['tabular-nums'] },
  heroDivider: { height: 1, backgroundColor: '#1f2937', marginVertical: 16 },
  heroStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  miniLabel: { fontSize: 10, fontWeight: '700', color: '#64748b', letterSpacing: 0.6 },
  miniVal: { fontSize: 15, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 14,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#f8fafc' },
  toast: { fontSize: 12, fontWeight: '700', color: '#10b981' },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090d16',
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  rupee: { fontSize: 26, fontWeight: '700', color: '#10b981', marginRight: 8 },
  amountInput: { flex: 1, fontSize: 28, fontWeight: '800', color: '#f8fafc', paddingVertical: 12 },
  pill: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  pillActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  pillText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  pillTextActive: { color: '#042f2e', fontWeight: '800' },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
  },
  modeBtnActive: { borderColor: '#38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.1)' },
  modeText: { color: '#64748b', fontSize: 13, fontWeight: '600' },
  modeTextActive: { color: '#38bdf8', fontWeight: '700' },
  input: {
    backgroundColor: '#090d16',
    color: '#f8fafc',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#042f2e', fontWeight: '800', fontSize: 15 },
});