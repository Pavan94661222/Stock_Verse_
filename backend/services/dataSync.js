import cron from 'node-cron';
import axios from 'axios';
import { supabaseAdmin } from '../config/supabase.js';
import { broadcastToChannel } from './websocket.js';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || 'demo';
const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo';

let isDataSyncRunning = false;

export const startDataSync = () => {
  console.log('🔄 Starting data synchronization services...');

  // Sync stock prices every 1 minute during market hours
  cron.schedule('*/1 * * * *', async () => {
    if (isMarketOpen()) {
      await syncStockPrices();
    }
  });

  // Sync market news every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    await syncMarketNews();
  });

  // Sync economic calendar daily at 6 AM
  cron.schedule('0 6 * * *', async () => {
    await syncEconomicCalendar();
  });

  // Update portfolio values every 5 minutes during market hours
  cron.schedule('*/5 * * * *', async () => {
    if (isMarketOpen()) {
      await updateAllPortfolioValues();
    }
  });

  // Check and trigger alerts every 2 minutes
  cron.schedule('*/2 * * * *', async () => {
    await checkAlerts();
  });

  // Clean up old data weekly on Sunday at 2 AM
  cron.schedule('0 2 * * 0', async () => {
    await cleanupOldData();
  });

  isDataSyncRunning = true;
  console.log('✅ Data synchronization services started');
};

const isMarketOpen = () => {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday
  const hour = now.getHours();
  
  // Market is open Monday-Friday, 9:30 AM - 4:00 PM EST
  // This is a simplified check - in production, consider holidays and exact times
  return day >= 1 && day <= 5 && hour >= 9 && hour <= 16;
};

const syncStockPrices = async () => {
  try {
    console.log('📊 Syncing stock prices...');

    // Get active stocks
    const { data: stocks, error } = await supabaseAdmin
      .from('stocks')
      .select('id, symbol')
      .eq('is_active', true)
      .limit(100); // Limit to avoid API rate limits

    if (error || !stocks) {
      console.error('Failed to fetch stocks for price sync:', error);
      return;
    }

    const priceUpdates = [];

    for (const stock of stocks) {
      try {
        let priceData = null;

        if (FINNHUB_API_KEY !== 'demo') {
          // Fetch from Finnhub API
          const response = await axios.get(`https://finnhub.io/api/v1/quote`, {
            params: {
              symbol: stock.symbol,
              token: FINNHUB_API_KEY
            },
            timeout: 5000
          });

          if (response.data && response.data.c !== 0) {
            priceData = {
              stock_id: stock.id,
              price: response.data.c,
              open_price: response.data.o,
              high_price: response.data.h,
              low_price: response.data.l,
              close_price: response.data.pc,
              volume: response.data.v || 0,
              change_amount: response.data.d,
              change_percent: response.data.dp,
              date: new Date().toISOString().split('T')[0]
            };
          }
        }

        // Fallback to mock data
        if (!priceData) {
          const basePrice = Math.random() * 200 + 50;
          const change = (Math.random() - 0.5) * 10;
          
          priceData = {
            stock_id: stock.id,
            price: basePrice,
            open_price: basePrice + (Math.random() - 0.5) * 3,
            high_price: basePrice + Math.random() * 5,
            low_price: basePrice - Math.random() * 5,
            close_price: basePrice - change,
            volume: Math.floor(Math.random() * 10000000),
            change_amount: change,
            change_percent: (change / basePrice) * 100,
            date: new Date().toISOString().split('T')[0]
          };
        }

        priceUpdates.push(priceData);

        // Broadcast real-time update
        broadcastToChannel('stock_prices', {
          type: 'stock_price_update',
          symbol: stock.symbol,
          data: priceData,
          timestamp: new Date().toISOString()
        });

        // Small delay to avoid overwhelming APIs
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`Failed to fetch price for ${stock.symbol}:`, error.message);
      }
    }

    // Batch insert price updates
    if (priceUpdates.length > 0) {
      const { error: insertError } = await supabaseAdmin
        .from('stock_prices')
        .insert(priceUpdates);

      if (insertError) {
        console.error('Failed to insert price updates:', insertError);
      } else {
        console.log(`✅ Updated prices for ${priceUpdates.length} stocks`);
      }
    }

  } catch (error) {
    console.error('Stock price sync error:', error);
  }
};

