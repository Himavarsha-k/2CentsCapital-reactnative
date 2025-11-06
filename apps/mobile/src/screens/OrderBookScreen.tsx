import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';
import { SERVER_URL } from '../config';

type Level = { price: number; size: number };

type OrderBookSnapshot = {
  symbol: string;
  bids: Level[];
  asks: Level[];
  ts: number;
  version: number;
};

export default function OrderBookScreen({ route }: NativeStackScreenProps<RootStackParamList, 'OrderBook'>) {
  const { symbol } = route.params;
  const [snapshot, setSnapshot] = useState<OrderBookSnapshot | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const [state, setState] = useState<'connecting'|'connected'|'error'|'disconnected'>('connecting');

  useEffect(() => {
    const es = new EventSource(`${SERVER_URL}/sse/orderbook?symbol=${encodeURIComponent(symbol)}`);
    esRef.current = es;
    es.addEventListener('open', () => setState('connected'));
    es.addEventListener('orderbook', (e) => {
      const data: OrderBookSnapshot = JSON.parse((e as MessageEvent).data);
      setSnapshot((prev) => {
        if (!prev || data.version >= prev.version) return data;
        return prev;
      });
    });
    es.addEventListener('error', () => setState('error'));
    return () => { setState('disconnected'); es.close(); esRef.current = null; };
  }, [symbol]);

  const data = useMemo(() => {
    if (!snapshot) return [] as Array<{ key: string; level: Level; side: 'bid' | 'ask' }>;
    const rows: Array<{ key: string; level: Level; side: 'bid' | 'ask' }> = [];
    for (let i = 0; i < Math.max(snapshot.bids.length, snapshot.asks.length); i++) {
      if (snapshot.bids[i]) rows.push({ key: `b${i}`, level: snapshot.bids[i], side: 'bid' });
      if (snapshot.asks[i]) rows.push({ key: `a${i}`, level: snapshot.asks[i], side: 'ask' });
    }
    return rows;
  }, [snapshot]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
      <View style={{ padding: 12 }}>
        <Text style={{ color: '#9ca3af' }}>SSE: {state} {snapshot ? `(v${snapshot.version})` : ''}</Text>
      </View>
      <FlashList
        data={data}
        keyExtractor={(item) => item.key}
        estimatedItemSize={36}
        renderItem={({ item }) => (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 6 }}>
            <Text style={{ color: item.side === 'bid' ? '#22c55e' : '#ef4444', fontVariant: ['tabular-nums'] }}>{item.level.price.toFixed(2)}</Text>
            <Text style={{ color: '#e5e7eb', fontVariant: ['tabular-nums'] }}>{item.level.size}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#111' }} />}
      />
    </View>
  );
}
