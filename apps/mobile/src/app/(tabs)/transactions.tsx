import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';
import { Theme } from '../../constants/theme';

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
        <Text style={styles.title}>Transactions</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Record Salary / Income</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1.3 }]}
              placeholder="Source"
              placeholderTextColor={Theme.textDim}
              value={source}
              onChangeText={setSource}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Amount (₹)"
              placeholderTextColor={Theme.textDim}
              keyboardType="numeric"
              value={salaryAmount}
              onChangeText={setSalaryAmount}
            />
          </View>
          <TouchableOpacity style={styles.skyBtn} onPress={handleAddIncome}>
            <Text style={styles.skyBtnText}>Add Income</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Expenses ({month})</Text>
          {(expensesData?.items || []).length === 0 ? (
            <Text style={styles.empty}>No expenses logged this month yet.</Text>
          ) : (
            (expensesData?.items || []).map((item: any) => (
              <View key={item._id} style={styles.txRow}>
                <View>
                  <Text style={styles.txTitle}>
                    {item.note || item.categoryId?.name || 'Expense'}
                  </Text>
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
  container: { flex: 1, backgroundColor: Theme.bg },
  scroll: { padding: 16, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: '#fff' },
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
  },
  skyBtn: { backgroundColor: Theme.sky, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  skyBtnText: { color: '#082f49', fontWeight: '800' },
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
  txSub: { color: Theme.textDim, fontSize: 12, marginTop: 2 },
  txAmount: { color: Theme.rose, fontWeight: '700', fontSize: 14, fontVariant: ['tabular-nums'] },
});