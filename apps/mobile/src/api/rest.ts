import { SERVER_URL } from '../config';

const pending = new Map<string, Promise<any>>();

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${SERVER_URL}${path}`;
  if (pending.has(url)) return pending.get(url)!;
  const p = fetch(url, { headers: { 'Accept': 'application/json' }, ...init }).then(async (r) => {
    if (r.status === 304) return undefined as any; // handled by cache layer
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }).finally(() => pending.delete(url));
  pending.set(url, p);
  return p;
}

export function fetchHistory(symbol: string) {
  return getJson<{ symbol: string; data: Array<{ t: number; p: number; v: number }> }>(`/api/history/${symbol}`);
}

export function fetchPortfolio(page: number, pageSize: number) {
  const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize) }).toString();
  return getJson<{ page: number; pageSize: number; total: number; hasNextPage: boolean; items: Array<{ id: string; symbol: string; shares: number; avgPrice: number }> }>(`/api/portfolio?${q}`);
}

// Example batched request (placeholder): batch multiple histories
export async function fetchHistories(symbols: string[]) {
  // naive batching by parallel fetch; on a real backend, implement a single endpoint
  return Promise.all(symbols.map((s) => fetchHistory(s)));
}