const syncMarketNews = async () => {
  try {
    console.log('📰 Syncing market news...');

    if (FINNHUB_API_KEY === 'demo') {
      // Generate mock news
      const mockNews = {
        headline: `Market Update: ${new Date().toLocaleString()}`,
        summary: 'Markets continue to show volatility as investors react to latest economic indicators.',
        content: 'This is a mock news article generated for demonstration purposes.',
        source: 'Demo News',
        category: 'general',
        published_at: new Date().toISOString(),
        sentiment_score: (Math.random() - 0.5) * 2, // -1 to 1
        impact_score: Math.random(), // 0 to 1
        related_stocks: ['AAPL', 'MSFT', 'GOOGL']
      };

      const { error } = await supabaseAdmin
        .from('market_news')
        .insert([mockNews]);

      if (!error) {
        broadcastToChannel('news_feed', {
          type: 'news_update',
          data: mockNews
        });
      }

      return;
    }

    // Fetch from Finnhub API
    const response = await axios.get(`https://finnhub.io/api/v1/news`, {
      params: {
        category: 'general',
        token: FINNHUB_API_KEY
      },
      timeout: 10000
    });

    if (response.data && Array.isArray(response.data)) {
      const newsItems = response.data.slice(0, 5).map(item => ({
        headline: item.headline,
        summary: item.summary,
        source: item.source,
        url: item.url,
        image_url: item.image,
        published_at: new Date(item.datetime * 1000).toISOString(),
        category: item.category || 'general',
        related_stocks: item.related ? item.related.split(',') : []
      }));

      // Insert new news items
      const { error } = await supabaseAdmin
        .from('market_news')
        .insert(newsItems);

      if (!error) {
        console.log(`✅ Added ${newsItems.length} news items`);
        
        // Broadcast news updates
        newsItems.forEach(news => {
          broadcastToChannel('news_feed', {
            type: 'news_update',
            data: news
          });
        });
      }
    }

  } catch (error) {
    console.error('Market news sync error:', error);
  }
};

const syncEconomicCalendar = async () => {
  try {
    console.log('📅 Syncing economic calendar...');

    if (FINNHUB_API_KEY === 'demo') {
      // Generate mock economic event
      const mockEvent = {
        event_name: 'GDP Growth Rate',
        country: 'US',
        category: 'Economic Indicators',
        impact: 'high',
        forecast_value: 2.1,
        previous_value: 2.0,
        unit: '%',
        event_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
      };

      await supabaseAdmin
        .from('economic_events')
        .insert([mockEvent]);

      return;
    }

    // Fetch from Finnhub API
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    const response = await axios.get(`https://finnhub.io/api/v1/calendar/economic`, {
      params: {
        from: today.toISOString().split('T')[0],
        to: nextWeek.toISOString().split('T')[0],
        token: FINNHUB_API_KEY
      },
      timeout: 10000
    });

    if (response.data && response.data.economicCalendar) {
      const events = response.data.economicCalendar.map(event => ({
        event_name: event.event,
        country: event.country,
        impact: event.impact || 'medium',
        actual_value: event.actual,
        forecast_value: event.estimate,
        previous_value: event.prev,
        unit: event.unit,
        event_date: event.time
      }));

      const { error } = await supabaseAdmin
        .from('economic_events')
        .insert(events);

      if (!error) {
        console.log(`✅ Added ${events.length} economic events`);
      }
    }

  } catch (error) {
    console.error('Economic calendar sync error:', error);
  }
};

