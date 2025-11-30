import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', asyncHandler(async (req, res) => {
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('user_id', req.user.id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile'
    });
  }

  res.json({
    success: true,
    data: {
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        firstName: req.user.first_name,
        lastName: req.user.last_name,
        subscriptionType: req.user.subscription_type,
        createdAt: req.user.created_at
      },
      profile: profile || null
    }
  });
}));

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', [
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('dateOfBirth').optional().isDate().withMessage('Invalid date of birth'),
  body('country').optional().isLength({ min: 2, max: 50 }).withMessage('Country must be 2-50 characters'),
  body('timezone').optional().isLength({ min: 1, max: 50 }).withMessage('Invalid timezone'),
  body('investmentExperience').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid investment experience'),
  body('riskTolerance').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid risk tolerance'),
  body('investmentGoals').optional().isLength({ max: 1000 }).withMessage('Investment goals too long'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const {
    phone,
    dateOfBirth,
    country,
    timezone,
    investmentExperience,
    riskTolerance,
    investmentGoals
  } = req.body;

  const profileData = {
    user_id: req.user.id,
    phone,
    date_of_birth: dateOfBirth,
    country,
    timezone,
    investment_experience: investmentExperience,
    risk_tolerance: riskTolerance,
    investment_goals: investmentGoals
  };

  // Remove undefined values
  Object.keys(profileData).forEach(key => {
    if (profileData[key] === undefined) {
      delete profileData[key];
    }
  });

  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .upsert(profileData, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: profile
  });
}));

// @desc    Get user dashboard data
// @route   GET /api/users/dashboard
// @access  Private
router.get('/dashboard', asyncHandler(async (req, res) => {
  try {
    // Get user's portfolios with basic info
    const { data: portfolios } = await supabaseAdmin
      .from('portfolios')
      .select(`
        id,
        name,
        total_value,
        cash_balance,
        is_default,
        portfolio_holdings (
          quantity,
          market_value,
          unrealized_gain_loss,
          stocks (symbol, name, sector)
        )
      `)
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false });

    // Get recent transactions
    const { data: recentTransactions } = await supabaseAdmin
      .from('transactions')
      .select(`
        *,
        stocks (symbol, name),
        portfolios (name)
      `)
      .eq('user_id', req.user.id)
      .order('transaction_date', { ascending: false })
      .limit(10);

    // Get user's watchlists
    const { data: watchlists } = await supabaseAdmin
      .from('watchlists')
      .select(`
        id,
        name,
        is_default,
        watchlist_items (
          stocks (symbol, name, sector)
        )
      `)
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false });

    // Get active alerts
    const { data: alerts } = await supabaseAdmin
      .from('alerts')
      .select(`
        *,
        stocks (symbol, name)
      `)
      .eq('user_id', req.user.id)
      .eq('is_active', true)
      .eq('is_triggered', false)
      .limit(5);

    // Calculate summary statistics
    const totalPortfolioValue = portfolios?.reduce((sum, p) => sum + parseFloat(p.total_value || 0), 0) || 0;
    const totalUnrealizedGainLoss = portfolios?.reduce((sum, p) => {
      return sum + (p.portfolio_holdings?.reduce((holdingSum, h) => 
        holdingSum + parseFloat(h.unrealized_gain_loss || 0), 0) || 0);
    }, 0) || 0;

    const totalHoldings = portfolios?.reduce((sum, p) => sum + (p.portfolio_holdings?.length || 0), 0) || 0;
    const totalWatchlistItems = watchlists?.reduce((sum, w) => sum + (w.watchlist_items?.length || 0), 0) || 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalPortfolioValue,
          totalUnrealizedGainLoss,
          totalUnrealizedGainLossPercent: totalPortfolioValue > 0 ? (totalUnrealizedGainLoss / totalPortfolioValue) * 100 : 0,
          totalHoldings,
          totalWatchlistItems,
          activeAlerts: alerts?.length || 0
        },
        portfolios: portfolios || [],
        recentTransactions: recentTransactions || [],
        watchlists: watchlists || [],
        alerts: alerts || []
      }
    });

  } catch (error) {
    console.error('Dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
}));

// @desc    Update user settings
// @route   PUT /api/users/settings
// @access  Private
router.put('/settings', [
  body('firstName').optional().isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters'),
  body('lastName').optional().isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters'),
  body('email').optional().isEmail().withMessage('Invalid email address'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { firstName, lastName, email } = req.body;

  const updateData = {};
  if (firstName !== undefined) updateData.first_name = firstName;
  if (lastName !== undefined) updateData.last_name = lastName;
  if (email !== undefined) {
    // Check if email is already taken by another user
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', email)
      .neq('id', req.user.id)
      .single();

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email is already taken'
      });
    }
    updateData.email = email;
  }

  if (Object.keys(updateData).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid fields to update'
    });
  }

  const { data: user, error } = await supabaseAdmin
    .from('users')
    .update(updateData)
    .eq('id', req.user.id)
    .select('id, username, email, first_name, last_name, subscription_type')
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update user settings'
    });
  }

  res.json({
    success: true,
    message: 'Settings updated successfully',
    data: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      subscriptionType: user.subscription_type
    }
  });
}));

// @desc    Get user activity/statistics
// @route   GET /api/users/activity
// @access  Private
router.get('/activity', asyncHandler(async (req, res) => {
  const { period = '30' } = req.query; // days
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(period));

  try {
    // Get transaction statistics
    const { data: transactionStats } = await supabaseAdmin
      .from('transactions')
      .select('transaction_type, total_amount, transaction_date')
      .eq('user_id', req.user.id)
      .gte('transaction_date', startDate.toISOString());

    // Get API usage statistics
    const { data: apiUsage } = await supabaseAdmin
      .from('api_usage')
      .select('endpoint, created_at')
      .eq('user_id', req.user.id)
      .gte('created_at', startDate.toISOString());

    // Calculate statistics
    const totalTransactions = transactionStats?.length || 0;
    const totalBuyTransactions = transactionStats?.filter(t => t.transaction_type === 'buy').length || 0;
    const totalSellTransactions = transactionStats?.filter(t => t.transaction_type === 'sell').length || 0;
    const totalTradeValue = transactionStats?.reduce((sum, t) => sum + parseFloat(t.total_amount), 0) || 0;

    const dailyApiCalls = apiUsage?.reduce((acc, call) => {
      const date = new Date(call.created_at).toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {}) || {};

    res.json({
      success: true,
      data: {
        period: parseInt(period),
        transactions: {
          total: totalTransactions,
          buys: totalBuyTransactions,
          sells: totalSellTransactions,
          totalValue: totalTradeValue
        },
        apiUsage: {
          totalCalls: apiUsage?.length || 0,
          dailyBreakdown: dailyApiCalls
        },
        recentActivity: transactionStats?.slice(0, 10) || []
      }
    });

  } catch (error) {
    console.error('Activity fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user activity'
    });
  }
}));

export default router;
