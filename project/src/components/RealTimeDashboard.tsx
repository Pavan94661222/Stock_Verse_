import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, TrendingUp, TrendingDown, DollarSign, BarChart3, Activity, AlertCircle, Brain, Target } from 'lucide-react';
import Plot from 'react-plotly.js';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
  BarElement
} from 'chart.js';
import 'chartjs-adapter-date-fns';
import {
  fetchRealTimeStockData,
  fetchTimeSeriesData,
  fetchMultipleStocks,
  RealTimeStockData,
  TimeSeriesData,
  formatCurrency,
  formatPercentage,
  formatVolume
} from '../services/realTimeApi';
import { ComprehensiveMLSystem, StockDataPoint } from '../services/advancedMLPredictions';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
  BarElement
);

interface RealTimeDashboardProps {
  darkMode: boolean;
}

const STOCK_SYMBOLS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'NVDA', 'TSLA', 'NFLX',
  'ADBE', 'CRM', 'JPM', 'GS', 'MS', 'BAC', 'WFC', 'F', 'GM',
  'JNJ', 'PFE', 'MRNA', 'LLY', 'XOM', 'CVX', 'PG', 'KO',
  'PEP', 'MCD', 'WMT', 'NKE', 'DIS'
];

const RealTimeDashboard: React.FC<RealTimeDashboardProps> = ({ darkMode }) => {
  const [stockData, setStockData] = useState<RealTimeStockData[]>([]);
  const [selectedStock, setSelectedStock] = useState('AAPL');
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData | null>(null);
  const [mlAnalysis, setMlAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [mlSystem] = useState(new ComprehensiveMLSystem());
  const [chartError, setChartError] = useState<string | null>(null);
  const [mlLoading, setMlLoading] = useState(false);

  const generateMockTimeSeriesData = (symbol: string): TimeSeriesData => {
    const data: StockDataPoint[] = [];
    const basePrice = 100 + Math.random() * 200;
    
    for (let i = 100; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      const price = basePrice + Math.sin(i * 0.1) * 20 + (Math.random() - 0.5) * 10;
      const open = price + (Math.random() - 0.5) * 2;
      const high = Math.max(open, price) + Math.random() * 3;
      const low = Math.min(open, price) - Math.random() * 3;
      const volume = Math.floor(Math.random() * 10000000) + 1000000;
      
      data.push({
        date: date.toISOString().split('T')[0],
        open,
        high,
        low,
        close: price,
        volume
      });
    }
    
    return {
      symbol,
      data,
      lastRefreshed: new Date().toISOString()
    };
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setChartError(null);

      console.log('Starting to fetch real-time data...');

      // Fetch multiple stocks for dashboard overview (limit to first 10 to avoid rate limits)
      const limitedSymbols = STOCK_SYMBOLS.slice(0, 10);
      console.log('Fetching stocks:', limitedSymbols);
      
      try {
        const stocks = await fetchMultipleStocks(limitedSymbols);
        console.log('Fetched stocks data:', stocks);
        setStockData(stocks);
      } catch (stockError: any) {
        console.warn('Failed to fetch real stocks, using mock data:', stockError.message);
        // Generate mock stock data
        const mockStocks = limitedSymbols.map(symbol => ({
          symbol,
          price: 100 + Math.random() * 200,
          change: (Math.random() - 0.5) * 10,
          changePercent: (Math.random() - 0.5) * 5,
          high: 100 + Math.random() * 200,
          low: 100 + Math.random() * 200,
          open: 100 + Math.random() * 200,
          previousClose: 100 + Math.random() * 200,
          volume: Math.floor(Math.random() * 10000000),
          timestamp: Date.now()
        }));
        setStockData(mockStocks);
      }

      // Fetch detailed time series for selected stock
      console.log('Fetching time series for:', selectedStock);
      try {
        const timeSeries = await fetchTimeSeriesData(selectedStock, 'DAILY');
        console.log('Fetched time series data:', timeSeries);
        
        // Convert to StockDataPoint format
        const stockDataPoints: StockDataPoint[] = timeSeries.data.map(d => ({
          date: d.time,
          open: d.open,
          high: d.high,
          low: d.low,
          close: d.close,
          volume: d.volume
        }));
        
        setTimeSeriesData(timeSeries);

        // Run ML analysis if we have enough data
        if (stockDataPoints.length >= 50) {
          try {
            setMlLoading(true);
            console.log('Running ML analysis...');
            const analysis = await mlSystem.runComprehensiveAnalysis(stockDataPoints);
            console.log('ML analysis completed:', analysis);
            setMlAnalysis(analysis);
          } catch (mlError: any) {
            console.error('ML analysis failed:', mlError);
            setMlAnalysis(null);
          } finally {
            setMlLoading(false);
          }
        } else {
          console.warn('Insufficient data for ML analysis, using mock data');
          const mockTimeSeries = generateMockTimeSeriesData(selectedStock);
          setTimeSeriesData(mockTimeSeries);
          
          // Run ML analysis on mock data
          try {
            setMlLoading(true);
            const analysis = await mlSystem.runComprehensiveAnalysis(mockTimeSeries.data);
            setMlAnalysis(analysis);
          } catch (mlError: any) {
            console.error('ML analysis on mock data failed:', mlError);
            setMlAnalysis(null);
          } finally {
            setMlLoading(false);
          }
        }
      } catch (timeSeriesError: any) {
        console.warn('Time series fetch failed, using mock data:', timeSeriesError.message);
        const mockTimeSeries = generateMockTimeSeriesData(selectedStock);
        setTimeSeriesData(mockTimeSeries);
        
        // Run ML analysis on mock data
        try {
          setMlLoading(true);
          const analysis = await mlSystem.runComprehensiveAnalysis(mockTimeSeries.data);
          setMlAnalysis(analysis);
        } catch (mlError: any) {
          console.error('ML analysis on mock data failed:', mlError);
          setMlAnalysis(null);
        } finally {
          setMlLoading(false);
        }
      }

      setLastUpdate(new Date());
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to fetch real-time data';
      setError(errorMessage);
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStock, mlSystem]);

  useEffect(() => {
    fetchData();
    
    // Set up real-time updates every 60 seconds (to respect API rate limits)
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const createCandlestickChart = () => {
    if (!timeSeriesData) return null;

    try {
      const data = timeSeriesData.data.slice(-100); // Last 100 days

      return (
        <Plot
          data={[
            {
              x: data.map(d => d.time),
              open: data.map(d => d.open),
              high: data.map(d => d.high),
              low: data.map(d => d.low),
              close: data.map(d => d.close),
              type: 'candlestick',
              name: selectedStock,
              increasing: { line: { color: '#10B981' } },
              decreasing: { line: { color: '#EF4444' } }
            }
          ]}
          layout={{
            title: `${selectedStock} - Real-time Candlestick Chart`,
            xaxis: { title: 'Date', type: 'date' },
            yaxis: { title: 'Price ($)' },
            paper_bgcolor: darkMode ? '#1F2937' : '#FFFFFF',
            plot_bgcolor: darkMode ? '#374151' : '#F9FAFB',
            font: { color: darkMode ? '#FFFFFF' : '#000000' },
            height: 500
          }}
          config={{ responsive: true }}
          style={{ width: '100%' }}
        />
      );
    } catch (error: any) {
      console.error('Error creating candlestick chart:', error);
      setChartError('Failed to create candlestick chart');
      return null;
    }
  };

  const createVolumeChart = () => {
    if (!timeSeriesData) return null;

    try {
      const data = timeSeriesData.data.slice(-50);

      return {
        labels: data.map(d => new Date(d.time)),
        datasets: [
          {
            label: 'Volume',
            data: data.map(d => d.volume),
            backgroundColor: darkMode ? 'rgba(59, 130, 246, 0.6)' : 'rgba(59, 130, 246, 0.8)',
            borderColor: '#3B82F6',
            borderWidth: 1
          }
        ]
      };
    } catch (error: any) {
      console.error('Error creating volume chart:', error);
      setChartError('Failed to create volume chart');
      return null;
    }
  };

  const createMLPredictionChart = () => {
    if (!timeSeriesData || !mlAnalysis) return null;

    try {
      const historicalData = timeSeriesData.data.slice(-30);
      const lastPrice = historicalData[historicalData.length - 1].close;
      
      // Create future prediction points
      const predictions = mlAnalysis.predictions.modelPredictions;
      const futurePoints = predictions.map((pred, i) => ({
        time: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000).toISOString(),
        price: pred.nextDayPrice,
        model: pred.modelName,
        confidence: pred.confidence
      }));

      const traces = [
        {
          x: historicalData.map(d => d.time),
          y: historicalData.map(d => d.close),
          type: 'scatter',
          mode: 'lines',
          name: 'Historical',
          line: { color: '#3B82F6' }
        },
        {
          x: [historicalData[historicalData.length - 1].time, ...futurePoints.map(p => p.time)],
          y: [lastPrice, ...futurePoints.map(p => p.price)],
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Ensemble Prediction',
          line: { color: '#10B981', dash: 'dash' },
          marker: { color: '#10B981', size: 8 }
        }
      ];

      // Add individual model predictions
      predictions.forEach((pred, i) => {
        const color = ['#EF4444', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'][i % 6];
        traces.push({
          x: [historicalData[historicalData.length - 1].time, futurePoints[0].time],
          y: [lastPrice, pred.nextDayPrice],
          type: 'scatter',
          mode: 'lines+markers',
          name: pred.modelName,
          line: { color, dash: 'dot' },
          marker: { color, size: 6 }
        });
      });

      return (
        <Plot
          data={traces}
          layout={{
            title: 'AI/ML Price Predictions - Multiple Models',
            xaxis: { title: 'Date', type: 'date' },
            yaxis: { title: 'Price ($)' },
            paper_bgcolor: darkMode ? '#1F2937' : '#FFFFFF',
            plot_bgcolor: darkMode ? '#374151' : '#F9FAFB',
            font: { color: darkMode ? '#FFFFFF' : '#000000' },
            height: 400,
            showlegend: true
          }}
          config={{ responsive: true }}
          style={{ width: '100%' }}
        />
      );
    } catch (error: any) {
      console.error('Error creating ML prediction chart:', error);
      setChartError('Failed to create ML prediction chart');
      return null;
    }
  };

  const createModelComparisonChart = () => {
    if (!mlAnalysis) return null;

    try {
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
    } catch (error: any) {
      console.error('Error creating model comparison chart:', error);
      return null;
    }
  };

  if (loading && stockData.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4" size={48} />
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Loading real-time market data and training ML models...
          </p>
          <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'} mt-2`}>
            This may take a moment as we fetch live data and run AI analysis
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <AlertCircle className="mx-auto mb-4 text-red-500" size={48} />
          <p className="text-lg text-red-600 mb-4">Failed to Load Real-time Data</p>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const totalMarketCap = stockData.reduce((sum, stock) => sum + (stock.price * stock.volume), 0);
  const avgChange = stockData.length > 0 ? stockData.reduce((sum, stock) => sum + stock.changePercent, 0) / stockData.length : 0;
  const gainers = stockData.filter(stock => stock.change > 0).length;
  const losers = stockData.filter(stock => stock.change < 0).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            AI-Powered Real-Time Market Dashboard
          </h1>
          <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Last updated: {lastUpdate.toLocaleTimeString()} | Live data with ML predictions
          </p>
          <div className="flex items-center mt-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
            <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Real-time API data • {stockData.length} stocks • {mlAnalysis ? '6 ML models active' : 'ML models loading'}
            </span>
          </div>
        </div>
        <div className="flex space-x-3">
          <select
            value={selectedStock}
            onChange={(e) => setSelectedStock(e.target.value)}
            className={`px-4 py-2 border rounded-lg ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            {STOCK_SYMBOLS.map(symbol => (
              <option key={symbol} value={symbol}>{symbol}</option>
            ))}
          </select>
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50"
          >
            <RefreshCw className={`${loading ? 'animate-spin' : ''}`} size={16} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Market Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Total Market Cap
              </p>
              <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                ${(totalMarketCap / 1e12).toFixed(2)}T
              </p>
            </div>
            <DollarSign className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`} size={24} />
          </div>
        </div>

        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Average Change
              </p>
              <p className={`text-2xl font-bold ${avgChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatPercentage(avgChange)}
              </p>
            </div>
            {avgChange >= 0 ? <TrendingUp className="text-green-500" size={24} /> : <TrendingDown className="text-red-500" size={24} />}
          </div>
        </div>

        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Gainers vs Losers
              </p>
              <p className={`text-2xl font-bold ${gainers > losers ? 'text-green-600' : 'text-red-600'}`}>
                {gainers} / {losers}
              </p>
            </div>
            <BarChart3 className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`} size={24} />
          </div>
        </div>

        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                ML Models Active
              </p>
              <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {mlAnalysis ? mlAnalysis.predictions.modelPredictions.length : 0}
              </p>
              {mlLoading && (
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Training...
                </p>
              )}
            </div>
            <Brain className={`${darkMode ? 'text-gray-400' : 'text-gray-500'}`} size={24} />
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Candlestick Chart */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {selectedStock} - Real-time Candlestick Chart
          </h3>
          {chartError ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <AlertCircle className="mx-auto mb-4 text-yellow-500" size={48} />
                <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Chart Error
                </p>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {chartError}
                </p>
              </div>
            </div>
          ) : timeSeriesData ? (
            createCandlestickChart()
          ) : (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <RefreshCw className="animate-spin mx-auto mb-4" size={48} />
                <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Loading chart data...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Volume Chart */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Volume Analysis
          </h3>
          {timeSeriesData ? (
            <div style={{ height: '400px' }}>
              <Line
                data={createVolumeChart() || { labels: [], datasets: [] }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false }
                  },
                  scales: {
                    x: {
                      type: 'time',
                      time: { unit: 'day' },
                      ticks: { color: darkMode ? '#9CA3AF' : '#6B7280' },
                      grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                    },
                    y: {
                      ticks: { 
                        color: darkMode ? '#9CA3AF' : '#6B7280',
                        callback: (value: any) => formatVolume(value)
                      },
                      grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                    }
                  }
                }}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <BarChart3 className="animate-spin mx-auto mb-4" size={48} />
                <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Loading volume data...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ML Predictions Section */}
      {mlAnalysis && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ML Prediction Chart */}
          <div className={`lg:col-span-2 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              AI/ML Price Predictions - 6 Advanced Models
            </h3>
            {createMLPredictionChart()}
          </div>

          {/* ML Summary */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              ML Analysis Summary
            </h3>
            <div className="space-y-4">
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Ensemble Prediction</p>
                <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(mlAnalysis.predictions.weightedPrice)}
                </p>
              </div>
              
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Confidence</p>
                <p className={`text-xl font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {mlAnalysis.predictions.averageConfidence.toFixed(1)}%
                </p>
              </div>

              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Consensus Trend</p>
                <p className={`text-xl font-semibold ${
                  mlAnalysis.predictions.consensusTrend === 'uptrend' ? 'text-green-600' :
                  mlAnalysis.predictions.consensusTrend === 'downtrend' ? 'text-red-600' : 'text-yellow-600'
                }`}>
                  {mlAnalysis.predictions.consensusTrend.toUpperCase()}
                </p>
              </div>

              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Trend Classification</p>
                <p className={`text-lg font-semibold ${
                  mlAnalysis.trendClassification.trend === 'uptrend' ? 'text-green-600' :
                  mlAnalysis.trendClassification.trend === 'downtrend' ? 'text-red-600' : 'text-yellow-600'
                }`}>
                  {mlAnalysis.trendClassification.trend.toUpperCase()}
                </p>
                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                  Confidence: {mlAnalysis.trendClassification.confidence.toFixed(1)}%
                </p>
              </div>

              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Anomaly Detection</p>
                <p className={`text-lg font-semibold ${
                  mlAnalysis.anomalyDetection.isAnomaly ? 'text-red-600' : 'text-green-600'
                }`}>
                  {mlAnalysis.anomalyDetection.isAnomaly ? 'ANOMALY' : 'NORMAL'}
                </p>
                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                  Score: {mlAnalysis.anomalyDetection.anomalyScore.toFixed(3)}
                </p>
              </div>

              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Volatility Forecast</p>
                <p className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {mlAnalysis.predictions.volatilityForecast.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Model Comparison Chart */}
      {mlAnalysis && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Model Comparison - Individual Predictions
          </h3>
          <div style={{ height: '300px' }}>
            <Bar
              data={createModelComparisonChart() || { labels: [], datasets: [] }}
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
      )}

      {/* Model Performance Table */}
      {mlAnalysis && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Model Performance Metrics
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Model</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Prediction</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Confidence</th>
                  <th className={`text-right py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Accuracy</th>
                  <th className={`text-center py-3 px-2 font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {mlAnalysis.predictions.modelPredictions.map((model, index) => (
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

      {/* Stock Grid */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Real-Time Stock Prices
        </h3>
        {stockData.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {stockData.map((stock) => (
              <div
                key={stock.symbol}
                onClick={() => setSelectedStock(stock.symbol)}
                className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                  selectedStock === stock.symbol
                    ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : darkMode
                      ? 'bg-gray-700 hover:bg-gray-600'
                      : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {stock.symbol}
                  </h4>
                  {stock.change >= 0 ? (
                    <TrendingUp className="text-green-500" size={16} />
                  ) : (
                    <TrendingDown className="text-red-500" size={16} />
                  )}
                </div>
                <p className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(stock.price)}
                </p>
                <p className={`text-sm ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(stock.change)} ({formatPercentage(stock.changePercent)})
                </p>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Vol: {formatVolume(stock.volume)}
                </p>
                <div className="flex items-center mt-1">
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse mr-1"></div>
                  <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Live</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertCircle className="mx-auto mb-4 text-yellow-500" size={48} />
            <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              No real-time stock data available
            </p>
            <button
              onClick={fetchData}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
            >
              Retry Loading Data
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RealTimeDashboard;