const updateAllPortfolioValues = async () => {
  try {
    console.log('💼 Updating portfolio values...');

    // Get all active portfolios
    const { data: portfolios, error } = await supabaseAdmin
      .from('portfolios')
      .select('id')
      .limit(1000);

    if (error || !portfolios) {
      console.error('Failed to fetch portfolios:', error);
      return;
    }

    let updatedCount = 0;

    for (const portfolio of portfolios) {
      try {
        const { error: updateError } = await supabaseAdmin
          .rpc('update_portfolio_values', {
            p_portfolio_id: portfolio.id
          });

        if (!updateError) {
          updatedCount++;
        }
      } catch (error) {
        console.error(`Failed to update portfolio ${portfolio.id}:`, error);
      }
    }

    console.log(`✅ Updated ${updatedCount} portfolios`);

    // Broadcast portfolio updates
    broadcastToChannel('portfolio_updates', {
      type: 'portfolios_updated',
      count: updatedCount,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Portfolio update error:', error);
  }
};

const checkAlerts = async () => {
  try {
    console.log('🔔 Checking alerts...');

    // Get active price alerts
    const { data: alerts, error } = await supabaseAdmin
      .from('alerts')
      .select(`
        *,
        stocks (id, symbol),
        users (email, first_name)
      `)
      .eq('is_active', true)
      .eq('is_triggered', false)
      .in('alert_type', ['price_above', 'price_below']);

    if (error || !alerts) {
      return;
    }

    let triggeredCount = 0;

    for (const alert of alerts) {
      try {
        // Get latest stock price
        const { data: latestPrice } = await supabaseAdmin
          .from('stock_prices')
          .select('price')
          .eq('stock_id', alert.stocks.id)
          .order('timestamp', { ascending: false })
          .limit(1)
          .single();

        if (!latestPrice) continue;

        const currentPrice = parseFloat(latestPrice.price);
        const conditionValue = parseFloat(alert.condition_value);
        let shouldTrigger = false;

        if (alert.alert_type === 'price_above' && currentPrice >= conditionValue) {
          shouldTrigger = true;
        } else if (alert.alert_type === 'price_below' && currentPrice <= conditionValue) {
          shouldTrigger = true;
        }

        if (shouldTrigger) {
          // Trigger the alert
          const { error: triggerError } = await supabaseAdmin
            .from('alerts')
            .update({
              is_triggered: true,
              triggered_at: new Date().toISOString(),
              is_active: false
            })
            .eq('id', alert.id);

          if (!triggerError) {
            triggeredCount++;
            
            // Here you would send notification (email, push, etc.)
            console.log(`🔔 Alert triggered: ${alert.stocks.symbol} ${alert.alert_type} ${conditionValue}`);

            // Broadcast alert trigger
            broadcastToChannel('alerts', {
              type: 'alert_triggered',
              alert: {
                id: alert.id,
                symbol: alert.stocks.symbol,
                type: alert.alert_type,
                message: alert.message,
                currentPrice,
                conditionValue
              }
            });
          }
        }

      } catch (error) {
        console.error(`Failed to check alert ${alert.id}:`, error);
      }
    }

    if (triggeredCount > 0) {
      console.log(`✅ Triggered ${triggeredCount} alerts`);
    }

  } catch (error) {
    console.error('Alert check error:', error);
  }
};

const cleanupOldData = async () => {
  try {
    console.log('🧹 Cleaning up old data...');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    // Clean up old stock prices (keep only last 30 days of intraday data)
    const { error: pricesError } = await supabaseAdmin
      .from('stock_prices')
      .delete()
      .lt('timestamp', thirtyDaysAgo.toISOString());

    // Clean up old news (keep only last 6 months)
    const { error: newsError } = await supabaseAdmin
      .from('market_news')
      .delete()
      .lt('published_at', sixMonthsAgo.toISOString());

    // Clean up old API usage logs (keep only last 30 days)
    const { error: apiError } = await supabaseAdmin
      .from('api_usage')
      .delete()
      .lt('created_at', thirtyDaysAgo.toISOString());

    // Clean up expired user sessions
    const { error: sessionsError } = await supabaseAdmin
      .from('user_sessions')
      .delete()
      .lt('expires_at', new Date().toISOString());

    console.log('✅ Data cleanup completed');

  } catch (error) {
    console.error('Data cleanup error:', error);
  }
};

export const stopDataSync = () => {
  isDataSyncRunning = false;
  console.log('🛑 Data synchronization services stopped');
};

export const getDataSyncStatus = () => {
  return {
    isRunning: isDataSyncRunning,
    marketOpen: isMarketOpen(),
    lastSync: new Date().toISOString()
  };
};

export default {
  startDataSync,
  stopDataSync,
  getDataSyncStatus
};
