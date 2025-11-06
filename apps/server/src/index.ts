import express, { Request, Response } from 'express';
import cors from 'cors';
import compression from 'compression';
import crypto from 'node:crypto';
import { createPriceSimulator, createOrderBookSimulator, getHistory, getPortfolioPage } from './simulator.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.use(compression());

// In-memory simulators
const priceSim = createPriceSimulator();
const orderBookSim = createOrderBookSimulator();

// REST: history with caching headers + ETag
app.get('/api/history/:symbol', (req: Request, res: Response) => {
  const symbol = String(req.params.symbol).toUpperCase();
  const history = getHistory(symbol);
  const body = JSON.stringify(history);
  const etag = 'W/"' + crypto.createHash('sha1').update(body).digest('hex') + '"';

  res.setHeader('Cache-Control', 'public, max-age=30');
  res.setHeader('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return;
  }

  res.type('application/json').send(body);
});

// REST: portfolio paginated
app.get('/api/portfolio', (req: Request, res: Response) => {
  const page = Number(req.query.page || 1);
  const pageSize = Number(req.query.pageSize || 20);
  const data = getPortfolioPage(page, pageSize);
  res.json(data);
});

// SSE: prices for multiple symbols
app.get('/sse/prices', (req: Request, res: Response) => {
  const symbolsRaw = String(req.query.symbols || '').toUpperCase();
  const symbols = symbolsRaw.split(',').filter(Boolean);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  const sendHeartbeat = () => res.write(`: ping\n\n`);
  const hb = setInterval(sendHeartbeat, 15000);

  const unsubscribes = symbols.map((s) => priceSim.subscribe(s, (payload) => {
    res.write(`event: price\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }));

  req.on('close', () => {
    clearInterval(hb);
    unsubscribes.forEach((u) => u());
    res.end();
  });
});

// SSE: order book for a single symbol
app.get('/sse/orderbook', (req: Request, res: Response) => {
  const symbol = String(req.query.symbol || 'AAPL').toUpperCase();
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  const sendHeartbeat = () => res.write(`: ping\n\n`);
  const hb = setInterval(sendHeartbeat, 15000);
  const unsubscribe = orderBookSim.subscribe(symbol, (payload) => {
    res.write(`event: orderbook\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  });

  req.on('close', () => {
    clearInterval(hb);
    unsubscribe();
    res.end();
  });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`SSE server listening on http://localhost:${PORT}`);
});
