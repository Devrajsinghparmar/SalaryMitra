import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { formatINR, toPaise } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';
import { Theme } from '../../constants/theme';

export default function GoalsTab() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [addAmounts, setAddAmounts] = useState<Record<string, string>>({});

  const { data } = useQuery({
    queryKey: ['mobile-goals'],
    queryFn: async () => (await mobileApi.get('/goals')).data,
  });

  const createGoal = useMutation({
    mutationFn: (payload: any) => mobileApi.post('/goals', payload),
    onSuccess: () => {
      setName('');
      setTarget('');
      queryClient.invalidateQueries({ queryKey: ['mobile-goals'] });
    },
  });

  const contribute = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      mobileApi.post(`/goals/${id}/contribute`, { amount }),
    onSuccess: (_res, vars) => {
      setAddAmounts((prev) => ({ ...prev, [vars.id]: '' }));
      queryClient.invalidateQueries({ queryKey: ['mobile-goals'] });
    },
  });

  const handleCreate = () => {
    if (!name.trim() || !target || Number(target) <= 0) return;
    createGoal.mutate({
      name: name.trim(),
      targetAmount: toPaise(target),
    });
  };

  const goals = data?.items || [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>2027 Savings Goals</Text>

        {/* Create Goal */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create a Goal</Text>
          <TextInput
            style={styles.input}
            placeholder="Goal Name (e.g., Emergency Fund, New Bike)"
            placeholderTextColor={Theme.textDim}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Target Amount (₹)"
            placeholderTextColor={Theme.textDim}
            keyboardType="numeric"
            value={target}
            onChangeText={setTarget}
          />
          <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate}>
            <Text style={styles.primaryBtnText}>Create Goal</Text>
          </TouchableOpacity>
        </View>

        {/* Active Goals */}
        {goals.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.empty}>No savings goals yet. Add your first 2027 goal above.</Text>
          </View>
        ) : (
          goals.map((g: any) => {
            const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
            return (
              <View key={g._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.goalName}>{g.name}</Text>
                  <Text style={styles.goalPct}>{pct}%</Text>
                </View>

                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>

                <Text style={styles.goalSub}>
                  {formatINR(g.savedAmount)} saved of {formatINR(g.targetAmount)}
                </Text>

                <View style={styles.row}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Add ₹"
                    placeholderTextColor={Theme.textDim}
                    keyboardType="numeric"
                    value={addAmounts[g._id] || ''}
                    onChangeText={(val) =>
                      setAddAmounts((prev) => ({ ...prev, [g._id]: val }))
                    }
                  />
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => {
                      const val = Number(addAmounts[g._id]);
                      if (!val || val <= 0) return;
                      contribute.mutate({ id: g._id, amount: toPaise(val) });
                    }}
                  >
                    <Ionicons name="add" size={18} color="#022c22" />
                    <Text style={styles.addBtnText}>Add</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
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
  primaryBtn: {
    backgroundColor: Theme.emerald,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#022c22', fontWeight: '800', fontSize: 14 },
  empty: { color: Theme.textDim, fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  goalPct: { fontSize: 13, fontWeight: '800', color: Theme.emerald },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: Theme.bg,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: Theme.emerald, borderRadius: 999 },
  goalSub: { fontSize: 12, color: Theme.textMuted, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.emerald,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
  addBtnText: { color: '#022c22', fontWeight: '800', fontSize: 13 },
});