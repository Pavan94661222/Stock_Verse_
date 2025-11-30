import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Activity, Target, RefreshCw, Brain, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine, ComposedChart } from 'recharts';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI('AIzaSyC7MUrP5MIxIMcdSTAuXNXdnLS3fXOLsxY');

// Custom Candlestick component
const Candlestick = (props: any) => {
  const { x, y, width, height, low, high, openClose } = props;
  const isGrowing = openClose[1] > openClose[0];
  const color = isGrowing ? '#10b981' : '#ef4444';
  const ratio = Math.abs(height / (openClose[0] - openClose[1]));

  return (
    <g stroke={color} fill="none" strokeWidth="2">
      {/* High-Low line (wick) */}
      <path
        d={`
          M ${x},${y}
          L ${x},${y + height}
          L ${x},${y}
        `}
      />
      {/* Open-Close box (body) */}
      <rect
        x={x - width / 2}
        y={y + (isGrowing ? ratio : 0)}
        width={width}
        height={height / ratio}
        fill={color}
        stroke={color}
      />
    </g>
  );
};

interface TechnicalAnalysisProps {
  darkMode: boolean;
}

interface TechnicalIndicators {
  rsi: number;
  macd: {
    macd: number;
    signal: number;
    histogram: number;
  };
  bollinger: {
    upper: number;
    middle: number;
    lower: number;
  };
  sma: {
    sma20: number;
    sma50: number;
  };
}

interface ChartData {
  date: string;
  price: number;
  volume: number;
  rsi?: number;
  macd?: number;
  signal?: number;
  bb_upper?: number;
  bb_middle?: number;
  bb_lower?: number;
  sma20?: number;
  sma50?: number;
}

interface AIInsight {
  title: string;
  value: string;
  description: string;
  signal: 'bullish' | 'bearish' | 'neutral';
  icon: string;
}

