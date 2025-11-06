import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export type WatchItem = { symbol: string; version: number };

const initial: WatchItem[] = [
  { symbol: 'AAPL', version: 1 },
  { symbol: 'MSFT', version: 1 },
  { symbol: 'GOOG', version: 1 },
];

export function useWatchlist() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['watchlist'],
    queryFn: async () => initial,
    staleTime: 1000 * 60,
  });

  const add = useMutation({
    mutationFn: async (symbol: string) => ({ symbol, version: Date.now() }),
    onMutate: async (symbol) => {
      await qc.cancelQueries({ queryKey: ['watchlist'] });
      const prev = qc.getQueryData<WatchItem[]>(['watchlist']) || [];
      const next = prev.find((w) => w.symbol === symbol) ? prev : [...prev, { symbol, version: Date.now() }];
      qc.setQueryData(['watchlist'], next);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['watchlist'], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });

  const remove = useMutation({
    mutationFn: async (symbol: string) => symbol,
    onMutate: async (symbol) => {
      await qc.cancelQueries({ queryKey: ['watchlist'] });
      const prev = qc.getQueryData<WatchItem[]>(['watchlist']) || [];
      const next = prev.filter((w) => w.symbol !== symbol);
      qc.setQueryData(['watchlist'], next);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['watchlist'], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });

  return { ...q, add, remove };
}
