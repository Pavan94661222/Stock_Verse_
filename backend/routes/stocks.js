import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import axios from 'axios';

const router = express.Router();

// External API configuration
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || 'demo';
const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo';

// @desc    Get all stocks
// @route   GET /api/stocks
// @access  Public
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, sector, search } = req.query;
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('stocks')
    .select('*', { count: 'exact' })
    .eq('is_active', true)
    .range(offset, offset + limit - 1)
    .order('market_cap', { ascending: false });

  if (sector) {
    query = query.eq('sector', sector);
  }

  if (search) {
    query = query.or(`symbol.ilike.%${search}%,name.ilike.%${search}%`);
  }

  const { data: stocks, error, count } = await query;

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch stocks'
    });
  }

  res.json({
    success: true,
    data: stocks,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: count,
      pages: Math.ceil(count / limit)
    }
  });
}));

// @desc    Get stock by symbol
// @route   GET /api/stocks/:symbol
// @access  Public
router.get('/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  // Get stock info from database
  const { data: stock, error } = await supabaseAdmin
    .from('stocks')
    .select('*')
    .eq('symbol', symbol.toUpperCase())
    .eq('is_active', true)
    .single();

  if (error || !stock) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Get latest price
  const { data: latestPrice } = await supabaseAdmin
    .from('stock_prices')
    .select('*')
    .eq('stock_id', stock.id)
    .order('timestamp', { ascending: false })
    .limit(1)
    .single();

  res.json({
    success: true,
    data: {
      ...stock,
      currentPrice: latestPrice
    }
  });
}));

// @desc    Get stock price history
// @route   GET /api/stocks/:symbol/history
// @access  Public
router.get('/:symbol/history', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { period = '1M', interval = 'daily' } = req.query;

  // Get stock ID
  const { data: stock, error: stockError } = await supabaseAdmin
    .from('stocks')
    .select('id')
    .eq('symbol', symbol.toUpperCase())
    .single();

  if (stockError || !stock) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '1D':
      startDate.setDate(endDate.getDate() - 1);
      break;
    case '1W':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case '1M':
      startDate.setMonth(endDate.getMonth() - 1);
      break;
    case '3M':
      startDate.setMonth(endDate.getMonth() - 3);
      break;
    case '6M':
      startDate.setMonth(endDate.getMonth() - 6);
      break;
    case '1Y':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    case '5Y':
      startDate.setFullYear(endDate.getFullYear() - 5);
      break;
    default:
      startDate.setMonth(endDate.getMonth() - 1);
  }

  const { data: history, error } = await supabaseAdmin
    .from('stock_historical_data')
    .select('*')
    .eq('stock_id', stock.id)
    .gte('date', startDate.toISOString().split('T')[0])
    .lte('date', endDate.toISOString().split('T')[0])
    .order('date', { ascending: true });

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch stock history'
    });
  }

  res.json({
    success: true,
    data: history,
    meta: {
      symbol: symbol.toUpperCase(),
      period,
      interval,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    }
  });
}));

// @desc    Get real-time stock quote
// @route   GET /api/stocks/:symbol/quote
// @access  Public
router.get('/:symbol/quote', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  try {
    // Try to get from external API first
    if (FINNHUB_API_KEY !== 'demo') {
      const response = await axios.get(`https://finnhub.io/api/v1/quote`, {
        params: {
          symbol: symbol.toUpperCase(),
          token: FINNHUB_API_KEY
        },
        timeout: 5000
      });

      if (response.data && response.data.c !== 0) {
        // Save to database
        const { data: stock } = await supabaseAdmin
          .from('stocks')
          .select('id')
          .eq('symbol', symbol.toUpperCase())
          .single();

        if (stock) {
          await supabaseAdmin
            .from('stock_prices')
            .insert([{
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
            }]);
        }

        return res.json({
          success: true,
          data: {
            symbol: symbol.toUpperCase(),
            currentPrice: response.data.c,
            openPrice: response.data.o,
            highPrice: response.data.h,
            lowPrice: response.data.l,
            previousClose: response.data.pc,
            change: response.data.d,
            changePercent: response.data.dp,
            volume: response.data.v,
            timestamp: new Date().toISOString()
          }
        });
      }
    }

    // Fallback to database
    const { data: stock } = await supabaseAdmin
      .from('stocks')
      .select('id')
      .eq('symbol', symbol.toUpperCase())
      .single();

    if (!stock) {
      return res.status(404).json({
        success: false,
        message: 'Stock not found'
      });
    }

    const { data: latestPrice } = await supabaseAdmin
      .from('stock_prices')
      .select('*')
      .eq('stock_id', stock.id)
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();

    if (!latestPrice) {
      // Generate mock data
      const basePrice = Math.random() * 200 + 50;
      const change = (Math.random() - 0.5) * 10;
      
      return res.json({
        success: true,
        data: {
          symbol: symbol.toUpperCase(),
          currentPrice: basePrice,
          openPrice: basePrice + (Math.random() - 0.5) * 3,
          highPrice: basePrice + Math.random() * 5,
          lowPrice: basePrice - Math.random() * 5,
          previousClose: basePrice - change,
          change: change,
          changePercent: (change / basePrice) * 100,
          volume: Math.floor(Math.random() * 10000000),
          timestamp: new Date().toISOString()
        }
      });
    }

    res.json({
      success: true,
      data: {
        symbol: symbol.toUpperCase(),
        currentPrice: latestPrice.price,
        openPrice: latestPrice.open_price,
        highPrice: latestPrice.high_price,
        lowPrice: latestPrice.low_price,
        previousClose: latestPrice.close_price,
        change: latestPrice.change_amount,
        changePercent: latestPrice.change_percent,
        volume: latestPrice.volume,
        timestamp: latestPrice.timestamp
      }
    });

  } catch (error) {
    console.error('Quote fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch stock quote'
    });
  }
}));

// @desc    Search stocks
// @route   GET /api/stocks/search/:query
// @access  Public
router.get('/search/:query', optionalAuth, asyncHandler(async (req, res) => {
  const { query } = req.params;
  const { limit = 10 } = req.query;

  const { data: stocks, error } = await supabaseAdmin
    .from('stocks')
    .select('symbol, name, sector, exchange')
    .or(`symbol.ilike.%${query}%,name.ilike.%${query}%`)
    .eq('is_active', true)
    .limit(parseInt(limit))
    .order('market_cap', { ascending: false });

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Search failed'
    });
  }

  res.json({
    success: true,
    data: stocks,
    query: query
  });
}));

// @desc    Get market sectors
// @route   GET /api/stocks/sectors
// @access  Public
router.get('/sectors', optionalAuth, asyncHandler(async (req, res) => {
  const { data: sectors, error } = await supabaseAdmin
    .from('stocks')
    .select('sector, count(*)')
    .eq('is_active', true)
    .not('sector', 'is', null)
    .group('sector')
    .order('count', { ascending: false });

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch sectors'
    });
  }

  res.json({
    success: true,
    data: sectors
  });
}));

export default router;
