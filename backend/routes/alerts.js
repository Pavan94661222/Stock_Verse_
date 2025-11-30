import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// @desc    Get user alerts
// @route   GET /api/alerts
// @access  Private
router.get('/', asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    isActive, 
    isTriggered,
    alertType 
  } = req.query;
  
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('alerts')
    .select(`
      *,
      stocks (symbol, name)
    `, { count: 'exact' })
    .eq('user_id', req.user.id)
    .range(offset, offset + limit - 1)
    .order('created_at', { ascending: false });

  if (isActive !== undefined) {
    query = query.eq('is_active', isActive === 'true');
  }

  if (isTriggered !== undefined) {
    query = query.eq('is_triggered', isTriggered === 'true');
  }

  if (alertType) {
    query = query.eq('alert_type', alertType);
  }

  const { data: alerts, error, count } = await query;

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch alerts'
    });
  }

  res.json({
    success: true,
    data: alerts,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: count,
      pages: Math.ceil(count / limit)
    }
  });
}));

// @desc    Get alert by ID
// @route   GET /api/alerts/:id
// @access  Private
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: alert, error } = await supabaseAdmin
    .from('alerts')
    .select(`
      *,
      stocks (symbol, name, sector)
    `)
    .eq('id', id)
    .eq('user_id', req.user.id)
    .single();

  if (error || !alert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  res.json({
    success: true,
    data: alert
  });
}));

// @desc    Create new alert
// @route   POST /api/alerts
// @access  Private
router.post('/', [
  body('alertType').isIn(['price_above', 'price_below', 'volume_spike', 'news', 'earnings', 'custom']).withMessage('Invalid alert type'),
  body('stockSymbol').optional().isLength({ min: 1, max: 10 }).withMessage('Invalid stock symbol'),
  body('conditionValue').optional().isNumeric().withMessage('Condition value must be numeric'),
  body('message').isLength({ min: 1, max: 500 }).withMessage('Message must be 1-500 characters'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { alertType, stockSymbol, conditionValue, message } = req.body;

  let stockId = null;
  if (stockSymbol) {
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
    stockId = stock.id;
  }

  // Validate condition value for price alerts
  if (['price_above', 'price_below'].includes(alertType) && (!conditionValue || conditionValue <= 0)) {
    return res.status(400).json({
      success: false,
      message: 'Condition value is required for price alerts and must be greater than 0'
    });
  }

  // Check alert limit per user
  const { count } = await supabaseAdmin
    .from('alerts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.user.id)
    .eq('is_active', true);

  const maxAlerts = 50; // Could be from system_settings or user subscription
  if (count >= maxAlerts) {
    return res.status(400).json({
      success: false,
      message: `Maximum ${maxAlerts} active alerts allowed`
    });
  }

  const { data: alert, error } = await supabaseAdmin
    .from('alerts')
    .insert([{
      user_id: req.user.id,
      stock_id: stockId,
      alert_type: alertType,
      condition_value: conditionValue,
      message
    }])
    .select(`
      *,
      stocks (symbol, name)
    `)
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create alert'
    });
  }

  res.status(201).json({
    success: true,
    message: 'Alert created successfully',
    data: alert
  });
}));

// @desc    Update alert
// @route   PUT /api/alerts/:id
// @access  Private
router.put('/:id', [
  body('alertType').optional().isIn(['price_above', 'price_below', 'volume_spike', 'news', 'earnings', 'custom']).withMessage('Invalid alert type'),
  body('conditionValue').optional().isNumeric().withMessage('Condition value must be numeric'),
  body('message').optional().isLength({ min: 1, max: 500 }).withMessage('Message must be 1-500 characters'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { id } = req.params;
  const { alertType, conditionValue, message, isActive } = req.body;

  // Verify alert ownership
  const { data: existingAlert } = await supabaseAdmin
    .from('alerts')
    .select('*')
    .eq('id', id)
    .eq('user_id', req.user.id)
    .single();

  if (!existingAlert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  const updateData = {};
  if (alertType !== undefined) updateData.alert_type = alertType;
  if (conditionValue !== undefined) updateData.condition_value = conditionValue;
  if (message !== undefined) updateData.message = message;
  if (isActive !== undefined) updateData.is_active = isActive;

  // Validate condition value for price alerts
  if (updateData.alert_type && ['price_above', 'price_below'].includes(updateData.alert_type)) {
    const finalConditionValue = updateData.condition_value !== undefined ? updateData.condition_value : existingAlert.condition_value;
    if (!finalConditionValue || finalConditionValue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Condition value is required for price alerts and must be greater than 0'
      });
    }
  }

  const { data: alert, error } = await supabaseAdmin
    .from('alerts')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select(`
      *,
      stocks (symbol, name)
    `)
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update alert'
    });
  }

  res.json({
    success: true,
    message: 'Alert updated successfully',
    data: alert
  });
}));

// @desc    Delete alert
// @route   DELETE /api/alerts/:id
// @access  Private
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { error } = await supabaseAdmin
    .from('alerts')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id);

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete alert'
    });
  }

  res.json({
    success: true,
    message: 'Alert deleted successfully'
  });
}));

// @desc    Trigger alert (admin/system use)
// @route   POST /api/alerts/:id/trigger
// @access  Private
router.post('/:id/trigger', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: alert, error } = await supabaseAdmin
    .from('alerts')
    .update({
      is_triggered: true,
      triggered_at: new Date().toISOString(),
      is_active: false // Deactivate after triggering
    })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select(`
      *,
      stocks (symbol, name)
    `)
    .single();

  if (error || !alert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found or failed to trigger'
    });
  }

  // Here you would typically send notification (email, push, etc.)
  // For now, we'll just return success

  res.json({
    success: true,
    message: 'Alert triggered successfully',
    data: alert
  });
}));

// @desc    Get alert statistics
// @route   GET /api/alerts/stats
// @access  Private
router.get('/stats', asyncHandler(async (req, res) => {
  try {
    // Get alert counts by type and status
    const { data: alertStats } = await supabaseAdmin
      .from('alerts')
      .select('alert_type, is_active, is_triggered')
      .eq('user_id', req.user.id);

    if (!alertStats) {
      return res.json({
        success: true,
        data: {
          total: 0,
          active: 0,
          triggered: 0,
          byType: {}
        }
      });
    }

    const stats = {
      total: alertStats.length,
      active: alertStats.filter(a => a.is_active).length,
      triggered: alertStats.filter(a => a.is_triggered).length,
      byType: {}
    };

    // Group by alert type
    alertStats.forEach(alert => {
      if (!stats.byType[alert.alert_type]) {
        stats.byType[alert.alert_type] = {
          total: 0,
          active: 0,
          triggered: 0
        };
      }
      
      stats.byType[alert.alert_type].total++;
      if (alert.is_active) stats.byType[alert.alert_type].active++;
      if (alert.is_triggered) stats.byType[alert.alert_type].triggered++;
    });

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Alert stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch alert statistics'
    });
  }
}));

export default router;
