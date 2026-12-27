import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { formatINR } from '@salary-mitra/shared';
import { mobileApi } from '../../api/client';
import { Theme } from '../../constants/theme';

export default function ReportsTab() {
  const month = new Date().toISOString().slice(0, 7);

  const { data: summary } = useQuery({
    queryKey: ['mobile-summary', month],
    queryFn: async () => (await mobileApi.get(`/analytics/summary?month=${month}`)).data,
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Statements</Text>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Monthly Summary ({month})</Text>
            <Ionicons name="document-text" size={18} color={Theme.emerald} />
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Income</Text>
            <Text style={[styles.statVal, { color: Theme.emerald }]}>
              {formatINR(summary?.income ?? 0)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Expenses</Text>
            <Text style={[styles.statVal, { color: Theme.rose }]}>
              {formatINR(summary?.expenseTotal ?? 0)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total EMIs</Text>
            <Text style={[styles.statVal, { color: Theme.amber }]}>
              {formatINR(summary?.emiTotal ?? 0)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Net Savings</Text>
            <Text style={[styles.statVal, { color: Theme.sky }]}>
              {formatINR(summary?.savings ?? 0)}
            </Text>
          </View>
          <View style={[styles.statRow, { borderTopWidth: 1, borderTopColor: Theme.border, paddingTop: 10 }]}>
            <Text style={styles.statLabel}>Savings Rate</Text>
            <Text style={[styles.statVal, { color: '#fff' }]}>{summary?.savingsRate ?? 0}%</Text>
          </View>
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Theme.text },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLabel: { color: Theme.textMuted, fontSize: 13 },
  statVal: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
});