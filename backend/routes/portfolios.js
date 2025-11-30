import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// @desc    Get user portfolios
// @route   GET /api/portfolios
// @access  Private
router.get('/', asyncHandler(async (req, res) => {
  const { data: portfolios, error } = await supabaseAdmin
    .from('portfolios')
    .select(`
      *,
      portfolio_holdings (
        *,
        stocks (symbol, name, sector)
      )
    `)
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch portfolios'
    });
  }

  res.json({
    success: true,
    data: portfolios
  });
}));

// @desc    Get portfolio by ID
// @route   GET /api/portfolios/:id
// @access  Private
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: portfolio, error } = await supabaseAdmin
    .from('portfolios')
    .select(`
      *,
      portfolio_holdings (
        *,
        stocks (symbol, name, sector, exchange)
      ),
      transactions (
        *,
        stocks (symbol, name)
      )
    `)
    .eq('id', id)
    .eq('user_id', req.user.id)
    .single();

  if (error || !portfolio) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio not found'
    });
  }

  res.json({
    success: true,
    data: portfolio
  });
}));

// @desc    Create new portfolio
// @route   POST /api/portfolios
// @access  Private
router.post('/', [
  body('name').notEmpty().withMessage('Portfolio name is required'),
  body('description').optional(),
  body('cashBalance').optional().isNumeric().withMessage('Cash balance must be a number'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { name, description, cashBalance = 0 } = req.body;

  // Check portfolio limit
  const { count } = await supabaseAdmin
    .from('portfolios')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.user.id);

  const maxPortfolios = 10; // Could be from system_settings
  if (count >= maxPortfolios) {
    return res.status(400).json({
      success: false,
      message: `Maximum ${maxPortfolios} portfolios allowed`
    });
  }

  const { data: portfolio, error } = await supabaseAdmin
    .from('portfolios')
    .insert([{
      user_id: req.user.id,
      name,
      description,
      cash_balance: cashBalance,
      total_value: cashBalance
    }])
    .select()
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create portfolio'
    });
  }

  res.status(201).json({
    success: true,
    message: 'Portfolio created successfully',
    data: portfolio
  });
}));

// @desc    Update portfolio
// @route   PUT /api/portfolios/:id
// @access  Private
router.put('/:id', [
  body('name').optional().notEmpty().withMessage('Portfolio name cannot be empty'),
  body('description').optional(),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { id } = req.params;
  const { name, description } = req.body;

  const { data: portfolio, error } = await supabaseAdmin
    .from('portfolios')
    .update({ name, description })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select()
    .single();

  if (error || !portfolio) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio not found or update failed'
    });
  }

  res.json({
    success: true,
    message: 'Portfolio updated successfully',
    data: portfolio
  });
}));

// @desc    Delete portfolio
// @route   DELETE /api/portfolios/:id
// @access  Private
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if it's the default portfolio
  const { data: portfolio } = await supabaseAdmin
    .from('portfolios')
    .select('is_default')
    .eq('id', id)
    .eq('user_id', req.user.id)
    .single();

  if (!portfolio) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio not found'
    });
  }

  if (portfolio.is_default) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete default portfolio'
    });
  }

  const { error } = await supabaseAdmin
    .from('portfolios')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id);

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete portfolio'
    });
  }

  res.json({
    success: true,
    message: 'Portfolio deleted successfully'
  });
}));

// @desc    Add stock to portfolio
// @route   POST /api/portfolios/:id/holdings
// @access  Private
router.post('/:id/holdings', [
  body('stockSymbol').notEmpty().withMessage('Stock symbol is required'),
  body('quantity').isFloat({ gt: 0 }).withMessage('Quantity must be greater than 0'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('transactionType').isIn(['buy', 'sell']).withMessage('Transaction type must be buy or sell'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { id: portfolioId } = req.params;
  const { stockSymbol, quantity, price, transactionType, fees = 0 } = req.body;

  // Verify portfolio ownership
  const { data: portfolio } = await supabaseAdmin
    .from('portfolios')
    .select('id')
    .eq('id', portfolioId)
    .eq('user_id', req.user.id)
    .single();

  if (!portfolio) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio not found'
    });
  }

  // Get stock ID
  const { data: stock } = await supabaseAdmin
    .from('stocks')
    .select('id')
    .eq('symbol', stockSymbol.toUpperCase())
    .single();

  if (!stock) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  try {
    // Call the add_transaction function
    const { data: transactionId, error } = await supabaseAdmin
      .rpc('add_transaction', {
        p_user_id: req.user.id,
        p_portfolio_id: portfolioId,
        p_stock_id: stock.id,
        p_transaction_type: transactionType,
        p_quantity: quantity,
        p_price: price,
        p_fees: fees
      });

    if (error) {
      throw error;
    }

    // Update portfolio values
    await supabaseAdmin
      .rpc('update_portfolio_values', {
        p_portfolio_id: portfolioId
      });

    res.status(201).json({
      success: true,
      message: `${transactionType} transaction completed successfully`,
      transactionId
    });

  } catch (error) {
    console.error('Transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process transaction'
    });
  }
}));

// @desc    Get portfolio performance
// @route   GET /api/portfolios/:id/performance
// @access  Private
router.get('/:id/performance', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { period = '1M' } = req.query;

  // Verify portfolio ownership
  const { data: portfolio } = await supabaseAdmin
    .from('portfolios')
    .select('id, total_value, cash_balance')
    .eq('id', id)
    .eq('user_id', req.user.id)
    .single();

  if (!portfolio) {
    return res.status(404).json({
      success: false,
      message: 'Portfolio not found'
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
    default:
      startDate.setMonth(endDate.getMonth() - 1);
  }

  // Get transactions in period
  const { data: transactions } = await supabaseAdmin
    .from('transactions')
    .select(`
      *,
      stocks (symbol, name)
    `)
    .eq('portfolio_id', id)
    .gte('transaction_date', startDate.toISOString())
    .lte('transaction_date', endDate.toISOString())
    .order('transaction_date', { ascending: true });

  // Get current holdings
  const { data: holdings } = await supabaseAdmin
    .from('portfolio_holdings')
    .select(`
      *,
      stocks (symbol, name)
    `)
    .eq('portfolio_id', id);

  // Calculate performance metrics
  const totalInvested = transactions
    ?.filter(t => t.transaction_type === 'buy')
    .reduce((sum, t) => sum + parseFloat(t.total_amount), 0) || 0;

  const totalRealized = transactions
    ?.filter(t => t.transaction_type === 'sell')
    .reduce((sum, t) => sum + parseFloat(t.total_amount), 0) || 0;

  const totalUnrealized = holdings
    ?.reduce((sum, h) => sum + parseFloat(h.unrealized_gain_loss || 0), 0) || 0;

  const totalGainLoss = totalRealized + totalUnrealized - totalInvested;
  const totalGainLossPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

  res.json({
    success: true,
    data: {
      portfolio: {
        id: portfolio.id,
        totalValue: portfolio.total_value,
        cashBalance: portfolio.cash_balance
      },
      performance: {
        period,
        totalInvested,
        totalRealized,
        totalUnrealized,
        totalGainLoss,
        totalGainLossPercent,
        transactions: transactions || [],
        holdings: holdings || []
      }
    }
  });
}));

export default router;
