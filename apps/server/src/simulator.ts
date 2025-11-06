export type PriceUpdate = {
  symbol: string;
  price: number;
  changePct: number;
  ts: number;
  version: number;
};

export type OrderBookLevel = { price: number; size: number };
export type OrderBookSnapshot = {
  symbol: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  ts: number;
  version: number;
};

const SYMBOLS = [
  'AAPL', 'MSFT', 'GOOG', 'AMZN', 'TSLA', 'NVDA', 'META', 'ORCL', 'NFLX', 'AMD'
];

const priceState = new Map<string, { price: number; version: number }>();
const listeners = new Map<string, Set<(u: PriceUpdate) => void>>();

function randomWalk(price: number): number {
  const drift = 0.0002;
  const vol = 0.01; // 1% std
  const shock = (Math.random() * 2 - 1) * vol * price;
  return Math.max(1, price + price * drift + shock);
}

function initPrices() {
  SYMBOLS.forEach((s) => {
    const base = 50 + Math.random() * 250;
    priceState.set(s, { price: base, version: 1 });
  });
}
initPrices();

export function createPriceSimulator() {
  const intervals = new Map<string, NodeJS.Timeout>();

  function publish(symbol: string) {
    const state = priceState.get(symbol)!;
    const oldPrice = state.price;
    const next = randomWalk(oldPrice);
    state.price = next;
    state.version += 1;
    const changePct = ((next - oldPrice) / oldPrice) * 100;
    const update: PriceUpdate = {
      symbol,
      price: Number(next.toFixed(2)),
      changePct: Number(changePct.toFixed(3)),
      ts: Date.now(),
      version: state.version,
    };
    const set = listeners.get(symbol);
    if (set) {
      for (const cb of set) cb(update);
    }
  }

  function ensureInterval(symbol: string) {
    if (intervals.has(symbol)) return;
    const id = setInterval(() => publish(symbol), 1000 + Math.random() * 1000);
    intervals.set(symbol, id);
  }

  return {
    subscribe(symbol: string, cb: (u: PriceUpdate) => void) {
      if (!listeners.has(symbol)) listeners.set(symbol, new Set());
      listeners.get(symbol)!.add(cb);
      ensureInterval(symbol);
      // send initial snapshot immediately
      const s = priceState.get(symbol)!;
      cb({ symbol, price: Number(s.price.toFixed(2)), changePct: 0, ts: Date.now(), version: s.version });
      return () => listeners.get(symbol)!.delete(cb);
    },
  };
}

// Order book
const obListeners = new Map<string, Set<(s: OrderBookSnapshot) => void>>();
const obIntervals = new Map<string, NodeJS.Timeout>();

function genLevels(mid: number, side: 'bid' | 'ask'): OrderBookLevel[] {
  const levels: OrderBookLevel[] = [];
  for (let i = 0; i < 20; i++) {
    const price = side === 'bid' ? mid - i * 0.05 - Math.random() * 0.02 : mid + i * 0.05 + Math.random() * 0.02;
    const size = Math.floor(10 + Math.random() * 500);
    levels.push({ price: Number(price.toFixed(2)), size });
  }
  return levels;
}

export function createOrderBookSimulator() {
  const versions = new Map<string, number>();

  function tick(symbol: string) {
    const mid = priceState.get(symbol)?.price ?? 100;
    const version = (versions.get(symbol) ?? 1) + 1;
    versions.set(symbol, version);
    const snapshot: OrderBookSnapshot = {
      symbol,
      bids: genLevels(mid, 'bid'),
      asks: genLevels(mid, 'ask'),
      ts: Date.now(),
      version,
    };
    const set = obListeners.get(symbol);
    if (set) for (const cb of set) cb(snapshot);
  }

  function ensure(symbol: string) {
    if (obIntervals.has(symbol)) return;
    const id = setInterval(() => tick(symbol), 400);
    obIntervals.set(symbol, id);
  }

  return {
    subscribe(symbol: string, cb: (s: OrderBookSnapshot) => void) {
      if (!obListeners.has(symbol)) obListeners.set(symbol, new Set());
      obListeners.get(symbol)!.add(cb);
      ensure(symbol);
      tick(symbol); // initial
      return () => obListeners.get(symbol)!.delete(cb);
    }
  };
}

// History and portfolio
export function getHistory(symbol: string) {
  const base = priceState.get(symbol)?.price ?? 100;
  const points = 200;
  const data: Array<{ t: number; p: number; v: number }> = [];
  let p = base;
  for (let i = points - 1; i >= 0; i--) {
    p = randomWalk(p);
    data.push({ t: Date.now() - i * 60000, p: Number(p.toFixed(2)), v: Math.floor(100 + Math.random() * 1000) });
  }
  return { symbol, data };
}

export function getPortfolioPage(page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const items = SYMBOLS.slice(0).sort().map((s, idx) => ({
    id: `pos-${idx}`,
    symbol: s,
    shares: Math.floor(1 + Math.random() * 50),
    avgPrice: Number((50 + Math.random() * 250).toFixed(2)),
  }));
  const total = items.length;
  return {
    page,
    pageSize,
    total,
    hasNextPage: end < total,
    items: items.slice(start, end),
  };
}
