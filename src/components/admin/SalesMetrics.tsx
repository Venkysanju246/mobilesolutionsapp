import React, { useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../../lib/supabase';
import { useNavigation } from '@react-navigation/native';

type RangeKey = 'today' | 'yesterday' | 'month' | 'custom';

type Txn = {
  id: string;
  userid: string | null;
  type: 'payment' | 'fund_load' | 'cashback' | string;
  amount: number | string | null;
  cashbackamount?: number | string | null;
  note?: string | null;
  createdat: string; // timestamp
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export const SalesMetrics: React.FC = () => {
  const nav = useNavigation<any>();
  const [filter, setFilter] = useState<RangeKey>('today');
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Txn[]>([]);
  const [error, setError] = useState<string | null>(null);

  // For custom date range
  const [customStart, setCustomStart] = useState<Date>(startOfDay(new Date()));
  const [customEnd, setCustomEnd] = useState<Date>(endOfDay(new Date()));
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const { start, end, label } = useMemo(() => {
    const now = new Date();
    if (filter === 'today') {
      return { start: startOfDay(now), end: endOfDay(now), label: 'Today' };
    }
    if (filter === 'yesterday') {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      return { start: startOfDay(y), end: endOfDay(y), label: 'Yesterday' };
    }
    if (filter === 'month') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(first), end: endOfDay(now), label: 'This Month' };
    }
    // custom
    return { start: customStart, end: customEnd, label: 'Custom Range' };
  }, [filter, customStart, customEnd]);

  useEffect(() => {
    let ignore = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('id, userid, type, amount, cashbackamount, note, createdat')
          .gte('createdat', start.toISOString())
          .lte('createdat', end.toISOString())
          .order('createdat', { ascending: false });

        if (error) throw error;
        if (!ignore) setRows((data || []) as Txn[]);
      } catch (e: any) {
        if (!ignore) setError(e?.message ?? 'Failed to load transactions');
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    run();
    return () => {
      ignore = true;
    };
  }, [start, end]);

  // Calculate metrics
  const summary = useMemo(() => {
    let total = 0, payments = 0, loads = 0, cashback = 0;
    rows.forEach(txn => {
      const amt = Number(txn.amount ?? 0);
      if (txn.type === 'payment') {
        payments += amt;
      } else if (txn.type === 'fund_load') {
        loads += amt;
      } else if (txn.type === 'cashback') {
        cashback += Number(txn.cashbackamount ?? 0);
      }
      total += amt;
    });
    const profit = loads - payments - cashback;
    return { total, payments, loads, cashback, profit };
  }, [rows]);

  const renderHeader = () => (
    <View style={[styles.row, styles.headerRow]}>
      <Text style={[styles.cell, styles.headerCell, { flex: 1.2 }]}>Date</Text>
      <Text style={[styles.cell, styles.headerCell, { flex: 0.8 }]}>Type</Text>
      <Text style={[styles.cell, styles.headerCell, { flex: 0.8, textAlign: 'right' }]}>Amount</Text>
      <Text style={[styles.cell, styles.headerCell, { flex: 1.5 }]}>Note</Text>
    </View>
  );

  const renderItem = ({ item }: { item: Txn }) => {
    const amt = Number(item.amount ?? 0);
    const isPayment = String(item.type) === 'payment';
    const amountText = `₹${Math.abs(amt).toFixed(2)}`;
    const dateText = new Date(item.createdat).toLocaleString();

    return (
      <View style={styles.row}>
        <Text style={[styles.cell, { flex: 1.2 }]} numberOfLines={1}>{dateText}</Text>
        <Text style={[styles.cell, { flex: 0.8 }]} numberOfLines={1}>{item.type}</Text>
        <Text
          style={[
            styles.cell,
            { flex: 0.8, textAlign: 'right', fontWeight: '600', color: isPayment ? '#dc2626' : '#059669' },
          ]}
          numberOfLines={1}
        >
          {amountText}
        </Text>
        <Text style={[styles.cell, { flex: 1.5 }]} numberOfLines={1}>
          {item.note || '-'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.wrap}>
      {/* Top bar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Text style={{ color: '#2563eb', fontWeight: '600' }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Sales Metrics</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {(['today', 'yesterday', 'month', 'custom'] as RangeKey[]).map(k => (
          <TouchableOpacity
            key={k}
            onPress={() => setFilter(k)}
            style={[styles.chip, filter === k && styles.chipActive]}
          >
            <Text style={[styles.chipText, filter === k && styles.chipTextActive]}>
              {k === 'today' ? 'Today' : k === 'yesterday' ? 'Yesterday' : k === 'month' ? 'This Month' : 'Custom'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.rangeHint}>{label}: {start.toLocaleDateString()} → {end.toLocaleDateString()}</Text>

      {/* Custom date pickers */}
      {filter === 'custom' && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 12 }}>
          <TouchableOpacity onPress={() => setShowStartPicker(true)} style={styles.dateBtn}>
            <Text>Start: {customStart.toLocaleDateString()}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowEndPicker(true)} style={styles.dateBtn}>
            <Text>End: {customEnd.toLocaleDateString()}</Text>
          </TouchableOpacity>
        </View>
      )}
      {showStartPicker && (
        <DateTimePicker
          value={customStart}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowStartPicker(false);
            if (date) setCustomStart(startOfDay(date));
          }}
        />
      )}
      {showEndPicker && (
        <DateTimePicker
          value={customEnd}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowEndPicker(false);
            if (date) setCustomEnd(endOfDay(date));
          }}
        />
      )}

      {/* Summary cards */}
      <View style={styles.summaryRow}>
        {[
          { label: 'Payments', value: summary.payments },
          { label: 'Fund Loads', value: summary.loads },
          { label: 'Cashbacks', value: summary.cashback },
          { label: 'Profit', value: summary.profit },
        ].map((box, idx) => (
          <View key={idx} style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>{box.label}</Text>
            <Text style={styles.summaryValue}>₹{box.value.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {/* Transactions list */}
      <View style={styles.card}>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : error ? (
          <View style={styles.loading}>
            <Text style={{ color: '#dc2626' }}>{error}</Text>
          </View>
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(it) => it.id}
            ListHeaderComponent={renderHeader}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 16 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#f3f4f6' },
  topbar: {
    paddingHorizontal: 46, paddingVertical: 22,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'white',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5e7eb',
  },
  backBtn: { padding: 8, width: 60 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },

  filters: { flexDirection: 'row', gap: 8, padding: 16, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9999,
    backgroundColor: '#e5e7eb', marginRight: 8,
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { color: '#111827', fontWeight: '600' },
  chipTextActive: { color: 'white' },
  rangeHint: { paddingHorizontal: 16, color: '#6b7280', marginBottom: 8 },

  dateBtn: {
    backgroundColor: '#e5e7eb',
    padding: 8,
    borderRadius: 8,
  },

  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  summaryBox: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    margin: 4,
    flex: 1,
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  summaryLabel: { fontSize: 14, color: '#6b7280', fontWeight: '600' },
  summaryValue: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 4 },

  card: {
    backgroundColor: 'white', margin: 16, borderRadius: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  loading: { padding: 24, alignItems: 'center', justifyContent: 'center' },

  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#f3f4f6',
  },
  headerRow: { backgroundColor: '#f9fafb' },
  cell: { fontSize: 14, color: '#111827', paddingRight: 8 },
  headerCell: { fontSize: 12, color: '#6b7280', fontWeight: '700', textTransform: 'uppercase' },
});
