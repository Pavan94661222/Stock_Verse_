import { supabaseAdmin } from '../config/supabase.js';

let wss = null;
let clients = new Map();

export const initializeWebSocket = (websocketServer) => {
  wss = websocketServer;

  wss.on('connection', (ws, req) => {
    const clientId = generateClientId();
    clients.set(clientId, {
      ws,
      subscriptions: new Set(),
      userId: null,
      lastPing: Date.now()
    });

    console.log(`WebSocket client connected: ${clientId}`);

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        await handleMessage(clientId, data);
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    ws.on('close', () => {
      console.log(`WebSocket client disconnected: ${clientId}`);
      clients.delete(clientId);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for client ${clientId}:`, error);
      clients.delete(clientId);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'welcome',
      clientId,
      timestamp: new Date().toISOString()
    }));
  });

  // Cleanup inactive connections every 30 seconds
  setInterval(cleanupConnections, 30000);
};

const generateClientId = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

const handleMessage = async (clientId, data) => {
  const client = clients.get(clientId);
  if (!client) return;

  const { ws } = client;

  switch (data.type) {
    case 'ping':
      client.lastPing = Date.now();
      ws.send(JSON.stringify({
        type: 'pong',
        timestamp: new Date().toISOString()
      }));
      break;

    case 'authenticate':
      await handleAuthentication(clientId, data.token);
      break;

    case 'subscribe':
      handleSubscription(clientId, data.channel, data.params);
      break;

    case 'unsubscribe':
      handleUnsubscription(clientId, data.channel);
      break;

    case 'get_stock_quote':
      await handleStockQuoteRequest(clientId, data.symbol);
      break;

    default:
      ws.send(JSON.stringify({
        type: 'error',
        message: `Unknown message type: ${data.type}`
      }));
  }
};

const handleAuthentication = async (clientId, token) => {
  const client = clients.get(clientId);
  if (!client) return;

  try {
    // Verify JWT token (simplified - in production, use proper JWT verification)
    if (token && token.length > 10) {
      // Mock user ID extraction - replace with actual JWT verification
      client.userId = 'authenticated_user';
      
      client.ws.send(JSON.stringify({
        type: 'auth_success',
        message: 'Authentication successful'
      }));
    } else {
      throw new Error('Invalid token');
    }
  } catch (error) {
    client.ws.send(JSON.stringify({
      type: 'auth_error',
      message: 'Authentication failed'
    }));
  }
};

const handleSubscription = (clientId, channel, params = {}) => {
  const client = clients.get(clientId);
  if (!client) return;

  const subscriptionKey = `${channel}:${JSON.stringify(params)}`;
  client.subscriptions.add(subscriptionKey);

  client.ws.send(JSON.stringify({
    type: 'subscription_success',
    channel,
    params,
    message: `Subscribed to ${channel}`
  }));

  // Start sending data for the subscription
  startDataStream(clientId, channel, params);
};

const handleUnsubscription = (clientId, channel) => {
  const client = clients.get(clientId);
  if (!client) return;

  // Remove all subscriptions for this channel
  const toRemove = Array.from(client.subscriptions).filter(sub => sub.startsWith(`${channel}:`));
  toRemove.forEach(sub => client.subscriptions.delete(sub));

  client.ws.send(JSON.stringify({
    type: 'unsubscription_success',
    channel,
    message: `Unsubscribed from ${channel}`
  }));
};

const handleStockQuoteRequest = async (clientId, symbol) => {
  const client = clients.get(clientId);
  if (!client) return;

  try {
    // Get stock quote from database
    const { data: stock } = await supabaseAdmin
      .from('stocks')
      .select('id, symbol, name')
      .eq('symbol', symbol.toUpperCase())
      .single();

    if (!stock) {
      client.ws.send(JSON.stringify({
        type: 'stock_quote_error',
        symbol,
        message: 'Stock not found'
      }));
      return;
    }

    const { data: latestPrice } = await supabaseAdmin
      .from('stock_prices')
      .select('*')
      .eq('stock_id', stock.id)
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();

    const quote = latestPrice || generateMockQuote(symbol);

    client.ws.send(JSON.stringify({
      type: 'stock_quote',
      symbol: stock.symbol,
      name: stock.name,
      data: {
        price: quote.price,
        change: quote.change_amount,
        changePercent: quote.change_percent,
        volume: quote.volume,
        timestamp: quote.timestamp || new Date().toISOString()
      }
    }));

  } catch (error) {
    console.error('Stock quote error:', error);
    client.ws.send(JSON.stringify({
      type: 'stock_quote_error',
      symbol,
      message: 'Failed to fetch stock quote'
    }));
  }
};

const startDataStream = (clientId, channel, params) => {
  const client = clients.get(clientId);
  if (!client) return;

  switch (channel) {
    case 'stock_prices':
      startStockPriceStream(clientId, params.symbols || []);
      break;
    case 'market_overview':
      startMarketOverviewStream(clientId);
      break;
    case 'portfolio_updates':
      if (client.userId) {
        startPortfolioStream(clientId);
      }
      break;
    case 'news_feed':
      startNewsFeedStream(clientId, params.category);
      break;
  }
};

const startStockPriceStream = (clientId, symbols) => {
  const client = clients.get(clientId);
  if (!client) return;

  // Send initial data and then updates every 5 seconds
  const sendStockUpdates = async () => {
    if (!clients.has(clientId)) return;

    try {
      for (const symbol of symbols) {
        const quote = generateMockQuote(symbol);
        client.ws.send(JSON.stringify({
          type: 'stock_price_update',
          symbol: symbol.toUpperCase(),
          data: quote,
          timestamp: new Date().toISOString()
        }));
      }
    } catch (error) {
      console.error('Stock price stream error:', error);
    }
  };

  // Send initial update
  sendStockUpdates();

  // Set up interval for updates
  const intervalId = setInterval(sendStockUpdates, 5000);

  // Store interval ID for cleanup
  if (!client.intervals) client.intervals = [];
  client.intervals.push(intervalId);
};

const startMarketOverviewStream = (clientId) => {
  const client = clients.get(clientId);
  if (!client) return;

  const sendMarketOverview = () => {
    if (!clients.has(clientId)) return;

    const marketData = {
      indices: {
        'S&P 500': generateMockQuote('SPY'),
        'NASDAQ': generateMockQuote('QQQ'),
        'DOW': generateMockQuote('DIA')
      },
      sectors: {
        'Technology': { change: (Math.random() - 0.5) * 4 },
        'Healthcare': { change: (Math.random() - 0.5) * 3 },
        'Finance': { change: (Math.random() - 0.5) * 3.5 }
      },
      timestamp: new Date().toISOString()
    };

    client.ws.send(JSON.stringify({
      type: 'market_overview',
      data: marketData
    }));
  };

  sendMarketOverview();
  const intervalId = setInterval(sendMarketOverview, 10000);

  if (!client.intervals) client.intervals = [];
  client.intervals.push(intervalId);
};

const startPortfolioStream = (clientId) => {
  const client = clients.get(clientId);
  if (!client) return;

  const sendPortfolioUpdate = () => {
    if (!clients.has(clientId)) return;

    // Mock portfolio update
    const portfolioUpdate = {
      totalValue: 50000 + (Math.random() - 0.5) * 1000,
      dayChange: (Math.random() - 0.5) * 500,
      dayChangePercent: (Math.random() - 0.5) * 2,
      timestamp: new Date().toISOString()
    };

    client.ws.send(JSON.stringify({
      type: 'portfolio_update',
      data: portfolioUpdate
    }));
  };

  sendPortfolioUpdate();
  const intervalId = setInterval(sendPortfolioUpdate, 15000);

  if (!client.intervals) client.intervals = [];
  client.intervals.push(intervalId);
};

const startNewsFeedStream = (clientId, category = 'general') => {
  const client = clients.get(clientId);
  if (!client) return;

  const sendNewsUpdate = () => {
    if (!clients.has(clientId)) return;

    const newsItem = {
      id: Math.random().toString(36).substring(7),
      headline: `Breaking: Market news update ${new Date().toLocaleTimeString()}`,
      summary: 'This is a real-time news update from the market.',
      category,
      timestamp: new Date().toISOString(),
      impact: Math.random() > 0.7 ? 'high' : 'medium'
    };

    client.ws.send(JSON.stringify({
      type: 'news_update',
      data: newsItem
    }));
  };

  // Send news updates every 30 seconds
  const intervalId = setInterval(sendNewsUpdate, 30000);

  if (!client.intervals) client.intervals = [];
  client.intervals.push(intervalId);
};

const generateMockQuote = (symbol) => {
  const basePrice = Math.random() * 200 + 50;
  const change = (Math.random() - 0.5) * 10;
  
  return {
    price: basePrice,
    change_amount: change,
    change_percent: (change / basePrice) * 100,
    volume: Math.floor(Math.random() * 10000000),
    timestamp: new Date().toISOString()
  };
};

const cleanupConnections = () => {
  const now = Date.now();
  const timeout = 60000; // 1 minute timeout

  for (const [clientId, client] of clients.entries()) {
    if (now - client.lastPing > timeout) {
      console.log(`Cleaning up inactive client: ${clientId}`);
      
      // Clear intervals
      if (client.intervals) {
        client.intervals.forEach(intervalId => clearInterval(intervalId));
      }
      
      // Close connection
      if (client.ws.readyState === client.ws.OPEN) {
        client.ws.close();
      }
      
      clients.delete(clientId);
    }
  }
};

// Broadcast message to all connected clients
export const broadcastToAll = (message) => {
  for (const [clientId, client] of clients.entries()) {
    if (client.ws.readyState === client.ws.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error(`Failed to send message to client ${clientId}:`, error);
      }
    }
  }
};

// Broadcast to specific channel subscribers
export const broadcastToChannel = (channel, message) => {
  for (const [clientId, client] of clients.entries()) {
    if (client.ws.readyState === client.ws.OPEN) {
      const hasSubscription = Array.from(client.subscriptions).some(sub => sub.startsWith(`${channel}:`));
      if (hasSubscription) {
        try {
          client.ws.send(JSON.stringify(message));
        } catch (error) {
          console.error(`Failed to send message to client ${clientId}:`, error);
        }
      }
    }
  }
};

export default {
  initializeWebSocket,
  broadcastToAll,
  broadcastToChannel
};
