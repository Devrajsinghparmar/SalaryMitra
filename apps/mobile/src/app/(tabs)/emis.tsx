import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';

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
            placeholderTextColor="#475569"
            value={name}
            onChangeText={setName}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 2 }]}
              placeholder="Monthly Amount (₹)"
              placeholderTextColor="#475569"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Due Day"
              placeholderTextColor="#475569"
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
          <Text style={styles.cardTitle}>Active EMIs ({month})</Text>
          {(emisData?.items || []).map((emi: any) => (
            <View key={emi._id} style={styles.emiRow}>
              <View>
                <Text style={styles.emiName}>{emi.name}</Text>
                <Text style={styles.emiSub}>
                  Day {emi.dueDay} • {formatINR(emi.amount)}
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
          ))}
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
  emiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#1f2937' },
  emiName: { color: '#f8fafc', fontWeight: '700', fontSize: 15 },
  emiSub: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  paidBadge: { backgroundColor: 'rgba(16, 185, 129, 0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  paidText: { color: '#10b981', fontWeight: '700', fontSize: 12 },
  payBtn: { backgroundColor: '#38bdf8', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  payBtnText: { color: '#082f49', fontWeight: '800', fontSize: 12 },
});