import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get ML predictions for a stock
// @route   GET /api/ml/predictions/:symbol
// @access  Public
router.get('/predictions/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { 
    modelType, 
    predictionType = 'price', 
    horizon = '30d',
    limit = 10 
  } = req.query;

  // Get stock ID
  const { data: stock, error: stockError } = await supabaseAdmin
    .from('stocks')
    .select('id, symbol, name')
    .eq('symbol', symbol.toUpperCase())
    .single();

  if (stockError || !stock) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  let query = supabaseAdmin
    .from('ml_predictions')
    .select('*')
    .eq('stock_id', stock.id)
    .eq('prediction_type', predictionType)
    .order('prediction_date', { ascending: false })
    .limit(parseInt(limit));

  if (modelType) {
    query = query.eq('model_type', modelType);
  }

  if (horizon) {
    query = query.eq('prediction_horizon', horizon);
  }

  const { data: predictions, error } = await query;

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch predictions'
    });
  }

  res.json({
    success: true,
    data: {
      stock: {
        symbol: stock.symbol,
        name: stock.name
      },
      predictions: predictions || [],
      filters: {
        modelType,
        predictionType,
        horizon
      }
    }
  });
}));

// @desc    Get prediction accuracy metrics
// @route   GET /api/ml/accuracy/:symbol
// @access  Public
router.get('/accuracy/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { modelType, horizon = '30d' } = req.query;

  // Get stock ID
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

  let query = supabaseAdmin
    .from('ml_predictions')
    .select('*')
    .eq('stock_id', stock.id)
    .eq('prediction_horizon', horizon)
    .not('actual_value', 'is', null)
    .lte('target_date', new Date().toISOString().split('T')[0]);

  if (modelType) {
    query = query.eq('model_type', modelType);
  }

  const { data: predictions, error } = await query;

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch prediction accuracy data'
    });
  }

  // Calculate accuracy metrics
  const accuracyMetrics = {};

  if (predictions && predictions.length > 0) {
    const groupedByModel = predictions.reduce((acc, pred) => {
      if (!acc[pred.model_type]) {
        acc[pred.model_type] = [];
      }
      acc[pred.model_type].push(pred);
      return acc;
    }, {});

    Object.keys(groupedByModel).forEach(model => {
      const modelPredictions = groupedByModel[model];
      const errors = modelPredictions.map(p => {
        const predicted = parseFloat(p.predicted_value);
        const actual = parseFloat(p.actual_value);
        return Math.abs(predicted - actual) / actual;
      });

      const meanAbsoluteError = errors.reduce((sum, err) => sum + err, 0) / errors.length;
      const accuracy = Math.max(0, (1 - meanAbsoluteError) * 100);

      accuracyMetrics[model] = {
        totalPredictions: modelPredictions.length,
        meanAbsolutePercentageError: meanAbsoluteError * 100,
        accuracy: accuracy,
        averageConfidence: modelPredictions.reduce((sum, p) => sum + parseFloat(p.confidence_score || 0), 0) / modelPredictions.length
      };
    });
  }

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      horizon,
      accuracyMetrics,
      totalPredictions: predictions?.length || 0
    }
  });
}));

// @desc    Get available ML models and their performance
// @route   GET /api/ml/models
// @access  Public
router.get('/models', optionalAuth, asyncHandler(async (req, res) => {
  const { data: modelStats, error } = await supabaseAdmin
    .from('ml_predictions')
    .select('model_type, prediction_type, prediction_horizon, confidence_score')
    .not('confidence_score', 'is', null);

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch model statistics'
    });
  }

  // Group and calculate statistics
  const modelSummary = {};

  if (modelStats && modelStats.length > 0) {
    modelStats.forEach(pred => {
      const key = `${pred.model_type}_${pred.prediction_type}_${pred.prediction_horizon}`;
      
      if (!modelSummary[key]) {
        modelSummary[key] = {
          modelType: pred.model_type,
          predictionType: pred.prediction_type,
          predictionHorizon: pred.prediction_horizon,
          totalPredictions: 0,
          averageConfidence: 0,
          confidenceScores: []
        };
      }

      modelSummary[key].totalPredictions++;
      modelSummary[key].confidenceScores.push(parseFloat(pred.confidence_score));
    });

    // Calculate averages
    Object.keys(modelSummary).forEach(key => {
      const model = modelSummary[key];
      model.averageConfidence = model.confidenceScores.reduce((sum, score) => sum + score, 0) / model.confidenceScores.length;
      delete model.confidenceScores; // Remove raw data
    });
  }

  res.json({
    success: true,
    data: {
      availableModels: Object.values(modelSummary),
      totalModels: Object.keys(modelSummary).length
    }
  });
}));

