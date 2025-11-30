import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get market news
// @route   GET /api/news
// @access  Public
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    category, 
    search,
    startDate,
    endDate 
  } = req.query;
  
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('market_news')
    .select('*', { count: 'exact' })
    .range(offset, offset + limit - 1)
    .order('published_at', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  if (search) {
    query = query.or(`headline.ilike.%${search}%,summary.ilike.%${search}%`);
  }

  if (startDate) {
    query = query.gte('published_at', startDate);
  }

  if (endDate) {
    query = query.lte('published_at', endDate);
  }

  const { data: news, error, count } = await query;

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch news'
    });
  }

  res.json({
    success: true,
    data: news,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: count,
      pages: Math.ceil(count / limit)
    }
  });
}));

// @desc    Get news by ID
// @route   GET /api/news/:id
// @access  Public
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: news, error } = await supabaseAdmin
    .from('market_news')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !news) {
    return res.status(404).json({
      success: false,
      message: 'News article not found'
    });
  }

  res.json({
    success: true,
    data: news
  });
}));

// @desc    Get news categories
// @route   GET /api/news/categories
// @access  Public
router.get('/categories', optionalAuth, asyncHandler(async (req, res) => {
  const { data: categories, error } = await supabaseAdmin
    .from('market_news')
    .select('category, count(*)')
    .not('category', 'is', null)
    .group('category')
    .order('count', { ascending: false });

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }

  res.json({
    success: true,
    data: categories
  });
}));

// @desc    Get trending news (high impact/sentiment)
// @route   GET /api/news/trending
// @access  Public
router.get('/trending', optionalAuth, asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const { data: news, error } = await supabaseAdmin
    .from('market_news')
    .select('*')
    .not('impact_score', 'is', null)
    .gte('impact_score', 0.7)
    .order('impact_score', { ascending: false })
    .order('published_at', { ascending: false })
    .limit(parseInt(limit));

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch trending news'
    });
  }

  res.json({
    success: true,
    data: news
  });
}));

// @desc    Get news by stock symbol
// @route   GET /api/news/stocks/:symbol
// @access  Public
router.get('/stocks/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { limit = 10 } = req.query;

  const { data: news, error } = await supabaseAdmin
    .from('market_news')
    .select('*')
    .contains('related_stocks', [symbol.toUpperCase()])
    .order('published_at', { ascending: false })
    .limit(parseInt(limit));

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch stock news'
    });
  }

  res.json({
    success: true,
    data: news,
    symbol: symbol.toUpperCase()
  });
}));

export default router;
