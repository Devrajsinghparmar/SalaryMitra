import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';
import { Theme } from '../../constants/theme';

export default function EmisTab() {
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('5');

  const { data: emisData } = useQuery({
    queryKey: ['mobile-emis'],
    queryFn: async () => (await mobileApi.get('/emis')).data,
  });

  const createEmi = useMutation({
    mutationFn: (payload: any) => mobileApi.post('/emis', payload),
    onSuccess: () => {
      setName('');
      setAmount('');
      queryClient.invalidateQueries({ queryKey: ['mobile-emis'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-summary'] });
    },
  });

  const markPaid = useMutation({
    mutationFn: (emiId: string) => mobileApi.post(`/emis/${emiId}/pay`, { month }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-emis'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-summary'] });
    },
  });

  const handleAddEmi = () => {
    if (!name.trim() || !amount) return;
    createEmi.mutate({
      name: name.trim(),
      amount: toPaise(amount),
      dueDay: Math.min(28, Math.max(1, Number(dueDay) || 5)),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>EMI Schedule</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add New EMI</Text>
          <TextInput
            style={styles.input}
            placeholder="EMI Name (e.g., Laptop, Bike Loan)"
            placeholderTextColor={Theme.textDim}
            value={name}
            onChangeText={setName}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 2 }]}
              placeholder="Monthly Amount (₹)"
              placeholderTextColor={Theme.textDim}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Due Day"
              placeholderTextColor={Theme.textDim}
              keyboardType="numeric"
              value={dueDay}
              onChangeText={setDueDay}
            />
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleAddEmi}>
            <Text style={styles.primaryBtnText}>Save EMI</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Monthly EMIs ({month})</Text>
          {(emisData?.items || []).length === 0 ? (
            <Text style={styles.empty}>No active EMIs added.</Text>
          ) : (
            (emisData?.items || []).map((emi: any) => (
              <View key={emi._id} style={styles.emiRow}>
                <View>
                  <Text style={styles.emiName}>{emi.name}</Text>
                  <Text style={styles.emiSub}>
                    Due Day {emi.dueDay} • {formatINR(emi.amount)}
                  </Text>
                </View>
                {emi.paidThisMonth ? (
                  <View style={styles.paidBadge}>
                    <Text style={styles.paidText}>Paid</Text>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.payBtn} onPress={() => markPaid.mutate(emi._id)}>
                    <Text style={styles.payBtnText}>Mark Paid</Text>
                  </TouchableOpacity>
                )}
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
  primaryBtn: {
    backgroundColor: Theme.emerald,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#022c22', fontWeight: '800' },
  empty: { color: Theme.textDim, fontSize: 13 },
  emiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Theme.border,
  },
  emiName: { color: Theme.text, fontWeight: '700', fontSize: 14 },
  emiSub: { color: Theme.textMuted, fontSize: 12, marginTop: 2 },
  paidBadge: {
    backgroundColor: Theme.emeraldSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  paidText: { color: Theme.emerald, fontWeight: '700', fontSize: 12 },
  payBtn: {
    backgroundColor: Theme.amber,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  payBtnText: { color: '#0f172a', fontWeight: '800', fontSize: 12 },
});