// @desc    Get prediction trends for multiple stocks
// @route   GET /api/ml/trends
// @access  Public
router.get('/trends', optionalAuth, asyncHandler(async (req, res) => {
  const { 
    symbols, 
    modelType = 'random_forest', 
    predictionType = 'price',
    horizon = '30d',
    limit = 50 
  } = req.query;

  if (!symbols) {
    return res.status(400).json({
      success: false,
      message: 'Symbols parameter is required'
    });
  }

  const symbolList = symbols.split(',').map(s => s.trim().toUpperCase());

  // Get stock IDs
  const { data: stocks } = await supabaseAdmin
    .from('stocks')
    .select('id, symbol, name')
    .in('symbol', symbolList);

  if (!stocks || stocks.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'No stocks found for provided symbols'
    });
  }

  const stockIds = stocks.map(s => s.id);

  // Get latest predictions for each stock
  const { data: predictions, error } = await supabaseAdmin
    .from('ml_predictions')
    .select(`
      *,
      stocks!inner(symbol, name)
    `)
    .in('stock_id', stockIds)
    .eq('model_type', modelType)
    .eq('prediction_type', predictionType)
    .eq('prediction_horizon', horizon)
    .order('prediction_date', { ascending: false })
    .limit(parseInt(limit));

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch prediction trends'
    });
  }

  // Group by stock symbol and get latest prediction
  const trendData = {};
  
  if (predictions) {
    predictions.forEach(pred => {
      const symbol = pred.stocks.symbol;
      if (!trendData[symbol] || new Date(pred.prediction_date) > new Date(trendData[symbol].prediction_date)) {
        trendData[symbol] = {
          symbol: pred.stocks.symbol,
          name: pred.stocks.name,
          prediction: {
            value: pred.predicted_value,
            confidence: pred.confidence_score,
            predictionDate: pred.prediction_date,
            targetDate: pred.target_date,
            modelType: pred.model_type
          }
        };
      }
    });
  }

  res.json({
    success: true,
    data: {
      trends: Object.values(trendData),
      filters: {
        modelType,
        predictionType,
        horizon
      },
      requestedSymbols: symbolList,
      foundSymbols: stocks.map(s => s.symbol)
    }
  });
}));

// @desc    Generate new prediction (mock endpoint for demo)
// @route   POST /api/ml/predict/:symbol
// @access  Public
router.post('/predict/:symbol', optionalAuth, asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { 
    modelType = 'random_forest', 
    predictionType = 'price', 
    horizon = '30d' 
  } = req.body;

  // Get stock
  const { data: stock } = await supabaseAdmin
    .from('stocks')
    .select('id, symbol, name')
    .eq('symbol', symbol.toUpperCase())
    .single();

  if (!stock) {
    return res.status(404).json({
      success: false,
      message: 'Stock not found'
    });
  }

  // Get latest stock price for baseline
  const { data: latestPrice } = await supabaseAdmin
    .from('stock_prices')
    .select('price')
    .eq('stock_id', stock.id)
    .order('timestamp', { ascending: false })
    .limit(1)
    .single();

  // Generate mock prediction (in real implementation, this would call ML service)
  const basePrice = latestPrice?.price || 100;
  const randomFactor = (Math.random() - 0.5) * 0.2; // ±10% variation
  const predictedValue = basePrice * (1 + randomFactor);
  const confidence = Math.random() * 0.3 + 0.7; // 70-100% confidence

  // Calculate target date
  const targetDate = new Date();
  switch (horizon) {
    case '1d':
      targetDate.setDate(targetDate.getDate() + 1);
      break;
    case '7d':
      targetDate.setDate(targetDate.getDate() + 7);
      break;
    case '30d':
      targetDate.setDate(targetDate.getDate() + 30);
      break;
    case '90d':
      targetDate.setDate(targetDate.getDate() + 90);
      break;
    case '1y':
      targetDate.setFullYear(targetDate.getFullYear() + 1);
      break;
  }

  // Save prediction
  const { data: prediction, error } = await supabaseAdmin
    .from('ml_predictions')
    .insert([{
      stock_id: stock.id,
      model_type: modelType,
      prediction_type: predictionType,
      prediction_horizon: horizon,
      predicted_value: predictedValue,
      confidence_score: confidence,
      prediction_date: new Date().toISOString().split('T')[0],
      target_date: targetDate.toISOString().split('T')[0],
      model_version: '1.0.0',
      features_used: {
        historical_prices: true,
        volume: true,
        technical_indicators: true,
        market_sentiment: true
      }
    }])
    .select()
    .single();

  if (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save prediction'
    });
  }

  res.status(201).json({
    success: true,
    message: 'Prediction generated successfully',
    data: {
      stock: {
        symbol: stock.symbol,
        name: stock.name
      },
      prediction: {
        id: prediction.id,
        predictedValue: prediction.predicted_value,
        confidence: prediction.confidence_score,
        modelType: prediction.model_type,
        predictionType: prediction.prediction_type,
        horizon: prediction.prediction_horizon,
        predictionDate: prediction.prediction_date,
        targetDate: prediction.target_date
      }
    }
  });
}));

export default router;