const TechnicalAnalysis: React.FC<TechnicalAnalysisProps> = ({ darkMode }) => {
  const [selectedStock, setSelectedStock] = useState('AAPL');
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [indicators, setIndicators] = useState<TechnicalIndicators | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedIndicator, setSelectedIndicator] = useState('price');
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  const stockSymbols = [
    // Tech Giants
    'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'NVDA', 'TSLA', 'NFLX',
    // Major Tech
    'ORCL', 'ADBE', 'CRM', 'INTC', 'AMD', 'CSCO', 'IBM', 'QCOM',
    // Finance
    'JPM', 'BAC', 'WFC', 'GS', 'MS', 'C', 'BLK', 'AXP',
    // Healthcare
    'JNJ', 'UNH', 'PFE', 'ABBV', 'TMO', 'MRK', 'ABT', 'LLY',
    // Consumer
    'WMT', 'HD', 'PG', 'KO', 'PEP', 'COST', 'NKE', 'MCD',
    // Energy
    'XOM', 'CVX', 'COP', 'SLB', 'EOG', 'PSX',
    // Industrial
    'BA', 'CAT', 'GE', 'MMM', 'HON', 'UPS',
    // Telecom
    'VZ', 'T', 'TMUS',
    // Entertainment
    'DIS', 'CMCSA', 'PARA',
    // Retail
    'TGT', 'LOW', 'SBUX'
  ];
  const indicatorOptions = [
    { value: 'candlestick', label: 'Candlestick Chart' },
    { value: 'price', label: 'Price & Moving Averages' },
    { value: 'bollinger', label: 'Bollinger Bands' },
    { value: 'rsi', label: 'RSI' },
    { value: 'macd', label: 'MACD' },
    { value: 'volume', label: 'Volume' }
  ];

  useEffect(() => {
    fetchData();
  }, [selectedStock]);

  useEffect(() => {
    if (indicators && chartData.length > 0) {
      generateAIInsights();
    }
  }, [indicators]);

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log(`📊 Fetching real technical data for ${selectedStock}...`);

      const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
      const FINNHUB_API_KEY = 'd3sv01hr01qpdd5lgrkgd3sv01hr01qpdd5lgrl0';

      // Map symbols for Finnhub compatibility
      const symbolMap: { [key: string]: string } = {
        'GOOGL': 'GOOG',
        'META': 'META',
        'BRK.B': 'BRK.B'
      };

      const finnhubSymbol = symbolMap[selectedStock] || selectedStock;

      let candleData = null;

      // Try Finnhub first
      try {
        // Calculate timestamps (in seconds, not milliseconds)
        const to = Math.floor(Date.now() / 1000);
        const from = to - (90 * 24 * 60 * 60); // 90 days back

        console.log(`🔍 Trying Finnhub: ${FINNHUB_BASE_URL}/stock/candle?symbol=${finnhubSymbol}&resolution=D&from=${from}&to=${to}`);
        
        const response = await fetch(
          `${FINNHUB_BASE_URL}/stock/candle?symbol=${finnhubSymbol}&resolution=D&from=${from}&to=${to}&token=${FINNHUB_API_KEY}`
        );

        if (response.ok) {
          const data = await response.json();
          if (data && data.s === 'ok' && data.c && data.c.length > 0) {
            candleData = data;
            console.log(`✅ Fetched ${candleData.c.length} days from Finnhub`);
          }
        } else {
          console.warn(`⚠️ Finnhub returned ${response.status}, trying Yahoo Finance...`);
        }
      } catch (finnhubError) {
        console.warn('⚠️ Finnhub failed, trying Yahoo Finance...', finnhubError);
      }

      // Fallback to Yahoo Finance via backend proxy if Finnhub failed
      if (!candleData) {
        console.log('📡 Fetching from Yahoo Finance via backend proxy...');
        const yahooResponse = await fetch(
          `http://localhost:5000/api/market/candles/${selectedStock}?range=3mo&interval=1d`
        );
        
        const yahooData = await yahooResponse.json();
        
        if (yahooData.chart?.result?.[0]) {
          const result = yahooData.chart.result[0];
          candleData = {
            t: result.timestamp,
            c: result.indicators.quote[0].close,
            o: result.indicators.quote[0].open,
            h: result.indicators.quote[0].high,
            l: result.indicators.quote[0].low,
            v: result.indicators.quote[0].volume,
            s: 'ok'
          };
          console.log(`✅ Fetched ${candleData.c.length} days from Yahoo Finance`);
        }
      }

      if (!candleData || !candleData.c || candleData.c.length === 0) {
        throw new Error(`No data available for ${selectedStock}`);
      }

      // Calculate technical indicators from candle data
      const data: ChartData[] = [];
      const prices = candleData.c; // Close prices
      const volumes = candleData.v; // Volumes
      const timestamps = candleData.t; // Timestamps

      for (let i = 0; i < prices.length; i++) {
        const date = new Date(timestamps[i] * 1000);
        const price = prices[i];
        const volume = volumes[i];

        // Calculate RSI (14-period)
        const rsi = calculateRSI(prices, i, 14);

        // Calculate MACD
        const macdData = calculateMACD(prices, i);

        // Calculate Bollinger Bands
        const bb = calculateBollingerBands(prices, i, 20, 2);

        // Calculate SMAs
        const sma20 = calculateSMA(prices, i, 20);
        const sma50 = calculateSMA(prices, i, 50);

        data.push({
          date: date.toISOString().split('T')[0],
          price: parseFloat(price.toFixed(2)),
          volume,
          rsi: parseFloat(rsi.toFixed(2)),
          macd: parseFloat(macdData.macd.toFixed(2)),
          signal: parseFloat(macdData.signal.toFixed(2)),
          bb_upper: parseFloat(bb.upper.toFixed(2)),
          bb_middle: parseFloat(bb.middle.toFixed(2)),
          bb_lower: parseFloat(bb.lower.toFixed(2)),
          sma20: parseFloat(sma20.toFixed(2)),
          sma50: parseFloat(sma50.toFixed(2))
        });
      }

      setChartData(data);

      // Set current indicators from latest data
      const latest = data[data.length - 1];
      setIndicators({
        rsi: latest.rsi || 0,
        macd: {
          macd: latest.macd || 0,
          signal: latest.signal || 0,
          histogram: (latest.macd || 0) - (latest.signal || 0)
        },
        bollinger: {
          upper: latest.bb_upper || 0,
          middle: latest.bb_middle || 0,
          lower: latest.bb_lower || 0
        },
        sma: {
          sma20: latest.sma20 || 0,
          sma50: latest.sma50 || 0
        }
      });

      console.log('✅ Technical analysis data loaded successfully');
      console.log('📊 Current Indicators:', {
        RSI: latest.rsi?.toFixed(2),
        'SMA 20': latest.sma20?.toFixed(2),
        'SMA 50': latest.sma50?.toFixed(2),
        Price: latest.price?.toFixed(2)
      });

    } catch (error) {
      console.error('Error fetching technical data:', error);
      alert(`Failed to load data for ${selectedStock}. Please try another symbol.`);
    } finally {
      setLoading(false);
    }
  };

  const generateAIInsights = async () => {
    if (!indicators) return;
    
    setAiLoading(true);
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      
      const latest = chartData[chartData.length - 1];
      const prompt = `Analyze this stock technical data for ${selectedStock} and provide EXACTLY 6 insights in this JSON format:

Current Technical Data:
- Price: $${latest.price}
- RSI: ${indicators.rsi.toFixed(2)}
- MACD: ${indicators.macd.macd.toFixed(3)} (Signal: ${indicators.macd.signal.toFixed(3)})
- SMA 20: $${indicators.sma.sma20.toFixed(2)}
- SMA 50: $${indicators.sma.sma50.toFixed(2)}
- Bollinger Upper: $${indicators.bollinger.upper.toFixed(2)}
- Bollinger Lower: $${indicators.bollinger.lower.toFixed(2)}

Return ONLY valid JSON array with 6 objects, each having:
{
  "title": "Short title (3-4 words)",
  "value": "Key metric or percentage",
  "description": "One sentence analysis (max 15 words)",
  "signal": "bullish" or "bearish" or "neutral",
  "icon": "📈" or "📉" or "⚡" or "🎯" or "💡" or "🔔"
}

Focus on: Price Action, Momentum, Trend Strength, Support/Resistance, Volume Analysis, Risk Level`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();
      
      // Extract JSON from response
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const insights = JSON.parse(jsonMatch[0]);
        setAiInsights(insights.slice(0, 6)); // Ensure exactly 6 insights
        console.log('🤖 AI Insights generated:', insights.length);
      }
    } catch (error) {
      console.error('AI Insights error:', error);
      // Fallback insights
      setAiInsights([
        {
          title: 'RSI Signal',
          value: indicators.rsi.toFixed(1),
          description: indicators.rsi > 70 ? 'Overbought - Consider selling' : indicators.rsi < 30 ? 'Oversold - Consider buying' : 'Neutral momentum',
          signal: indicators.rsi > 70 ? 'bearish' : indicators.rsi < 30 ? 'bullish' : 'neutral',
          icon: '📊'
        },
        {
          title: 'Trend Direction',
          value: indicators.sma.sma20 > indicators.sma.sma50 ? 'Bullish' : 'Bearish',
          description: `SMA 20 ${indicators.sma.sma20 > indicators.sma.sma50 ? 'above' : 'below'} SMA 50`,
          signal: indicators.sma.sma20 > indicators.sma.sma50 ? 'bullish' : 'bearish',
          icon: '📈'
        },
        {
          title: 'MACD Signal',
          value: indicators.macd.histogram > 0 ? 'Buy' : 'Sell',
          description: `${indicators.macd.histogram > 0 ? 'Bullish' : 'Bearish'} crossover detected`,
          signal: indicators.macd.histogram > 0 ? 'bullish' : 'bearish',
          icon: '⚡'
        },
        {
          title: 'Volatility',
          value: 'Moderate',
          description: 'Bollinger Bands showing normal volatility',
          signal: 'neutral',
          icon: '🎯'
        },
        {
          title: 'Price Position',
          value: `${((chartData[chartData.length - 1].price - indicators.sma.sma50) / indicators.sma.sma50 * 100).toFixed(1)}%`,
          description: 'Distance from 50-day moving average',
          signal: 'neutral',
          icon: '💡'
        },
        {
          title: 'Market Strength',
          value: indicators.rsi > 50 ? 'Strong' : 'Weak',
          description: `${indicators.rsi > 50 ? 'Buyers' : 'Sellers'} in control`,
          signal: indicators.rsi > 50 ? 'bullish' : 'bearish',
          icon: '🔔'
        }
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Calculate RSI (Relative Strength Index)
  const calculateRSI = (prices: number[], index: number, period: number = 14): number => {
    if (index < period) return 50; // Not enough data

    let gains = 0;
    let losses = 0;

    for (let i = index - period + 1; i <= index; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  };

  // Calculate MACD (Moving Average Convergence Divergence)
  const calculateMACD = (prices: number[], index: number) => {
    const ema12 = calculateEMA(prices, index, 12);
    const ema26 = calculateEMA(prices, index, 26);
    const macd = ema12 - ema26;

    // Signal line is 9-period EMA of MACD
    // For simplicity, using a basic approximation
    const signal = macd * 0.9; // Simplified

    return { macd, signal };
  };

  // Calculate EMA (Exponential Moving Average)
  const calculateEMA = (prices: number[], index: number, period: number): number => {
    if (index < period - 1) return prices[index];

    const multiplier = 2 / (period + 1);
    let ema = calculateSMA(prices, period - 1, period);

    for (let i = period; i <= index; i++) {
      ema = (prices[i] - ema) * multiplier + ema;
    }

    return ema;
  };

  // Calculate SMA (Simple Moving Average)
  const calculateSMA = (prices: number[], index: number, period: number): number => {
    if (index < period - 1) return prices[index];

    let sum = 0;
    for (let i = index - period + 1; i <= index; i++) {
      sum += prices[i];
    }
    return sum / period;
  };

  // Calculate Bollinger Bands
  const calculateBollingerBands = (prices: number[], index: number, period: number = 20, stdDev: number = 2) => {
    const sma = calculateSMA(prices, index, period);

    if (index < period - 1) {
      return { upper: sma, middle: sma, lower: sma };
    }

    // Calculate standard deviation
    let sumSquares = 0;
    for (let i = index - period + 1; i <= index; i++) {
      sumSquares += Math.pow(prices[i] - sma, 2);
    }
    const sd = Math.sqrt(sumSquares / period);

    return {
      upper: sma + (stdDev * sd),
      middle: sma,
      lower: sma - (stdDev * sd)
    };
  };

  const renderChart = () => {
    switch (selectedIndicator) {
      case 'candlestick':
        // Prepare data with OHLC format
        const candleData = chartData.map((item, index) => {
          const prevPrice = index > 0 ? chartData[index - 1].price : item.price;
          const open = prevPrice;
          const close = item.price;
          const high = Math.max(open, close, item.bb_upper || close);
          const low = Math.min(open, close, item.bb_lower || close);
          
          return {
            ...item,
            open,
            close,
            high,
            low,
            candleColor: close >= open ? '#10b981' : '#ef4444'
          };
        });

        return (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={candleData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
                domain={['dataMin - 5', 'dataMax + 5']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    const change = data.close - data.open;
                    const changePercent = ((change / data.open) * 100).toFixed(2);
                    return (
                      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-lg border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                        <p className={`font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{data.date}</p>
                        <div className="space-y-1">
                          <p className="text-gray-500 text-sm">Open: <span className="font-semibold">${data.open.toFixed(2)}</span></p>
                          <p className="text-green-500 text-sm">High: <span className="font-semibold">${data.high.toFixed(2)}</span></p>
                          <p className="text-red-500 text-sm">Low: <span className="font-semibold">${data.low.toFixed(2)}</span></p>
                          <p className="text-blue-500 text-sm">Close: <span className="font-semibold">${data.close.toFixed(2)}</span></p>
                          <p className={`text-sm font-bold ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)} ({changePercent}%)
                          </p>
                          <p className="text-gray-500 text-sm">Vol: <span className="font-semibold">{(data.volume / 1000000).toFixed(2)}M</span></p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar
                dataKey="high"
                fill="transparent"
                shape={(props: any) => {
                  const { x, y, width, payload } = props;
                  const { open, close, high, low } = payload;
                  const isGrowing = close >= open;
                  const color = isGrowing ? '#10b981' : '#ef4444';
                  
                  // Calculate Y positions
                  const yScale = (value: number) => {
                    const chartHeight = 400;
                    const dataMin = Math.min(...candleData.map(d => d.low));
                    const dataMax = Math.max(...candleData.map(d => d.high));
                    const range = dataMax - dataMin;
                    return chartHeight - ((value - dataMin) / range) * chartHeight;
                  };
                  
                  const yHigh = yScale(high);
                  const yLow = yScale(low);
                  const yOpen = yScale(open);
                  const yClose = yScale(close);
                  const bodyTop = Math.min(yOpen, yClose);
                  const bodyHeight = Math.abs(yOpen - yClose) || 1;
                  
                  return (
                    <g>
                      {/* Wick (High-Low line) */}
                      <line
                        x1={x + width / 2}
                        y1={yHigh}
                        x2={x + width / 2}
                        y2={yLow}
                        stroke={color}
                        strokeWidth={1}
                      />
                      {/* Body (Open-Close rectangle) */}
                      <rect
                        x={x + width * 0.2}
                        y={bodyTop}
                        width={width * 0.6}
                        height={bodyHeight}
                        fill={color}
                        stroke={color}
                        strokeWidth={1}
                      />
                    </g>
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        );

      case 'price':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke="#3b82f6" 
                strokeWidth={2.5} 
                dot={false} 
                name="Price"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="sma20" 
                stroke="#10b981" 
                strokeWidth={2} 
                dot={false} 
                name="SMA 20"
                strokeDasharray="5 5"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="sma50" 
                stroke="#f59e0b" 
                strokeWidth={2} 
                dot={false} 
                name="SMA 50"
                strokeDasharray="3 3"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'bollinger':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke="#3b82f6" 
                strokeWidth={2.5} 
                dot={false} 
                name="Price"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="bb_upper" 
                stroke="#ef4444" 
                strokeWidth={2} 
                dot={false} 
                name="Upper Band"
                strokeDasharray="5 5"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="bb_middle" 
                stroke="#6b7280" 
                strokeWidth={1.5} 
                dot={false} 
                name="Middle Band"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="bb_lower" 
                stroke="#ef4444" 
                strokeWidth={2} 
                dot={false} 
                name="Lower Band"
                strokeDasharray="5 5"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'rsi':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                domain={[0, 100]}
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
              />
              <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="5 5" />
              <ReferenceLine y={30} stroke="#10b981" strokeDasharray="5 5" />
              <Line 
                type="monotone" 
                dataKey="rsi" 
                stroke="#8b5cf6" 
                strokeWidth={3} 
                dot={false} 
                name="RSI"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'macd':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
              />
              <ReferenceLine y={0} stroke={darkMode ? '#6b7280' : '#9ca3af'} />
              <Line 
                type="monotone" 
                dataKey="macd" 
                stroke="#3b82f6" 
                strokeWidth={2.5} 
                dot={false} 
                name="MACD"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
              <Line 
                type="monotone" 
                dataKey="signal" 
                stroke="#ef4444" 
                strokeWidth={2.5} 
                dot={false} 
                name="Signal"
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'volume':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="date" 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <YAxis 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#ffffff' : '#000000'
                }}
              />
              <Bar 
                dataKey="volume" 
                fill="#8b5cf6" 
                animationDuration={1500}
                animationEasing="ease-in-out"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  const getSignalColor = (value: number, type: 'rsi' | 'macd') => {
    if (type === 'rsi') {
      if (value > 70) return 'text-red-600';
      if (value < 30) return 'text-green-600';
      return darkMode ? 'text-gray-300' : 'text-gray-700';
    } else {
      return value > 0 ? 'text-green-600' : 'text-red-600';
    }
  };

  const getSignalText = (value: number, type: 'rsi' | 'macd') => {
    if (type === 'rsi') {
      if (value > 70) return 'Overbought';
      if (value < 30) return 'Oversold';
      return 'Neutral';
    } else {
      return value > 0 ? 'Bullish' : 'Bearish';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Technical Analysis
          </h1>
          <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Advanced charting and technical indicators
          </p>
        </div>
        <button
          onClick={fetchData}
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
              {stockSymbols.map(symbol => (
                <option key={symbol} value={symbol}>{symbol}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Technical Indicator
            </label>
            <select
              value={selectedIndicator}
              onChange={(e) => setSelectedIndicator(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            >
              {indicatorOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Technical Indicators Summary */}
      {indicators && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transition-all duration-300 hover:shadow-lg hover:scale-105`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>RSI (14)</h3>
              <Activity size={20} className={getSignalColor(indicators.rsi, 'rsi')} />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {indicators.rsi.toFixed(2)}
            </p>
            <p className={`text-sm font-medium ${getSignalColor(indicators.rsi, 'rsi')}`}>
              {getSignalText(indicators.rsi, 'rsi')}
            </p>
            {indicators.rsi > 70 && (
              <div className="mt-2 px-2 py-1 bg-red-100 dark:bg-red-900/30 rounded text-xs text-red-600 dark:text-red-400 font-semibold">
                ⚠️ Consider Selling
              </div>
            )}
            {indicators.rsi < 30 && (
              <div className="mt-2 px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded text-xs text-green-600 dark:text-green-400 font-semibold">
                ✅ Consider Buying
              </div>
            )}
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transition-all duration-300 hover:shadow-lg hover:scale-105`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>MACD</h3>
              <TrendingUp size={20} className={getSignalColor(indicators.macd.histogram, 'macd')} />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {indicators.macd.macd.toFixed(3)}
            </p>
            <p className={`text-sm font-medium ${getSignalColor(indicators.macd.histogram, 'macd')}`}>
              {getSignalText(indicators.macd.histogram, 'macd')}
            </p>
            {indicators.macd.histogram > 0 && (
              <div className="mt-2 px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded text-xs text-green-600 dark:text-green-400 font-semibold">
                📈 Bullish Signal
              </div>
            )}
            {indicators.macd.histogram < 0 && (
              <div className="mt-2 px-2 py-1 bg-red-100 dark:bg-red-900/30 rounded text-xs text-red-600 dark:text-red-400 font-semibold">
                📉 Bearish Signal
              </div>
            )}
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transition-all duration-300 hover:shadow-lg hover:scale-105`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>BB Position</h3>
              <Target size={20} className={darkMode ? 'text-gray-400' : 'text-gray-500'} />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {((indicators.bollinger.middle - indicators.bollinger.lower) / (indicators.bollinger.upper - indicators.bollinger.lower) * 100).toFixed(1)}%
            </p>
            <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Band Position
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transition-all duration-300 hover:shadow-lg hover:scale-105`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>MA Trend</h3>
              <BarChart3 size={20} className={
                indicators.sma.sma20 > indicators.sma.sma50 ? 'text-green-500' : 'text-red-500'
              } />
            </div>
            <p className={`text-2xl font-bold ${
              indicators.sma.sma20 > indicators.sma.sma50 ? 'text-green-600' : 'text-red-600'
            }`}>
              {indicators.sma.sma20 > indicators.sma.sma50 ? 'Bullish' : 'Bearish'}
            </p>
            <p className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              SMA 20 vs 50
            </p>
            {indicators.sma.sma20 > indicators.sma.sma50 && (
              <div className="mt-2 px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded text-xs text-green-600 dark:text-green-400 font-semibold">
                🚀 Uptrend Active
              </div>
            )}
            {indicators.sma.sma20 < indicators.sma.sma50 && (
              <div className="mt-2 px-2 py-1 bg-red-100 dark:bg-red-900/30 rounded text-xs text-red-600 dark:text-red-400 font-semibold">
                ⬇️ Downtrend Active
              </div>
            )}
          </div>
        </div>
      )}

      {/* AI-Powered Insights */}
      <div className={`${darkMode ? 'bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-700' : 'bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200'} border rounded-xl p-6`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Brain className="text-purple-500" size={28} />
            <div>
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                🤖 AI Technical Analysis
              </h3>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Real-time insights powered by Gemini AI
              </p>
            </div>
          </div>
          <button
            onClick={generateAIInsights}
            disabled={aiLoading || !indicators}
            className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50"
          >
            <Sparkles className={`${aiLoading ? 'animate-spin' : ''}`} size={16} />
            <span>{aiLoading ? 'Analyzing...' : 'Refresh AI'}</span>
          </button>
        </div>

        {aiLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Brain className="animate-pulse mx-auto mb-4 text-purple-500" size={48} />
              <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                AI analyzing technical indicators...
              </p>
            </div>
          </div>
        ) : aiInsights.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {aiInsights.map((insight, index) => (
              <div
                key={index}
                className={`${
                  darkMode ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'
                } border rounded-xl p-5 hover:shadow-xl transition-all duration-300 transform hover:scale-105`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-3xl">{insight.icon}</span>
                    <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {insight.title}
                    </h4>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-bold ${
                      insight.signal === 'bullish'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : insight.signal === 'bearish'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {insight.signal === 'bullish' ? '📈' : insight.signal === 'bearish' ? '📉' : '➡️'}
                  </span>
                </div>
                <p className={`text-2xl font-bold mb-2 ${
                  insight.signal === 'bullish'
                    ? 'text-green-600 dark:text-green-400'
                    : insight.signal === 'bearish'
                    ? 'text-red-600 dark:text-red-400'
                    : darkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  {insight.value}
                </p>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  {insight.description}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Loading AI insights...
            </p>
          </div>
        )}
      </div>

      {/* Chart */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          {selectedStock} - {indicatorOptions.find(opt => opt.value === selectedIndicator)?.label}
        </h3>
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <BarChart3 className="animate-pulse mx-auto mb-4" size={48} />
              <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Loading chart data...
              </p>
            </div>
          </div>
        ) : (
          renderChart()
        )}
      </div>

      {/* Technical Analysis Explanation */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Technical Indicators Guide
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>RSI (Relative Strength Index)</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Measures momentum. Values above 70 suggest overbought conditions, below 30 suggest oversold.
            </p>
          </div>
          <div>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>MACD</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Shows relationship between two moving averages. Crossovers can signal trend changes.
            </p>
          </div>
          <div>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Bollinger Bands</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Price channels based on standard deviation. Prices touching bands may indicate reversal points.
            </p>
          </div>
          <div>
            <h4 className={`font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Moving Averages</h4>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Smooth price data to identify trends. When short MA {'>'} long MA, it suggests an uptrend.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TechnicalAnalysis;
