# 2CentsCapital - Real-Time Stock Trading Dashboard (React Native + SSE)

Monorepo containing:
- `apps/server`: Node.js/Express TypeScript backend serving SSE streams and REST APIs
- `apps/mobile`: Expo React Native TypeScript app using TanStack Query and custom SSE hook

## Getting Started

### Prerequisites
- Node.js 18+
- Yarn or npm

### Backend
```bash
cd apps/server
npm install
npm run dev
```
Server runs on `http://localhost:4000`.

### Mobile (Expo)
```bash
cd apps/mobile
npm install
npm run start
```
Use Expo Go or an emulator. Configure `SERVER_URL` in `apps/mobile/src/config.ts` if your server is on a different host.

## Features
- Real-time prices and order book with SSE
- Query invalidation and stale-while-revalidate
- Smart prefetching and background refetch based on market hours
- Watchlist with optimistic updates and pull-to-refresh
- Live order book with efficient rendering
- Versioned data and conflict resolution UI
- Performance optimizations (memoization, batching, compression, ETags)

## Notes
Backend simulates realistic market data; replace with your provider as needed.
