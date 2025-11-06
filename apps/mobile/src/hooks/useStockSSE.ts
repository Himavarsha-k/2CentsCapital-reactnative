import { useEffect, useMemo, useRef, useState } from 'react';
import { SERVER_URL } from '../config';
import { queryClient } from '../query/client';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export type PriceUpdate = {
  symbol: string;
  price: number;
  changePct: number;
  ts: number;
  version: number;
};

function backoff(attempt: number) {
  const max = 1000 * 30;
  const base = 1000 * Math.pow(2, Math.min(attempt, 6));
  return Math.min(max, base + Math.random() * 300);
}

export function useStockSSE(symbols: string[]) {
  const [state, setState] = useState<ConnectionState>('connecting');
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const attemptRef = useRef(0);
  const esRef = useRef<EventSource | null>(null);

  const url = useMemo(() => {
    const list = symbols.join(',');
    return `${SERVER_URL}/sse/prices?symbols=${encodeURIComponent(list)}`;
  }, [symbols]);

  useEffect(() => {
    if (!symbols.length) {
      setState('disconnected');
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      setState('connecting');
      const es = new EventSource(url);
      esRef.current = es;

      es.addEventListener('open', () => {
        attemptRef.current = 0;
        if (!cancelled) setState('connected');
      });

      es.addEventListener('price', (e) => {
        try {
          const data: PriceUpdate = JSON.parse((e as MessageEvent).data);
          setLastUpdate(Date.now());
          // Update cache in-place and mark related queries stale-while-revalidate
          queryClient.setQueryData(['price', data.symbol], (prev: PriceUpdate | undefined) => {
            if (!prev || data.version >= (prev.version ?? 0)) return data;
            return prev; // keep higher-version cache
          });
          // Invalidate related queries intelligently (history, watchlist item)
          queryClient.invalidateQueries({ queryKey: ['watchlist'] });
          queryClient.invalidateQueries({ queryKey: ['history', data.symbol], type: 'inactive' });
        } catch {}
      });

      es.addEventListener('error', () => {
        if (cancelled) return;
        setState('error');
        es.close();
        attemptRef.current += 1;
        const delay = backoff(attemptRef.current);
        setTimeout(connect, delay);
      });
    };

    connect();

    return () => {
      cancelled = true;
      setState('disconnected');
      esRef.current?.close();
      esRef.current = null;
    };
  }, [url, symbols.join(',')]);

  return { state, lastUpdate };
}
