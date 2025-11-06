import React, { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { PriceUpdate } from '../hooks/useStockSSE';

export type PriceRowProps = {
  data: PriceUpdate | { symbol: string; price?: number; changePct?: number };
  onPress?: () => void;
};

const PriceRow = memo(function PriceRow({ data, onPress }: PriceRowProps) {
  const change = (data as any).changePct ?? 0;
  const color = change > 0 ? '#22c55e' : change < 0 ? '#ef4444' : '#e5e7eb';

  return (
    <Pressable onPress={onPress} style={{ paddingVertical: 12, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>{data.symbol}</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={{ color: '#fff', fontVariant: ['tabular-nums'], minWidth: 80, textAlign: 'right' }}>
            {typeof (data as any).price === 'number' ? (data as any).price.toFixed(2) : '—'}
          </Text>
          <Text style={{ color, fontVariant: ['tabular-nums'], minWidth: 72, textAlign: 'right' }}>
            {change.toFixed(2)}%
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export default PriceRow;
