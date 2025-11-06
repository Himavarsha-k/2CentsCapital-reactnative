import React, { useCallback, useMemo } from 'react';
import { View, RefreshControl, Text, TextInput, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useStockSSE, PriceUpdate } from '../hooks/useStockSSE';
import PriceRow from '../components/PriceRow';
import { useWatchlist } from '../state/watchlist';
import { fetchHistory, fetchPortfolio } from '../api/rest';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

function marketOpen() {
  const now = new Date();
  const h = now.getUTCHours();
  // naive: consider market open during 13:30-20:00 UTC
  return h >= 13 && h <= 20;
}

export default function WatchlistScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Watchlist'>) {
  const { data: wl = [], add, remove, refetch: refetchWl, isFetching } = useWatchlist();
  const symbols = useMemo(() => wl.map((w) => w.symbol), [wl]);
  const { state } = useStockSSE(symbols);
  const qc = useQueryClient();

  // Combine SSE cache for rows
  const rows = useMemo(() => symbols.map((s) => (qc.getQueryData<PriceUpdate>(['price', s]) || { symbol: s })), [symbols, qc]);

  const onRefresh = useCallback(async () => {
    // manual refresh with conflict resolution: refetch histories; price comes from SSE
    await Promise.all(symbols.map((s) => qc.invalidateQueries({ queryKey: ['history', s] })));
    await refetchWl();
  }, [symbols, qc, refetchWl]);

  // background refetch based on market hours
  useQuery({
    queryKey: ['heartbeat'],
    queryFn: async () => true,
    refetchInterval: marketOpen() ? 30_000 : 120_000,
  });

  const prefetchRelated = useCallback((symbol: string) => {
    qc.prefetchQuery({ queryKey: ['history', symbol], queryFn: () => fetchHistory(symbol), staleTime: 60_000 });
  }, [qc]);

  const prefetchPortfolioNext = useCallback((page: number) => {
    qc.prefetchQuery({ queryKey: ['portfolio', page + 1], queryFn: () => fetchPortfolio(page + 1, 20) });
  }, [qc]);

  const [input, setInput] = React.useState('');

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
      <View style={{ flexDirection: 'row', padding: 12, gap: 8 }}>
        <TextInput
          placeholder="Add symbol (e.g., TSLA)"
          placeholderTextColor="#9ca3af"
          autoCapitalize="characters"
          value={input}
          onChangeText={setInput}
          style={{ flex: 1, color: '#fff', backgroundColor: '#111', padding: 10, borderRadius: 8 }}
        />
        <Pressable
          onPress={() => { const s = input.trim().toUpperCase(); if (s) { add.mutate(s); setInput(''); } }}
          style={{ backgroundColor: '#22c55e', borderRadius: 8, paddingHorizontal: 12, justifyContent: 'center' }}
        >
          <Text style={{ color: '#000', fontWeight: '700' }}>Add</Text>
        </Pressable>
      </View>

      <FlashList
        data={rows}
        keyExtractor={(item) => item.symbol}
        estimatedItemSize={56}
        onEndReached={() => prefetchPortfolioNext(1)}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#fff" />}
        renderItem={({ item }) => (
          <PriceRow
            data={item as PriceUpdate}
            onPress={() => { prefetchRelated(item.symbol); navigation.navigate('OrderBook', { symbol: item.symbol }); }}
          />
        )}
        ListHeaderComponent={() => (
          <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
            <Text style={{ color: '#9ca3af' }}>SSE: {state}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#111' }} />}
      />

      <View style={{ height: 8 }} />

      <View style={{ padding: 12, flexDirection: 'row', gap: 8 }}>
        <Text style={{ color: '#9ca3af' }}>Tap row to open order book</Text>
      </View>

      <View style={{ height: 12 }} />
    </View>
  );
}
