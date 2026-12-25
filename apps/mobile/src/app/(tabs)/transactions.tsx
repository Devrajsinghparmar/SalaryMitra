import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';

export default function TransactionsTab() {
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);
  const [salaryAmount, setSalaryAmount] = useState('');
  const [source, setSource] = useState('Monthly Salary');

  const { data: expensesData } = useQuery({
    queryKey: ['mobile-expenses', month],
    queryFn: async () => (await mobileApi.get(`/expenses?month=${month}`)).data,
  });

  const addIncome = useMutation({
    mutationFn: (payload: any) => mobileApi.post('/incomes', payload),
    onSuccess: () => {
      setSalaryAmount('');
      queryClient.invalidateQueries({ queryKey: ['mobile-summary'] });
    },
  });

  const handleAddIncome = () => {
    if (!salaryAmount || Number(salaryAmount) <= 0) return;
    addIncome.mutate({
      source: source.trim() || 'Salary',
      amount: toPaise(salaryAmount),
      date: new Date().toISOString(),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Activity & Income</Text>

        {/* Log Income */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Log Salary / Income</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Source"
              placeholderTextColor="#475569"
              value={source}
              onChangeText={setSource}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Amount (₹)"
              placeholderTextColor="#475569"
              keyboardType="numeric"
              value={salaryAmount}
              onChangeText={setSalaryAmount}
            />
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleAddIncome}>
            <Text style={styles.primaryBtnText}>Add Income</Text>
          </TouchableOpacity>
        </View>

        {/* Expense Feed */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Expenses ({month})</Text>
          {(expensesData?.items || []).length === 0 ? (
            <Text style={styles.empty}>No expenses logged this month yet.</Text>
          ) : (
            (expensesData?.items || []).map((item: any) => (
              <View key={item._id} style={styles.txRow}>
                <View>
                  <Text style={styles.txTitle}>{item.note || item.categoryId?.name || 'Expense'}</Text>
                  <Text style={styles.txSub}>
                    {new Date(item.date).toLocaleDateString()} • {item.paymentMode}
                  </Text>
                </View>
                <Text style={styles.txAmount}>-{formatINR(item.amount)}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  scroll: { padding: 18, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: '#f8fafc' },
  card: { backgroundColor: '#111827', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1f2937', gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#f8fafc' },
  row: { flexDirection: 'row', gap: 10 },
  input: { backgroundColor: '#090d16', color: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#1f2937' },
  primaryBtn: { backgroundColor: '#10b981', padding: 13, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#042f2e', fontWeight: '800' },
  empty: { color: '#64748b', fontSize: 13 },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#1f2937' },
  txTitle: { color: '#f8fafc', fontWeight: '600', fontSize: 14 },
  txSub: { color: '#64748b', fontSize: 12, marginTop: 2 },
  txAmount: { color: '#f43f5e', fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'] },
});