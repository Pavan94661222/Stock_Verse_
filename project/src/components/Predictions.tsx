import React, { useState, useEffect } from 'react';
import { TrendingUp, Brain, Target, BarChart3, RefreshCw, Activity, Zap, AlertTriangle, Sparkles } from 'lucide-react';
import Plot from 'react-plotly.js';
import { Bar, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement,
  RadialLinearScale
} from 'chart.js';
import axios from 'axios';
import { ComprehensiveMLSystem, StockDataPoint } from '../services/advancedMLPredictions';
import { GoogleGenerativeAI } from '@google/generative-ai';

// RapidAPI Alpha Vantage configuration for Predictions
const RAPIDAPI_KEY = 'bf04dda054mshc542a0c6a2eb790p1ce5fajsnd50854022bba';
const RAPIDAPI_HOST = 'alpha-vantage.p.rapidapi.com';
const ALPHA_VANTAGE_BASE_URL = 'https://alpha-vantage.p.rapidapi.com/query';

// Gemini AI configuration for enhanced insights
const GEMINI_API_KEY = 'AIzaSyC7MUrP5MIxIMcdSTAuXNXdnLS3fXOLsxY';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement,
  RadialLinearScale
);

interface PredictionsProps {
  darkMode: boolean;
}

const Predictions: React.FC<PredictionsProps> = ({ darkMode }) => {
  const [selectedStock, setSelectedStock] = useState('AAPL');
  const [mlAnalysis, setMlAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('ensemble');
  const [mlSystem] = useState(new ComprehensiveMLSystem());
  const [aiInsights, setAiInsights] = useState<string>('');
  const [loadingInsights, setLoadingInsights] = useState(false);

  const stockOptions = [
    ['AAPL', 'Apple Inc.'],
    ['MSFT', 'Microsoft Corp.'],
    ['GOOGL', 'Alphabet Inc.'],
    ['AMZN', 'Amazon.com Inc.'],
    ['META', 'Meta Platforms Inc.'],
    ['NVDA', 'NVIDIA Corp.'],
    ['TSLA', 'Tesla Inc.'],
    ['NFLX', 'Netflix Inc.'],
    ['ADBE', 'Adobe Inc.'],
    ['CRM', 'Salesforce Inc.'],
    ['JPM', 'JPMorgan Chase & Co.'],
    ['GS', 'Goldman Sachs Group Inc.'],
    ['MS', 'Morgan Stanley'],
    ['BAC', 'Bank of America Corp.'],
    ['WFC', 'Wells Fargo & Co.'],
    ['F', 'Ford Motor Co.'],
    ['GM', 'General Motors Co.'],
    ['JNJ', 'Johnson & Johnson'],
    ['PFE', 'Pfizer Inc.'],
    ['MRNA', 'Moderna Inc.'],
    ['LLY', 'Eli Lilly and Co.'],
    ['XOM', 'ExxonMobil Corp.'],
    ['CVX', 'Chevron Corp.'],
    ['PG', 'Procter & Gamble Co.'],
    ['KO', 'Coca-Cola Co.'],
    ['PEP', 'PepsiCo Inc.'],
    ['MCD', "McDonald's Corp."],
    ['WMT', 'Walmart Inc.'],
    ['NKE', 'Nike Inc.'],
    ['DIS', 'The Walt Disney Co.']
  ];

  const modelOptions = [
    { value: 'ensemble', label: 'Ensemble (All Models)', icon: Brain },
    { value: 'LSTM Neural Network', label: 'LSTM Neural Network', icon: Zap },
    { value: 'GRU Neural Network', label: 'GRU Neural Network', icon: Activity },
    { value: 'Random Forest', label: 'Random Forest', icon: Target },
    { value: 'K-Nearest Neighbors', label: 'K-Nearest Neighbors', icon: BarChart3 },
    { value: 'Linear Regression', label: 'Linear Regression', icon: TrendingUp },
    { value: 'Polynomial Regression', label: 'Polynomial Regression', icon: TrendingUp }
  ];

  // Generate AI-powered insights using Gemini
  const generateAIInsights = async (analysis: any, stockData: StockDataPoint[]) => {
    setLoadingInsights(true);
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      
      const latestPrice = stockData[stockData.length - 1]?.close || 0;
      const priceChange = stockData.length > 1 ? ((latestPrice - stockData[stockData.length - 2].close) / stockData[stockData.length - 2].close * 100) : 0;
      
      const prompt = `You are an expert financial analyst and ML prediction specialist. Analyze the following comprehensive ML prediction data for ${selectedStock} and provide actionable insights.

**Current Market Data:**
- Latest Price: $${latestPrice.toFixed(2)}
- Price Change: ${priceChange.toFixed(2)}%
- Data Points Analyzed: ${stockData.length}

**ML Model Predictions (Next Day):**
${analysis.predictions.modelPredictions.map((pred: any) => 
  `- ${pred.modelName}: $${pred.nextDayPrice.toFixed(2)} (Confidence: ${pred.confidence.toFixed(1)}%, Accuracy: ${(pred.accuracy * 100).toFixed(1)}%)`
).join('\n')}

**Ensemble Prediction:**
- Weighted Price: $${analysis.predictions.weightedPrice.toFixed(2)}
- Average Confidence: ${analysis.predictions.averageConfidence.toFixed(1)}%
- Consensus Trend: ${analysis.predictions.consensusTrend.toUpperCase()}

**Trend Analysis:**
- Classification: ${analysis.trendClassification.trend.toUpperCase()}
- Confidence: ${analysis.trendClassification.confidence.toFixed(1)}%
- Strength: ${analysis.trendClassification.strength.toFixed(2)}

**Anomaly Detection:**
- Status: ${analysis.anomalyDetection.isAnomaly ? 'ANOMALY DETECTED' : 'NORMAL'}
- Anomaly Score: ${analysis.anomalyDetection.anomalyScore.toFixed(3)}
- Explanation: ${analysis.anomalyDetection.explanation}

**Technical Indicators:**
- Volatility Forecast: ${analysis.predictions.volatilityForecast.toFixed(2)}%

Provide a CONCISE analysis in the following format. Keep each section SHORT (2-4 bullet points max):

## 1. Best Model
- Name the most reliable model with confidence % and accuracy %
- One sentence why it's best

## 2. Price Target
- Next day target price
- 7-day target price
- Key support/resistance levels

## 3. Risk & Volatility
- Main downside risk
- Volatility level (${analysis.predictions.volatilityForecast.toFixed(1)}%)

## 4. Trading Action
- BUY/HOLD/SELL
- Entry price
- Stop-loss price

## 5. Key Insight
- One critical pattern or alert to watch

## 6. Best Model for Real-Time
- Which model is BEST for live data predictions
- Why it handles real-time data better than others
- Specific advantage for future predictions

Keep it brief and actionable. Maximum 2-3 lines per bullet point.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const insights = response.text();
      
      setAiInsights(insights);
      console.log('✨ AI Insights generated successfully');
    } catch (error: any) {
      console.error('Error generating AI insights:', error);
      setAiInsights('Unable to generate AI insights at this time. Please try again later.');
    } finally {
      setLoadingInsights(false);
    }
  };

  useEffect(() => {
    generatePredictions();
  }, [selectedStock]);

  // Fetch time series data using RapidAPI Alpha Vantage for predictions
  const fetchPredictionTimeSeriesData = async (symbol: string): Promise<StockDataPoint[]> => {
    console.log(`🔍 Fetching data for ${symbol} from Alpha Vantage (RapidAPI)...`);
    console.log(`🔑 Using RapidAPI key: ${RAPIDAPI_KEY.substring(0, 10)}...`);
    
    try {
      const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
        params: {
          function: 'TIME_SERIES_DAILY_ADJUSTED',
          symbol: symbol.toUpperCase(),
          outputsize: 'compact', // Last 100 days
          datatype: 'json'
        },
        headers: {
          'x-rapidapi-key': RAPIDAPI_KEY,
          'x-rapidapi-host': RAPIDAPI_HOST
        },
        timeout: 30000
      });

      console.log(`📊 Alpha Vantage response status:`, response.status);
      console.log(`📊 Alpha Vantage response keys:`, Object.keys(response.data));

      // Check for API errors
      if (response.data['Error Message']) {
        throw new Error(`Alpha Vantage Error: ${response.data['Error Message']}`);
      }

      if (response.data['Note']) {
        throw new Error('API rate limit reached. Please try again later.');
      }

      // Parse the time series data
      const timeSeries = response.data['Time Series (Daily)'];
      
      if (!timeSeries || Object.keys(timeSeries).length === 0) {
        throw new Error(`No time series data found for ${symbol}. The symbol may be invalid.`);
      }

      // Transform Alpha Vantage data to StockDataPoint format
      const stockData: StockDataPoint[] = Object.entries(timeSeries)
        .map(([date, values]: [string, any]) => ({
          date,
          open: parseFloat(values['1. open']),
          high: parseFloat(values['2. high']),
          low: parseFloat(values['3. low']),
          close: parseFloat(values['5. adjusted close']), // Use adjusted close for ML
          volume: parseInt(values['6. volume'])
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      console.log(`✅ Successfully fetched ${stockData.length} data points`);
      return stockData;
    } catch (error: any) {
      if (error.response) {
        console.error(`❌ Alpha Vantage API Error:`, error.response.status, error.response.data);
        if (error.response.status === 403 || error.response.status === 401) {
          throw new Error(`API Authentication Failed: Invalid RapidAPI key.`);
        }
        throw new Error(`Alpha Vantage API returned status ${error.response.status}: ${error.response.data?.error || 'Unknown error'}`);
      }
      throw error;
    }
  };

  const generatePredictions = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log(`Generating predictions for ${selectedStock}...`);
      
      // Fetch real data from dedicated Finnhub API
      const stockData = await fetchPredictionTimeSeriesData(selectedStock);
      
      // Ensure we have enough data
      if (stockData.length < 50) {
        throw new Error(`Insufficient data for ${selectedStock}. Need at least 50 data points, got ${stockData.length}.`);
      }

      console.log(`✅ Fetched ${stockData.length} data points for ${selectedStock}`);

      // Run comprehensive ML analysis
      const analysis = await mlSystem.runComprehensiveAnalysis(stockData);
      setMlAnalysis(analysis);
      
      console.log('Predictions generated successfully:', analysis);
      
      // Generate AI insights after ML analysis
      await generateAIInsights(analysis, stockData);
    } catch (error: any) {
      console.error('Error generating predictions:', error);
      setError(error.message || 'Failed to generate predictions');
    } finally {
      setLoading(false);
    }
  };

  const createCandlestickPredictionChart = () => {
    if (!mlAnalysis) return null;

    try {
      const historicalPrices = mlAnalysis.historicalData || [];
      
      // Get last 30 days of historical OHLC data
      const historicalCandles = historicalPrices.slice(-30);
      
      // Create predicted candlesticks for next 7 days
      const predictedCandles = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i + 1);
        
        const dayMultiplier = 1 + (i * 0.001);
        const ensemblePrice = mlAnalysis.predictions.weightedPrice * dayMultiplier;
        
        // Create OHLC based on ensemble prediction with realistic spread
        const volatility = 0.01; // 1% daily volatility
        return {
          x: date.toISOString().split('T')[0],
          open: ensemblePrice * (1 - volatility * 0.5),
          high: ensemblePrice * (1 + volatility),
          low: ensemblePrice * (1 - volatility),
          close: ensemblePrice
        };
      });

      // Historical candlesticks
      const historicalTrace = {
        x: historicalCandles.map((d: any) => d.date),
        open: historicalCandles.map((d: any) => d.open),
        high: historicalCandles.map((d: any) => d.high),
        low: historicalCandles.map((d: any) => d.low),
        close: historicalCandles.map((d: any) => d.close),
        type: 'candlestick',
        name: 'Historical',
        increasing: { line: { color: '#10B981' } },
        decreasing: { line: { color: '#EF4444' } }
      };

      // Predicted candlesticks
      const predictedTrace = {
        x: predictedCandles.map((d: any) => d.x),
        open: predictedCandles.map((d: any) => d.open),
        high: predictedCandles.map((d: any) => d.high),
        low: predictedCandles.map((d: any) => d.low),
        close: predictedCandles.map((d: any) => d.close),
        type: 'candlestick',
        name: 'Predicted (Ensemble)',
        increasing: { line: { color: '#8B5CF6', dash: 'dash' } },
        decreasing: { line: { color: '#F59E0B', dash: 'dash' } }
      };

      return (
        <Plot
          data={[historicalTrace, predictedTrace]}
          layout={{
            title: `${selectedStock} - Historical & Predicted Candlesticks`,
            xaxis: { 
              title: 'Date',
              type: 'date',
              rangeslider: { visible: false }
            },
            yaxis: { title: 'Price ($)' },
            paper_bgcolor: darkMode ? '#1F2937' : '#FFFFFF',
            plot_bgcolor: darkMode ? '#374151' : '#F9FAFB',
            font: { color: darkMode ? '#FFFFFF' : '#000000' },
            height: 500,
            showlegend: true,
            legend: { x: 0, y: 1 }
          }}
          config={{ responsive: true }}
          style={{ width: '100%' }}
        />
      );
    } catch (error) {
      console.error('Error creating candlestick chart:', error);
      return null;
    }
  };

  const createPredictionChart = () => {
    if (!mlAnalysis) return null;

    try {
      const predictions = mlAnalysis.predictions.modelPredictions;
      const historicalPrices = mlAnalysis.historicalData || [];
      
      // Get actual current price from last historical data point
      const currentPrice = historicalPrices.length > 0 ? historicalPrices[historicalPrices.length - 1].close : mlAnalysis.predictions.weightedPrice;
      
      // Create future prediction points for next 7 days using actual ML predictions
      const futurePoints = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i + 1);
        
        // Use actual model predictions without random noise
        const dayMultiplier = 1 + (i * 0.001); // Small trend continuation
        
        return {
          date: date.toISOString().split('T')[0],
          ensemble: mlAnalysis.predictions.weightedPrice * dayMultiplier,
          lstm: (predictions.find(p => p.modelName === 'LSTM Neural Network')?.nextDayPrice || currentPrice) * dayMultiplier,
          gru: (predictions.find(p => p.modelName === 'GRU Neural Network')?.nextDayPrice || currentPrice) * dayMultiplier,
          rf: (predictions.find(p => p.modelName === 'Random Forest')?.nextDayPrice || currentPrice) * dayMultiplier
        };
      });

      // Use actual historical data from ML analysis (last 30 days)
      const historicalData = historicalPrices.slice(-30).map(d => ({
        date: d.date,
        price: d.close
      }));

      const traces = [
        {
          x: historicalData.map(d => d.date),
          y: historicalData.map(d => d.price),
          type: 'scatter',
          mode: 'lines',
          name: 'Historical Price',
          line: { color: '#3B82F6', width: 2 }
        },
        {
          x: futurePoints.map(p => p.date),
          y: futurePoints.map(p => p.ensemble),
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Ensemble Prediction',
          line: { color: '#10B981', dash: 'dash', width: 3 },
          marker: { color: '#10B981', size: 8 }
        },
        {
          x: futurePoints.map(p => p.date),
          y: futurePoints.map(p => p.lstm),
          type: 'scatter',
          mode: 'lines+markers',
          name: 'LSTM Neural Network',
          line: { color: '#EF4444', dash: 'dot', width: 2 },
          marker: { color: '#EF4444', size: 6 }
        },
        {
          x: futurePoints.map(p => p.date),
          y: futurePoints.map(p => p.gru),
          type: 'scatter',
          mode: 'lines+markers',
          name: 'GRU Neural Network',
          line: { color: '#F59E0B', dash: 'dot', width: 2 },
          marker: { color: '#F59E0B', size: 6 }
        },
        {
          x: futurePoints.map(p => p.date),
          y: futurePoints.map(p => p.rf),
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Random Forest',
          line: { color: '#8B5CF6', dash: 'dot', width: 2 },
          marker: { color: '#8B5CF6', size: 6 }
        }
      ];

      return (
        <Plot
          data={traces}
          layout={{
            title: `${selectedStock} - 7-Day ML Price Predictions`,
            xaxis: { title: 'Date', type: 'date' },
            yaxis: { title: 'Price ($)' },
            paper_bgcolor: darkMode ? '#1F2937' : '#FFFFFF',
            plot_bgcolor: darkMode ? '#374151' : '#F9FAFB',
            font: { color: darkMode ? '#FFFFFF' : '#000000' },
            height: 500,
            showlegend: true,
            legend: { x: 0, y: 1 }
          }}
          config={{ responsive: true }}
          style={{ width: '100%' }}
        />
      );
    } catch (error) {
      console.error('Error creating prediction chart:', error);
      return null;
    }
  };

  const createModelComparisonChart = () => {
    if (!mlAnalysis) return null;

    const predictions = mlAnalysis.predictions.modelPredictions;
    
    return {
      labels: predictions.map(pred => pred.modelName),
      datasets: [
        {
          label: 'Predicted Price ($)',
          data: predictions.map(pred => pred.nextDayPrice),
          backgroundColor: [
            'rgba(239, 68, 68, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(139, 92, 246, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(6, 182, 212, 0.8)',
            'rgba(132, 204, 22, 0.8)'
          ],
          borderColor: [
            '#EF4444',
            '#F59E0B',
            '#8B5CF6',
            '#EC4899',
            '#06B6D4',
            '#84CC16'
          ],
          borderWidth: 2
        }
      ]
    };
  };

  const createAccuracyRadarChart = () => {
    if (!mlAnalysis) return null;

    const predictions = mlAnalysis.predictions.modelPredictions;
    
    return {
      labels: predictions.map(pred => pred.modelName),
      datasets: [
        {
          label: 'Model Accuracy (%)',
          data: predictions.map(pred => pred.accuracy * 100),
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: '#3B82F6',
          borderWidth: 2,
          pointBackgroundColor: '#3B82F6',
          pointBorderColor: '#FFFFFF',
          pointHoverBackgroundColor: '#FFFFFF',
          pointHoverBorderColor: '#3B82F6'
        },
        {
          label: 'Confidence (%)',
          data: predictions.map(pred => pred.confidence),
          backgroundColor: 'rgba(16, 185, 129, 0.2)',
          borderColor: '#10B981',
          borderWidth: 2,
          pointBackgroundColor: '#10B981',
          pointBorderColor: '#FFFFFF',
          pointHoverBackgroundColor: '#FFFFFF',
          pointHoverBorderColor: '#10B981'
        }
      ]
    };
  };

  const createFeatureImportanceChart = () => {
    if (!mlAnalysis) return null;

    const randomForestModel = mlAnalysis.predictions.modelPredictions.find(
      (pred: any) => pred.modelName === 'Random Forest'
    );

    if (!randomForestModel?.featureImportance) return null;

    const features = Object.keys(randomForestModel.featureImportance);
    const importance = Object.values(randomForestModel.featureImportance) as number[];

    return {
      labels: features,
      datasets: [
        {
          label: 'Feature Importance',
          data: importance,
          backgroundColor: 'rgba(139, 92, 246, 0.8)',
          borderColor: '#8B5CF6',
          borderWidth: 1
        }
      ]
    };
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  const getSelectedModelData = () => {
    if (!mlAnalysis) return null;
    
    if (selectedModel === 'ensemble') {
      return {
        name: 'Ensemble (All Models)',
        prediction: mlAnalysis.predictions.weightedPrice,
        confidence: mlAnalysis.predictions.averageConfidence,
        trend: mlAnalysis.predictions.consensusTrend,
        accuracy: mlAnalysis.predictions.modelPredictions.reduce((sum: number, pred: any) => sum + pred.accuracy, 0) / mlAnalysis.predictions.modelPredictions.length
      };
    }
    
    const model = mlAnalysis.predictions.modelPredictions.find((pred: any) => pred.modelName === selectedModel);
    return model ? {
      name: model.modelName,
      prediction: model.nextDayPrice,
      confidence: model.confidence,
      trend: model.trend,
      accuracy: model.accuracy
    } : null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Advanced AI/ML Price Predictions
          </h1>
          <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            6 Machine Learning Models • Deep Learning • Ensemble Methods
          </p>
        </div>
        <button
          onClick={generatePredictions}
          disabled={loading}
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50"
        >
          <RefreshCw className={`${loading ? 'animate-spin' : ''}`} size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Controls */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Stock Symbol
            </label>
            <select
              value={selectedStock}
              onChange={(e) => setSelectedStock(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            >
              {stockOptions.map(([symbol, name]) => (
                <option key={symbol} value={symbol}>{symbol} - {name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Focus Model
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            >
              {modelOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className={`${darkMode ? 'bg-red-900 border-red-700' : 'bg-red-50 border-red-200'} border rounded-xl p-6`}>
          <div className="flex items-center">
            <AlertTriangle className="text-red-500 mr-3" size={24} />
            <div>
              <h3 className={`text-lg font-semibold ${darkMode ? 'text-red-300' : 'text-red-800'}`}>
                Prediction Error
              </h3>
              <p className={`${darkMode ? 'text-red-400' : 'text-red-700'}`}>
                {error}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <Brain className="animate-pulse mx-auto mb-4" size={48} />
            <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Training ML models and generating predictions...
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'} mt-2`}>
              LSTM • GRU • Random Forest • KNN • Linear • Polynomial
            </p>
          </div>
        </div>
      )}

      {/* Model Summary Cards */}
      {mlAnalysis && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Ensemble Prediction</h3>
              <Brain size={20} className="text-blue-500" />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {formatCurrency(mlAnalysis.predictions.weightedPrice)}
            </p>
            <p className={`text-sm font-medium ${
              mlAnalysis.predictions.consensusTrend === 'uptrend' ? 'text-green-600' :
              mlAnalysis.predictions.consensusTrend === 'downtrend' ? 'text-red-600' : 'text-yellow-600'
            }`}>
              {mlAnalysis.predictions.consensusTrend.toUpperCase()}
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Avg Confidence</h3>
              <Target size={20} className="text-green-500" />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {mlAnalysis.predictions.averageConfidence.toFixed(1)}%
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Trend Classification</h3>
              <Activity size={20} className="text-purple-500" />
            </div>
            <p className={`text-xl font-bold ${
              mlAnalysis.trendClassification.trend === 'uptrend' ? 'text-green-600' :
              mlAnalysis.trendClassification.trend === 'downtrend' ? 'text-red-600' : 'text-yellow-600'
            }`}>
              {mlAnalysis.trendClassification.trend.toUpperCase()}
            </p>
            <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {mlAnalysis.trendClassification.confidence.toFixed(1)}% confidence
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Anomaly Detection</h3>
              <AlertTriangle size={20} className={mlAnalysis.anomalyDetection.isAnomaly ? 'text-red-500' : 'text-green-500'} />
            </div>
            <p className={`text-xl font-bold ${
              mlAnalysis.anomalyDetection.isAnomaly ? 'text-red-600' : 'text-green-600'
            }`}>
              {mlAnalysis.anomalyDetection.isAnomaly ? 'ANOMALY' : 'NORMAL'}
            </p>
            <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Score: {mlAnalysis.anomalyDetection.anomalyScore.toFixed(3)}
            </p>
          </div>
        </div>
      )}

      {/* Main Prediction Chart */}
      {mlAnalysis && !loading && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {selectedStock} - 7-Day ML Predictions (6 Models)
          </h3>
          {createPredictionChart()}
        </div>
      )}

      {/* Candlestick Chart with Predictions */}
      {mlAnalysis && !loading && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {selectedStock} - Historical OHLC + Prediction Candlesticks
          </h3>
          {createCandlestickPredictionChart()}
        </div>
      )}

      {/* Charts Grid */}
      {mlAnalysis && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Model Comparison */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Model Comparison - Next Day Predictions
            </h3>
            <div style={{ height: '300px' }}>
              <Bar
                data={createModelComparisonChart()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false }
                  },
                  scales: {
                    x: {
                      ticks: { color: darkMode ? '#9CA3AF' : '#6B7280' },
                      grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                    },
                    y: {
                      ticks: { 
                        color: darkMode ? '#9CA3AF' : '#6B7280',
                        callback: (value: any) => formatCurrency(value)
                      },
                      grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Accuracy Radar Chart */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Model Performance Radar
            </h3>
            <div style={{ height: '300px' }}>
              <Radar
                data={createAccuracyRadarChart()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: {
                        color: darkMode ? '#FFFFFF' : '#000000'
                      }
                    }
                  },
                  scales: {
                    r: {
                      angleLines: {
                        color: darkMode ? '#374151' : '#E5E7EB'
                      },
                      grid: {
                        color: darkMode ? '#374151' : '#E5E7EB'
                      },
                      pointLabels: {
                        color: darkMode ? '#9CA3AF' : '#6B7280',
                        font: { size: 10 }
                      },
                      ticks: {
                        color: darkMode ? '#9CA3AF' : '#6B7280'
                      }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Feature Importance Chart */}
      {mlAnalysis && !loading && mlAnalysis.predictions.modelPredictions.find((pred: any) => pred.featureImportance) && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Random Forest - Feature Importance Analysis
          </h3>
          <div style={{ height: '300px' }}>
            <Bar
              data={createFeatureImportanceChart()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                  legend: { display: false }
                },
                scales: {
                  x: {
                    ticks: { color: darkMode ? '#9CA3AF' : '#6B7280' },
                    grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                  },
                  y: {
                    ticks: { color: darkMode ? '#9CA3AF' : '#6B7280' },
                    grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                  }
                }
              }}
            />
          </div>
        </div>
      )}

      {/* AI Insights Section - Moved to Bottom */}
      {mlAnalysis && !loading && aiInsights && (
        <div className={`${darkMode ? 'bg-gradient-to-r from-purple-900 to-blue-900 border-purple-700' : 'bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200'} border rounded-xl p-6`}>
          <div className="flex items-center mb-4">
            <Sparkles className="text-purple-500 mr-3" size={28} />
            <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              AI-Powered Prediction Insights
            </h3>
          </div>
          {loadingInsights ? (
            <div className="flex items-center justify-center py-8">
              <Brain className="animate-pulse mr-3" size={24} />
              <p className={`${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Analyzing predictions with Gemini AI...
              </p>
            </div>
          ) : (
            <div className={`${darkMode ? 'bg-gray-800/50' : 'bg-white/50'} rounded-lg p-6 backdrop-blur-sm`}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {aiInsights.split('##').filter(section => section.trim()).map((section, index) => {
                  const lines = section.trim().split('\n');
                  const title = lines[0].trim();
                  const content = lines.slice(1).join('\n').trim();
                  
                  return (
                    <div key={index} className={`${darkMode ? 'bg-gray-700/50' : 'bg-white/80'} rounded-lg p-4 border ${darkMode ? 'border-gray-600' : 'border-gray-200'}`}>
                      <h4 className={`text-sm font-bold mb-2 ${darkMode ? 'text-purple-300' : 'text-purple-700'} flex items-center`}>
                        {index === 0 && '🎯 '}
                        {index === 1 && '📈 '}
                        {index === 2 && '⚠️ '}
                        {index === 3 && '💡 '}
                        {index === 4 && '🔍 '}
                        {index === 5 && '🏆 '}
                        {title}
                      </h4>
                      <div className={`${darkMode ? 'text-gray-200' : 'text-gray-800'} text-sm space-y-1`}>
                        {content.split('\n').map((line, lineIndex) => {
                          const trimmedLine = line.trim();
                          if (!trimmedLine) return null;
                          
                          if (trimmedLine.startsWith('- ')) {
                            return (
                              <div key={lineIndex} className="flex items-start">
                                <span className="text-purple-500 mr-1 text-xs">•</span>
                                <span className="flex-1 text-xs">{trimmedLine.substring(2)}</span>
                              </div>
                            );
                          } else if (trimmedLine.startsWith('**') && trimmedLine.endsWith('**')) {
                            return (
                              <div key={lineIndex} className={`font-semibold mt-2 text-xs ${darkMode ? 'text-blue-300' : 'text-blue-700'}`}>
                                {trimmedLine.replace(/\*\*/g, '')}
                              </div>
                            );
                          } else {
                            return (
                              <div key={lineIndex} className="text-xs">
                                {trimmedLine}
                              </div>
                            );
                          }
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Model Performance Table */}
      {mlAnalysis && !loading && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Detailed Model Performance Metrics
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Model</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Prediction</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Confidence</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Accuracy</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>MSE</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>R² Score</th>
                  <th className={`text-center py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {mlAnalysis.predictions.modelPredictions.map((model: any, index: number) => (
                  <tr key={index} className={`border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'} hover:${darkMode ? 'bg-gray-750' : 'bg-gray-50'}`}>
                    <td className={`py-3 px-2 font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {model.modelName}
                    </td>
                    <td className={`py-3 px-2 text-right ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {formatCurrency(model.nextDayPrice)}
                    </td>
                    <td className={`py-3 px-2 text-right ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {model.confidence.toFixed(1)}%
                    </td>
                    <td className={`py-3 px-2 text-right ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {(model.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className={`py-3 px-2 text-right ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {model.mse.toFixed(4)}
                    </td>
                    <td className={`py-3 px-2 text-right ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {model.r2Score.toFixed(3)}
                    </td>
                    <td className={`py-3 px-2 text-center`}>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        model.trend === 'uptrend' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                        model.trend === 'downtrend' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                      }`}>
                        {model.trend.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Model Descriptions */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Machine Learning Models Overview
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>LSTM Neural Network</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Long Short-Term Memory networks excel at learning long-term dependencies in sequential data, making them ideal for time series prediction.
            </p>
          </div>
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>GRU Neural Network</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Gated Recurrent Units are similar to LSTM but with fewer parameters, often providing faster training while maintaining good performance.
            </p>
          </div>
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Random Forest</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Ensemble method using multiple decision trees with feature importance analysis, providing robust predictions and interpretability.
            </p>
          </div>
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>K-Nearest Neighbors</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Non-parametric method that predicts based on similarity to historical patterns, effective for capturing local market behaviors.
            </p>
          </div>
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Linear Regression</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Simple yet effective baseline model that captures linear trends in the data, providing interpretable coefficients.
            </p>
          </div>
          <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Polynomial Regression</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Extension of linear regression that can capture non-linear relationships through polynomial features.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Predictions;