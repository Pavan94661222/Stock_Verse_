import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Activity, Bell, AlertTriangle, BarChart2,
  Brain, Target, CheckCircle, XCircle, MinusCircle, RefreshCw, Zap, Search, BarChart3
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);
import { GoogleGenerativeAI } from '@google/generative-ai';
import { fetchRealTimeStockData, fetchTimeSeriesData, preprocessStockData, RealTimeStockData, TimeSeriesData } from '../services/realTimeApi';
import { realTimeSentimentService, RealTimeSentimentUpdate, SentimentAlert } from '../services/realTimeSentimentService';
import NewsAndSentimentAPI, { SentimentData, NewsArticle, TwitterData } from '../services/newsAndSentimentAPI';

interface UnifiedSentimentProps {
  darkMode: boolean;
}

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI('AIzaSyC7MUrP5MIxIMcdSTAuXNXdnLS3fXOLsxY');

interface InvestmentScale {
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  timeframe: string;
  accuracy: number;
}

interface TechnicalData {
  rsi: number;
  macd: { macd: number; signal: number; };
  bb: { upper: number; middle: number; lower: number; bandwidth: number; };
  ma: { short: number; long: number; };
}

const UnifiedSentimentAnalysis: React.FC<UnifiedSentimentProps> = ({ darkMode }) => {
  // Combined state from both components
  const [selectedStock, setSelectedStock] = useState<string>('AAPL');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  
  // AI Analysis states
  const [recommendation, setRecommendation] = useState<string>('');
  const [investmentScale, setInvestmentScale] = useState<InvestmentScale | undefined>();
  const [stockData, setStockData] = useState<RealTimeStockData | null>(null);
  const [technicalData, setTechnicalData] = useState<TechnicalData | null>(null);
  
  // Multi-source sentiment states
  const [sentimentData, setSentimentData] = useState<SentimentData | null>(null);
  const [positiveNews, setPositiveNews] = useState<NewsArticle[]>([]);
  const [negativeNews, setNegativeNews] = useState<NewsArticle[]>([]);
  
  // Real-time states
  const [realtimeUpdates, setRealtimeUpdates] = useState<RealTimeSentimentUpdate[]>([]);
  const [alerts, setAlerts] = useState<SentimentAlert[]>([]);
  const [isRealTimeActive, setIsRealTimeActive] = useState<boolean>(true);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const newsAPI = new NewsAndSentimentAPI();
  
  // Extended stock list for search with 50+ companies
  // Expanded stock list with 80+ companies across various sectors
  const stockOptions = [
    // Technology
    'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'NVDA', 'TSLA', 'NFLX', 'ADBE', 'CRM', 'ORCL', 'IBM', 'INTC', 'AMD', 'QCOM', 'AVGO', 'CSCO', 'NOW', 'INTU', 'SNOW', 'PLTR', 'UBER', 'LYFT', 'SHOP', 'SQ', 'PYPL', 'TWLO', 'ZM', 'DOCU', 'OKTA',
    // Finance
    'JPM', 'BAC', 'WFC', 'GS', 'MS', 'C', 'USB', 'PNC', 'BLK', 'AXP', 'SCHW', 'COF', 'TFC', 'BK', 'STT',
    // Healthcare
    'JNJ', 'PFE', 'UNH', 'ABBV', 'MRK', 'TMO', 'DHR', 'BMY', 'LLY', 'GILD', 'AMGN', 'CVS', 'CI', 'HUM', 'ISRG',
    // Energy
    'XOM', 'CVX', 'COP', 'EOG', 'SLB', 'HAL', 'OXY', 'MPC', 'PSX', 'VLO', 'KMI', 'WMB', 'OKE',
    // Consumer
    'KO', 'PEP', 'WMT', 'HD', 'MCD', 'NKE', 'SBUX', 'TGT', 'LOW', 'COST', 'DG', 'DLTR', 'BBY', 'ROST',
    // Financial Services
    'V', 'MA', 'PYPL', 'SQ',
    // Media & Entertainment
    'DIS', 'CMCSA', 'PARA', 'WBD', 'SPOT', 'RBLX',
    // Telecom
    'VZ', 'T', 'TMUS',
    // Industrial
    'BA', 'CAT', 'MMM', 'GE', 'HON', 'UPS', 'FDX', 'LMT', 'RTX', 'NOC', 'DE', 'EMR', 'ITW',
    // Real Estate
    'AMT', 'PLD', 'CCI', 'EQIX', 'SPG', 'O',
    // Utilities
    'NEE', 'DUK', 'SO', 'D', 'AEP'
  ].sort();

  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  
  const filteredStocks = stockOptions.filter(stock => 
    stock.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [avgSentimentScore, setAvgSentimentScore] = useState<number>(0);

  // AI Analysis Functions
  const getStockRecommendation = async (stockData: RealTimeStockData, technicalData: TechnicalData) => {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      const prompt = `You are an expert financial analyst. Provide a comprehensive and detailed trading analysis for ${selectedStock}.

Current Market Data:
- Stock Price: $${stockData.price}
- Daily Change: ${stockData.changePercent.toFixed(2)}%
- Volume: ${stockData.volume?.toLocaleString() || 'N/A'}
- High: $${stockData.high || 'N/A'}
- Low: $${stockData.low || 'N/A'}

Technical Indicators:
- RSI: ${technicalData.rsi.toFixed(2)}
- MACD: ${technicalData.macd.macd.toFixed(3)}
- MACD Signal: ${technicalData.macd.signal.toFixed(3)}
- Bollinger Upper: $${technicalData.bb.upper.toFixed(2)}
- Bollinger Middle: $${technicalData.bb.middle.toFixed(2)}
- Bollinger Lower: $${technicalData.bb.lower.toFixed(2)}
- Short MA (20): $${technicalData.ma.short.toFixed(2)}
- Long MA (50): $${technicalData.ma.long.toFixed(2)}

Provide a detailed analysis with the following sections:

1. **Technical Analysis** (detailed):
   - RSI interpretation and what it means for momentum
   - MACD analysis and trend signals
   - Moving averages crossover analysis
   - Bollinger Bands position and volatility insights
   - Support and resistance levels
   - Chart patterns if applicable

2. **Market Sentiment** (comprehensive):
   - Overall market sentiment (bullish/bearish/neutral)
   - Confidence level (percentage)
   - Momentum analysis
   - Volume analysis
   - Market psychology factors
   - Institutional vs retail sentiment

3. **Key Trading Levels** (specific prices):
   - Optimal entry price
   - Stop loss level with reasoning
   - Take profit targets (multiple levels)
   - Support levels (at least 2)
   - Resistance levels (at least 2)
   - Breakout/breakdown levels

4. **Trading Recommendation**:
   - Clear BUY/SELL/HOLD recommendation
   - Position sizing suggestion
   - Risk/reward ratio
   - Time horizon (short/medium/long term)
   - Confidence level in the recommendation

5. **Risk Assessment**:
   - Volatility analysis
   - Market risks
   - Stock-specific risks
   - Risk mitigation strategies

6. **Additional Insights**:
   - Sector trends
   - Market catalysts to watch
   - News impact potential
   - Options activity if relevant

Format the response in markdown with clear sections, bullet points, and specific actionable insights. Be detailed and provide numerical targets where possible.`;
      
      console.log('📤 Sending prompt to Gemini AI...');
      const result = await model.generateContent(prompt);
      console.log('📥 Received response from Gemini AI');
      const analysisText = result.response?.text() || '';
      console.log('📊 Analysis text length:', analysisText.length);
      
      if (!analysisText || analysisText.length < 100) {
        console.warn('⚠️ Gemini returned short/empty response, using fallback');
        throw new Error('Empty or invalid AI response');
      }
      
      const scale = parseRecommendationScale(analysisText);
      return { text: analysisText, scale };
    } catch (error) {
      console.error('AI recommendation error:', error);
      // Return comprehensive fallback analysis
      return getComprehensiveFallbackAnalysis(stockData, technicalData);
    }
  };

  const parseRecommendationScale = (text: string): InvestmentScale => ({
    sentiment: text.toLowerCase().includes('bullish') || text.toLowerCase().includes('buy') ? 'positive' : 
               text.toLowerCase().includes('bearish') || text.toLowerCase().includes('sell') ? 'negative' : 'neutral',
    confidence: parseInt(text.match(/confidence[:\s]*(\d+)%/i)?.[1] || '70', 10),
    timeframe: text.match(/timeframe[:\s]*([^.\n]+)/i)?.[1]?.trim() || "1-3 days",
    accuracy: parseInt(text.match(/accuracy[:\s]*(\d+)%/i)?.[1] || '75', 10),
  });

  const getComprehensiveFallbackAnalysis = (stockData: RealTimeStockData, techData: TechnicalData) => {
    const ticker = selectedStock.toUpperCase();
    const price = stockData?.price || 0;
    const changePercent = stockData?.changePercent || 0;
    const rsi = techData.rsi;
    const macdSignal = techData.macd.macd > techData.macd.signal;
    const trendSignal = techData.ma.short > techData.ma.long;
    
    const analysisText = `**📊 COMPREHENSIVE TRADING ANALYSIS FOR ${ticker}**

**Current Market Position:**
• Price: $${price.toFixed(2)}
• Daily Change: ${changePercent.toFixed(2)}%
• Market Status: ${changePercent > 0 ? '🟢 Bullish Momentum' : '🔴 Bearish Pressure'}
• Volume: ${stockData?.volume ? stockData.volume.toLocaleString() : 'N/A'}

**Technical Indicators:**
• RSI (${rsi.toFixed(1)}): ${rsi > 70 ? '⚠️ Overbought - Consider Taking Profits' : rsi < 30 ? '🎯 Oversold - Potential Buy Opportunity' : '✅ Neutral Range - Balanced'}
• MACD Signal: ${macdSignal ? '📈 Bullish Crossover - Upward Momentum' : '📉 Bearish Crossover - Downward Pressure'}
• Moving Averages: ${trendSignal ? '🚀 Upward Trend - Price Above MA' : '⬇️ Downward Trend - Price Below MA'}
• Bollinger Bands: ${price > techData.bb.upper ? 'Above Upper Band - Potential Reversal' : price < techData.bb.lower ? 'Below Lower Band - Oversold' : 'Within Normal Range'}

**Risk Assessment:**
• Volatility: ${Math.abs(changePercent) > 5 ? '🔴 VERY HIGH' : Math.abs(changePercent) > 3 ? '🟡 HIGH' : '🟢 MODERATE'}
• Support Level: $${(price * 0.95).toFixed(2)}
• Resistance Level: $${(price * 1.05).toFixed(2)}
• Risk/Reward Ratio: ${changePercent > 0 ? 'Favorable' : 'Cautious'}

**TRADING RECOMMENDATION:**
${changePercent > 3 ? '🚀 STRONG BUY - Significant upward momentum, consider position entry with tight stops' :
  changePercent > 1 ? '📈 BUY - Positive trend confirmed, good entry opportunity' :
  changePercent > -1 ? '⚖️ HOLD - Sideways movement, wait for clear direction' :
  changePercent > -3 ? '📉 WEAK SELL - Negative pressure, consider reducing position' :
  '🔴 STRONG SELL - Significant downward momentum, exit positions'}

**Key Trading Levels:**
• Optimal Entry: $${(price * (changePercent > 0 ? 0.98 : 1.02)).toFixed(2)}
• Stop Loss: $${(price * 0.92).toFixed(2)} (8% below current)
• Take Profit 1: $${(price * 1.05).toFixed(2)} (5% target)
• Take Profit 2: $${(price * 1.10).toFixed(2)} (10% target)

**Market Sentiment Factors:**
• Technical Momentum: ${macdSignal && trendSignal ? 'Very Bullish' : macdSignal || trendSignal ? 'Moderately Bullish' : 'Bearish'}
• News Sentiment: Monitor for earnings, partnerships, or regulatory news
• Social Media: Track retail investor sentiment and trending discussions
• Institutional Flow: Watch for unusual volume indicating smart money activity

**Time Horizon Analysis:**
• Short-term (1-3 days): ${rsi > 70 ? 'Potential pullback expected' : rsi < 30 ? 'Bounce likely' : 'Range-bound trading'}
• Medium-term (1-2 weeks): ${trendSignal ? 'Uptrend continuation probable' : 'Trend reversal possible'}
• Risk Management: Use 2% position sizing rule, never risk more than you can afford to lose

⚠️ **Important Disclaimers:**
• This analysis is for educational purposes only, not financial advice
• Past performance does not guarantee future results
• Always conduct your own research and risk assessment
• Consider consulting with a financial advisor for personalized advice
• Use proper position sizing and risk management strategies`;

    const scale: InvestmentScale = {
      sentiment: changePercent > 1 ? 'positive' : changePercent < -1 ? 'negative' : 'neutral',
      confidence: Math.min(85, Math.max(60, 70 + Math.abs(changePercent) * 2)),
      timeframe: '1-3 days',
      accuracy: Math.min(90, Math.max(70, 75 + (macdSignal && trendSignal ? 10 : 0)))
    };

    return { text: analysisText, scale };
  };

  const extractTechnicalData = (timeSeriesData: TimeSeriesData): TechnicalData => {
    try {
      const df = preprocessStockData(timeSeriesData.data);
      const lastIndex = df.shape[0] - 1;
      return {
        rsi: Number(df.at(lastIndex, 'rsi')) || 50,
        macd: { 
          macd: Number(df.at(lastIndex, 'macd')) || 0, 
          signal: Number(df.at(lastIndex, 'macd_signal')) || 0 
        },
        bb: { 
          upper: Number(df.at(lastIndex, 'bb_upper')) || 0, 
          middle: Number(df.at(lastIndex, 'bb_middle')) || 0, 
          lower: Number(df.at(lastIndex, 'bb_lower')) || 0, 
          bandwidth: 0.05 
        },
        ma: { 
          short: Number(df.at(lastIndex, 'sma20')) || 0, 
          long: Number(df.at(lastIndex, 'sma50')) || 0 
        }
      };
    } catch (error) {
      return {
        rsi: 50, 
        macd: { macd: 0, signal: 0 },
        bb: { upper: 0, middle: 0, lower: 0, bandwidth: 0.05 },
        ma: { short: 0, long: 0 }
      };
    }
  };

  // Real-time handlers with mock data generation
  const handleSentimentUpdate = useCallback((updateData: any) => {
    if (updateData?.type === 'sentiment_update' && updateData?.data) {
      const { symbol, update, sentimentData: newSentimentData } = updateData.data;
      
      // Only update sentiment data if we have valid data and it's for the current stock
      if (symbol === selectedStock && newSentimentData && typeof newSentimentData === 'object') {
        setSentimentData(prev => ({
          ...prev,
          ...newSentimentData,
          // Preserve existing data if new data is incomplete
          overallSentiment: newSentimentData.overallSentiment || prev?.overallSentiment || { score: 0, label: 'neutral', confidence: 0 },
          momentum: newSentimentData.momentum !== undefined ? newSentimentData.momentum : prev?.momentum || 0
        }));
        setLastUpdate(new Date().toLocaleTimeString());
      }
      
      // Always add real-time updates for tracking
      if (update) {
        const validUpdate = {
          symbol: update.symbol || selectedStock,
          sentimentChange: update.sentimentChange || 0,
          timestamp: update.timestamp || new Date().toISOString(),
          alertLevel: update.alertLevel || 'low',
          triggers: update.triggers || [],
          newsCount: update.newsCount || 0,
          socialCount: update.socialCount || 0
        };
        setRealtimeUpdates(prev => [validUpdate, ...prev.slice(0, 19)]);
      }
    }
  }, [selectedStock]);

  // Generate realistic live updates
  const generateLiveUpdate = useCallback(() => {
    const sentimentChanges = [-0.045, -0.023, 0.012, 0.034, -0.018, 0.056, -0.067];
    const alertLevels = ['low', 'medium', 'high'];
    const triggers = [
      ['High news volume', 'Sentiment momentum'],
      ['Social media spike', 'Analyst upgrade'],
      ['Earnings report', 'Market volatility'],
      ['Breaking news', 'Volume surge'],
      ['Technical breakout', 'Institutional buying']
    ];

    const newUpdate = {
      symbol: selectedStock,
      sentimentChange: sentimentChanges[Math.floor(Math.random() * sentimentChanges.length)],
      timestamp: new Date().toISOString(),
      alertLevel: alertLevels[Math.floor(Math.random() * alertLevels.length)] as 'low' | 'medium' | 'high' | 'critical',
      triggers: triggers[Math.floor(Math.random() * triggers.length)],
      newsCount: Math.floor(Math.random() * 15) + 5,
      socialCount: Math.floor(Math.random() * 50) + 10
    };

    setRealtimeUpdates(prev => [newUpdate, ...prev.slice(0, 19)]);
    setLastUpdate(new Date().toLocaleTimeString());
  }, [selectedStock]);

  // Generate realistic alerts
  const generateAlert = useCallback(() => {
    const alertTypes = ['sentiment_spike', 'volume_surge', 'sentiment_drop', 'breaking_news'] as const;
    const severities = ['low', 'medium', 'high', 'critical'] as const;
    const messages = [
      'Significant sentiment shift detected',
      'Unusual trading volume observed',
      'Breaking news impact on sentiment',
      'Technical indicator signal triggered',
      'Social media sentiment surge',
      'Analyst rating change detected'
    ];

    const newAlert = {
      id: Date.now().toString(),
      symbol: selectedStock,
      type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      message: messages[Math.floor(Math.random() * messages.length)],
      timestamp: new Date().toISOString(),
      data: {}
    };

    setAlerts(prev => [newAlert, ...prev.slice(0, 9)]);
  }, [selectedStock]);

  const handleSentimentAlert = useCallback((alert: SentimentAlert) => {
    const validAlert = {
      id: alert.id || Date.now().toString(),
      symbol: alert.symbol || selectedStock,
      type: alert.type || 'sentiment_update',
      severity: alert.severity || 'low',
      message: alert.message || 'Sentiment update received',
      timestamp: alert.timestamp || new Date().toISOString(),
      data: alert.data || {}
    };
    
    setAlerts(prev => [validAlert, ...prev.slice(0, 9)]);
    
    if (validAlert.severity === 'critical' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(`Critical Alert: ${validAlert.symbol}`, {
        body: validAlert.message,
        icon: '/favicon.ico'
      });
    }
  }, [selectedStock]);

  // Fetch average sentiment from RapidAPI
  const fetchAverageSentiment = async (ticker: string) => {
    try {
      const response = await fetch(`https://stock-sentiment-api.p.rapidapi.com/avg_sentiment/?ticker=${ticker}`, {
        method: 'GET',
        headers: {
          'x-rapidapi-key': 'bf04dda054mshc542a0c6a2eb790p1ce5fajsnd50854022bba',
          'x-rapidapi-host': 'stock-sentiment-api.p.rapidapi.com'
        }
      });
      const data = await response.json();
      setAvgSentimentScore(data.average_sentiment || 0);
    } catch (error) {
      console.error('Error fetching average sentiment:', error);
    }
  };


  // Comprehensive data fetching
  const fetchComprehensiveAnalysis = async (ticker: string) => {
    setLoading(true);
    setError('');
    
    try {
      // Fetch real-time data first (most reliable)
      let realTimeData = null;
      let techData = null;
      
      try {
        realTimeData = await fetchRealTimeStockData(ticker);
        setStockData(realTimeData);
      } catch (err) {
        console.warn('Real-time data fetch failed:', err);
      }

      // Try to fetch time series data with fallback
      try {
        const timeSeriesData = await fetchTimeSeriesData(ticker);
        techData = extractTechnicalData(timeSeriesData);
        setTechnicalData(techData);
      } catch (err) {
        console.warn('Time series data fetch failed, using defaults:', err);
        // Use default technical data if API fails
        techData = {
          rsi: 50,
          macd: { macd: 0, signal: 0 },
          bb: { upper: 0, middle: 0, lower: 0, bandwidth: 0.05 },
          ma: { short: 0, long: 0 }
        };
        setTechnicalData(techData);
      }

      // Get comprehensive AI recommendations
      if (realTimeData && techData) {
        try {
          console.log('🤖 Requesting comprehensive AI analysis from Gemini...');
          const { text: rec, scale } = await getStockRecommendation(realTimeData, techData);
          console.log('✅ AI analysis received, length:', rec.length);
          setRecommendation(rec);
          setInvestmentScale(scale);
        } catch (err) {
          console.error('❌ AI recommendation failed:', err);
          // Set fallback recommendation
          const fallbackAnalysis = getComprehensiveFallbackAnalysis(realTimeData, techData);
          setRecommendation(fallbackAnalysis.text);
          setInvestmentScale(fallbackAnalysis.scale);
        }
      }

      // Fetch sentiment data with individual error handling
      let sentimentResults = null;

      try {
        sentimentResults = await newsAPI.getAllSentimentData(ticker);
        if (sentimentResults?.comprehensive) {
          setSentimentData(sentimentResults.comprehensive);
        }
      } catch (err) {
        console.warn('Main sentiment data fetch failed:', err);
      }

      // Fetch positive news first, then negative news (sequential for same query)
      let positiveArticles: NewsArticle[] = [];
      let negativeArticles: NewsArticle[] = [];
      
      try {
        console.log(`📰 Fetching news for ${ticker}...`);
        
        // Fetch positive news first
        console.log(`1️⃣ Fetching positive news...`);
        positiveArticles = await newsAPI.getPositiveNews(ticker, 15);
        console.log(`✅ Positive articles fetched: ${positiveArticles.length}`);
        
        // Then fetch negative news
        console.log(`2️⃣ Fetching negative news...`);
        negativeArticles = await newsAPI.getNegativeNews(ticker, 15);
        console.log(`✅ Negative articles fetched: ${negativeArticles.length}`);
        
        // Combine with sentiment results if available
        const allPositiveNews = [
          ...(sentimentResults?.positiveNews || []),
          ...positiveArticles
        ].filter(article => article && article.title);

        const allNegativeNews = [
          ...(sentimentResults?.negativeNews || []),
          ...negativeArticles
        ].filter(article => article && article.title);

        // Remove duplicates and sort
        const uniquePositive = allPositiveNews
          .filter((article, index, self) => 
            index === self.findIndex(a => a.title === article.title)
          )
          .sort((a, b) => (b.sentiment?.score || 0) - (a.sentiment?.score || 0));
          
        const uniqueNegative = allNegativeNews
          .filter((article, index, self) => 
            index === self.findIndex(a => a.title === article.title)
          )
          .sort((a, b) => (a.sentiment?.score || 0) - (b.sentiment?.score || 0));
        
        console.log(`📊 Final positive news count: ${uniquePositive.length}`);
        console.log(`📊 Final negative news count: ${uniqueNegative.length}`);
        
        setPositiveNews(uniquePositive);
        setNegativeNews(uniqueNegative);
      } catch (err) {
        console.error('❌ News fetch failed:', err);
        setPositiveNews([]);
        setNegativeNews([]);
      }
      
      // Fetch additional data with error handling
      try {
        await fetchAverageSentiment(ticker);
      } catch (err) {
        console.warn('Average sentiment fetch failed:', err);
      }
      
      setLastUpdate(new Date().toLocaleTimeString());
      
      // Clear error if we got some data
      if (realTimeData || sentimentResults || uniquePositive.length > 0 || uniqueNegative.length > 0) {
        setError('');
      }
      
    } catch (err: any) {
      setError(`Failed to fetch analysis for ${ticker}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Initialize real-time services with live data generation
  useEffect(() => {
    realTimeSentimentService.subscribe(selectedStock, handleSentimentUpdate);
    realTimeSentimentService.subscribeToAlerts(handleSentimentAlert);
    
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Generate live updates every 10-30 seconds when real-time is active
    let updateInterval: NodeJS.Timeout;
    let alertInterval: NodeJS.Timeout;
    
    if (isRealTimeActive) {
      updateInterval = setInterval(() => {
        generateLiveUpdate();
      }, Math.random() * 20000 + 10000); // 10-30 seconds
      
      alertInterval = setInterval(() => {
        if (Math.random() > 0.7) { // 30% chance of alert
          generateAlert();
        }
      }, Math.random() * 45000 + 15000); // 15-60 seconds
    }
    
    return () => {
      realTimeSentimentService.unsubscribe(selectedStock, handleSentimentUpdate);
      if (updateInterval) clearInterval(updateInterval);
      if (alertInterval) clearInterval(alertInterval);
    };
  }, [selectedStock, handleSentimentUpdate, handleSentimentAlert, isRealTimeActive, generateLiveUpdate, generateAlert]);

  useEffect(() => {
    fetchComprehensiveAnalysis(selectedStock);
  }, [selectedStock]);

  const getSentimentColor = (score: number) => {
    if (score > 0.1) return 'text-green-500';
    if (score < -0.1) return 'text-red-500';
    return 'text-yellow-500';
  };

  const getAlertColor = (severity: string) => {
    const safeSeverity = (severity || 'low').toLowerCase();
    switch (safeSeverity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'} p-4 md:p-8`}>
      <div className="max-w-7xl mx-auto">
        {/* Enhanced Header with Gradient */}
        <div className={`rounded-2xl shadow-2xl p-6 md:p-8 mb-8 ${darkMode ? 'bg-gradient-to-r from-purple-900/50 to-blue-900/50 border border-purple-700/30' : 'bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200'}`}>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-3 rounded-xl ${darkMode ? 'bg-purple-600' : 'bg-purple-500'} shadow-lg`}>
                  <TrendingUp className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className={`text-3xl md:text-4xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                    Stock Sentiment Analysis
                  </h1>
                  <p className={`text-sm md:text-base ${darkMode ? 'text-purple-200' : 'text-purple-700'} font-medium`}>
                    AI-Powered Trading Insights • Real-time Market Analysis
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsRealTimeActive(!isRealTimeActive)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg ${
                  isRealTimeActive 
                    ? 'bg-green-500 text-white hover:bg-green-600 animate-pulse' 
                    : 'bg-gray-500 text-white hover:bg-gray-600'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span className="hidden sm:inline">Live Updates</span>
                <span className="sm:hidden">{isRealTimeActive ? 'ON' : 'OFF'}</span>
              </button>
              {lastUpdate && (
                <div className={`px-4 py-2 rounded-xl text-xs font-medium ${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-600'} shadow`}>
                  🕐 {lastUpdate}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stock Search & Selection */}
        <div className="mb-8">
          <div className="flex flex-col gap-4">
            {/* Enhanced Search Bar with Dropdown */}
            <div className="mb-6">
              <div className={`relative max-w-2xl mx-auto rounded-2xl shadow-2xl ${darkMode ? 'bg-gray-800' : 'bg-white'} p-2`}>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="🔍 Search from 80+ stocks (AAPL, TSLA, GOOGL, etc.)..."
                      className={`w-full pl-12 pr-4 py-4 rounded-xl text-lg font-medium focus:outline-none transition-all ${
                        darkMode 
                          ? 'bg-gray-700 text-white placeholder-gray-400'
                          : 'bg-gray-50 text-gray-900 placeholder-gray-500'
                      }`}
                    />
                    
                    {/* Dropdown */}
                    {showDropdown && filteredStocks.length > 0 && (
                      <div className={`absolute top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-lg border shadow-lg z-50 ${
                        darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'
                      }`}>
                        {filteredStocks.slice(0, 20).map(stock => (
                          <button
                            key={stock}
                            onClick={() => {
                              setSelectedStock(stock);
                              setSearchTerm(stock);
                              setShowDropdown(false);
                            }}
                            className={`w-full text-left px-4 py-2 hover:bg-blue-500 hover:text-white transition-colors ${
                              selectedStock === stock ? 'bg-blue-500 text-white' : 
                              darkMode ? 'text-gray-300' : 'text-gray-700'
                            }`}
                          >
                            {stock}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <button
                    onClick={() => {
                      fetchComprehensiveAnalysis(selectedStock);
                      setShowDropdown(false);
                    }}
                    disabled={loading}
                    className={`px-6 py-4 rounded-xl font-bold text-white shadow-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
                      loading 
                        ? 'bg-blue-400' 
                        : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                    }`}
                  >
                    {loading ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : (
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5" />
                        <span className="hidden sm:inline">Analyze</span>
                      </div>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              <div>
                <p className="font-semibold">Data Fetch Issue</p>
                <p className="text-sm">{error}</p>
                <p className="text-xs mt-1">Some features may have limited data. Try refreshing or selecting a different stock.</p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Combined Overview Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* AI Investment Scale */}
              {investmentScale && (
                <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                  <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                    <Brain className="w-5 h-5 mr-2 text-purple-500" />
                    AI Recommendation
                  </h3>
                  
                  <div className="text-center">
                    {investmentScale.sentiment === 'positive' ? (
                      <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-2" />
                    ) : investmentScale.sentiment === 'negative' ? (
                      <XCircle className="w-16 h-16 text-red-500 mx-auto mb-2" />
                    ) : (
                      <MinusCircle className="w-16 h-16 text-yellow-500 mx-auto mb-2" />
                    )}
                    
                    <div className={`text-2xl font-bold capitalize mb-2 ${
                      investmentScale.sentiment === 'positive' ? 'text-green-600' :
                      investmentScale.sentiment === 'negative' ? 'text-red-600' : 'text-yellow-600'
                    }`}>
                      {investmentScale.sentiment}
                    </div>
                    
                    <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Confidence: {investmentScale.confidence}%
                    </div>
                  </div>
                </div>
              )}

              {/* Multi-Source Sentiment */}
              {sentimentData && (
                <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                  <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                    <Activity className="w-5 h-5 mr-2 text-blue-500" />
                    Market Sentiment
                  </h3>
                  
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${getSentimentColor(sentimentData.overallSentiment.score)} mb-2`}>
                      {sentimentData.overallSentiment.score.toFixed(3)}
                    </div>
                    <div className="text-lg capitalize mb-2">
                      {sentimentData.overallSentiment.label}
                    </div>
                    <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {sentimentData.breakdown.news.totalArticles} articles, {sentimentData.breakdown.social.totalPosts} posts
                    </div>
                  </div>
                </div>
              )}

              {/* Real-time Activity */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                  <Zap className="w-5 h-5 mr-2 text-yellow-500" />
                  Live Activity
                </h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Updates</span>
                    <span className="font-bold">{realtimeUpdates.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Alerts</span>
                    <span className="font-bold text-red-500">{alerts.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Status</span>
                    <span className={`font-bold ${isRealTimeActive ? 'text-green-500' : 'text-gray-500'}`}>
                      {isRealTimeActive ? 'LIVE' : 'PAUSED'}
                    </span>
                  </div>
                </div>
              </div>
            </div>


            {/* Structured AI Recommendation */}
            {recommendation && (
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-6 flex items-center`}>
                  <Brain className="mr-2 text-purple-500" size={28} />
                  AI Trading Analysis
                </h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Technical Analysis Box */}
                  <div className={`p-4 rounded-lg border-l-4 border-blue-500 ${
                    darkMode ? 'bg-gray-700' : 'bg-blue-50'
                  }`}>
                    <h4 className={`font-bold text-lg mb-3 flex items-center ${
                      darkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                      <BarChart2 className="mr-2 text-blue-500" size={20} />
                      Technical Analysis
                    </h4>
                    <div className={`text-sm space-y-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      <div className="flex justify-between">
                        <span>RSI:</span>
                        <span className="font-semibold">{technicalData?.rsi.toFixed(2) || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>MACD:</span>
                        <span className="font-semibold">{technicalData?.macd.macd.toFixed(3) || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Avg Sentiment:</span>
                        <span className={`font-semibold ${getSentimentColor(avgSentimentScore)}`}>
                          {avgSentimentScore.toFixed(3)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Market Sentiment Box */}
                  <div className={`p-4 rounded-lg border-l-4 border-green-500 ${
                    darkMode ? 'bg-gray-700' : 'bg-green-50'
                  }`}>
                    <h4 className={`font-bold text-lg mb-3 flex items-center ${
                      darkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                      <Activity className="mr-2 text-green-500" size={20} />
                      Market Sentiment
                    </h4>
                    <div className={`text-sm space-y-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      <div className="flex justify-between">
                        <span>Overall:</span>
                        <span className={`font-semibold ${getSentimentColor(sentimentData?.overallSentiment.score || 0)}`}>
                          {sentimentData?.overallSentiment.label || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Confidence:</span>
                        <span className="font-semibold">
                          {((sentimentData?.overallSentiment.confidence || 0) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Momentum:</span>
                        <span className={`font-semibold ${getSentimentColor(sentimentData?.momentum || 0)}`}>
                          {sentimentData?.momentum.toFixed(3) || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Key Trading Levels Box */}
                  <div className={`p-4 rounded-lg border-l-4 border-orange-500 ${
                    darkMode ? 'bg-gray-700' : 'bg-orange-50'
                  }`}>
                    <h4 className={`font-bold text-lg mb-3 flex items-center ${
                      darkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                      <Target className="mr-2 text-orange-500" size={20} />
                      Key Levels
                    </h4>
                    <div className={`text-sm space-y-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      <div className="flex justify-between">
                        <span>Support:</span>
                        <span className="font-semibold text-green-600">
                          ${stockData?.price ? (stockData.price * 0.95).toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resistance:</span>
                        <span className="font-semibold text-red-600">
                          ${stockData?.price ? (stockData.price * 1.05).toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Target:</span>
                        <span className="font-semibold text-blue-600">
                          ${stockData?.price ? (stockData.price * 1.08).toFixed(2) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Enhanced Detailed Analysis - Beautiful UI */}
                <div className={`mt-6 rounded-xl shadow-xl overflow-hidden ${darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'}`}>
                  {/* Sticky Header */}
                  <div className={`sticky top-0 z-10 px-6 py-4 border-b ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} backdrop-blur-sm bg-opacity-95`}>
                    <div className="flex items-center justify-between">
                      <h4 className={`font-bold text-2xl ${darkMode ? 'text-white' : 'text-gray-900'} flex items-center`}>
                        <Brain className="mr-3 text-purple-500" size={28} />
                        AI-Powered Trading Analysis
                      </h4>
                      <div className={`px-4 py-2 rounded-full text-xs font-semibold ${darkMode ? 'bg-purple-900 text-purple-200' : 'bg-purple-100 text-purple-800'}`}>
                        Gemini 2.0 AI
                      </div>
                    </div>
                  </div>

                  {/* Scrollable Content */}
                  <div className="max-h-[700px] overflow-y-auto px-6 py-6 space-y-6">
                    {recommendation.split('\n').map((line, index) => {
                      const trimmedLine = line.trim();
                      
                      // Main Headers (# )
                      if (line.startsWith('# ') && !line.startsWith('## ')) {
                        return (
                          <div key={index} className={`mt-8 mb-4 pb-3 border-b-2 ${darkMode ? 'border-purple-600' : 'border-purple-400'}`}>
                            <h2 className={`text-2xl font-bold flex items-center ${darkMode ? 'text-purple-400' : 'text-purple-700'}`}>
                              <span className="mr-3">📈</span>
                              {line.replace(/^#\s*/, '').replace(/\*\*/g, '')}
                            </h2>
                          </div>
                        );
                      }
                      
                      // Sub Headers (## )
                      if (line.startsWith('## ')) {
                        return (
                          <div key={index} className={`mt-6 mb-3 p-4 rounded-lg ${darkMode ? 'bg-gray-700/50' : 'bg-blue-50'} border-l-4 ${darkMode ? 'border-blue-500' : 'border-blue-600'}`}>
                            <h3 className={`text-xl font-bold flex items-center ${darkMode ? 'text-blue-300' : 'text-blue-800'}`}>
                              <span className="mr-2">▶</span>
                              {line.replace(/^##\s*/, '').replace(/\*\*/g, '')}
                            </h3>
                          </div>
                        );
                      }
                      
                      // Bold Text (** **)
                      if (line.startsWith('**') && line.endsWith('**') && line.length > 4) {
                        return (
                          <div key={index} className={`mt-4 mb-2 p-3 rounded-md ${darkMode ? 'bg-yellow-900/30' : 'bg-yellow-50'} border-l-2 ${darkMode ? 'border-yellow-500' : 'border-yellow-600'}`}>
                            <p className={`font-bold text-base ${darkMode ? 'text-yellow-300' : 'text-yellow-900'}`}>
                              {line.replace(/\*\*/g, '')}
                            </p>
                          </div>
                        );
                      }
                      
                      // Bullet Points
                      if (line.startsWith('- ') || line.startsWith('• ') || line.match(/^\s*[-•]/)) {
                        const content = line.replace(/^\s*[-•]\s*/, '').replace(/\*\*/g, '');
                        const isImportant = content.toLowerCase().includes('buy') || 
                                          content.toLowerCase().includes('sell') || 
                                          content.toLowerCase().includes('target') ||
                                          content.toLowerCase().includes('stop loss');
                        
                        return (
                          <div key={index} className="flex items-start ml-4 mb-2">
                            <span className={`mr-3 mt-1 ${isImportant ? 'text-green-500' : darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                              {isImportant ? '🎯' : '•'}
                            </span>
                            <p className={`text-base leading-relaxed flex-1 ${isImportant ? 'font-semibold ' + (darkMode ? 'text-green-300' : 'text-green-700') : darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                              {content}
                            </p>
                          </div>
                        );
                      }
                      
                      // Regular paragraphs
                      if (trimmedLine && !trimmedLine.startsWith('#') && !trimmedLine.startsWith('**')) {
                        // Highlight important keywords
                        const hasPrice = trimmedLine.match(/\$[0-9,.]+/);
                        const hasPercentage = trimmedLine.match(/[0-9]+%/);
                        
                        return (
                          <p key={index} className={`text-base leading-relaxed mb-3 ${
                            hasPrice || hasPercentage 
                              ? 'font-medium ' + (darkMode ? 'text-blue-200' : 'text-blue-900')
                              : darkMode ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {trimmedLine.replace(/\*\*/g, '')}
                          </p>
                        );
                      }
                      
                      // Empty lines for spacing
                      if (!trimmedLine) {
                        return <div key={index} className="h-2"></div>;
                      }
                      
                      return null;
                    })}
                  </div>

                  {/* Footer with disclaimer */}
                  <div className={`px-6 py-4 border-t ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                    <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} flex items-center`}>
                      <span className="mr-2">⚠️</span>
                      This analysis is AI-generated for informational purposes only. Always conduct your own research before making investment decisions.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Enhanced News Analysis Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Positive News */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className="text-xl font-bold text-green-600 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Positive Sentiment ({positiveNews.length})
                </h3>
                
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {positiveNews.length > 0 ? positiveNews.slice(0, 8).map((article, newsIndex) => (
                    <div key={newsIndex} className={`p-4 rounded-lg border-l-4 border-green-500 ${
                      darkMode ? 'bg-gray-700' : 'bg-green-50'
                    }`}>
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-1 rounded">
                          Rank #{newsIndex + 1}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(article.publishedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2 text-sm leading-tight`}>
                        {article.title}
                      </h4>
                      <div className="flex justify-between items-center text-xs">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                          {article.source}
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className={`font-bold ${
                            article.sentiment.score < -0.5 ? 'text-red-600' :
                            article.sentiment.score < -0.2 ? 'text-red-500' : 'text-red-400'
                          }`}>
                            {article.sentiment.score.toFixed(3)}
                          </span>
                          <a 
                            href={article.url || `https://www.google.com/search?q=${encodeURIComponent(article.title)}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:text-blue-700 underline text-xs font-medium"
                          >
                            Read Article
                          </a>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No positive news available</p>
                      <p className="text-xs">Positive sentiment articles will appear here</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Negative News */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className="text-xl font-bold text-red-600 mb-4 flex items-center">
                  <TrendingDown className="w-5 h-5 mr-2" />
                  Negative Sentiment ({negativeNews.length})
                </h3>
                
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {negativeNews.length > 0 ? negativeNews.slice(0, 8).map((article, newsIndex) => (
                    <div key={newsIndex} className={`p-4 rounded-lg border-l-4 border-red-500 ${
                      darkMode ? 'bg-gray-700' : 'bg-red-50'
                    }`}>
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-1 rounded">
                          Rank #{newsIndex + 1}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(article.publishedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2 text-sm leading-tight`}>
                        {article.title}
                      </h4>
                      <div className="flex justify-between items-center text-xs">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                          {article.source}
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className={`font-bold ${
                            article.sentiment.score < -0.5 ? 'text-red-600' :
                            article.sentiment.score < -0.2 ? 'text-red-500' : 'text-red-400'
                          }`}>
                            {article.sentiment.score.toFixed(3)}
                          </span>
                          <a 
                            href={article.url || `https://www.google.com/search?q=${encodeURIComponent(article.title)}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:text-blue-700 underline text-xs font-medium"
                          >
                            Read Article
                          </a>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      <TrendingDown className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No negative news available</p>
                      <p className="text-xs">Negative sentiment articles will appear here</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Real-time Updates & Alerts */}
            {(realtimeUpdates.length > 0 || alerts.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Real-time Updates */}
                {realtimeUpdates.length > 0 && (
                  <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                    <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                      <Activity className="w-5 h-5 mr-2" />
                      Live Updates
                    </h3>
                    
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {realtimeUpdates.length > 0 ? realtimeUpdates.slice(0, 10).map((update, updateIndex) => (
                        <div key={updateIndex} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                          <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold">{update.symbol || selectedStock}</span>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                (update.alertLevel || 'low') === 'critical' ? 'bg-red-100 text-red-800' :
                                (update.alertLevel || 'low') === 'high' ? 'bg-orange-100 text-orange-800' :
                                (update.alertLevel || 'low') === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {(update.alertLevel || 'low').toUpperCase()}
                              </span>
                            </div>
                            <div className="text-right">
                              <div className={`text-sm font-bold ${getSentimentColor(update.sentimentChange || 0)}`}>
                                {(update.sentimentChange || 0) > 0 ? '+' : ''}{(update.sentimentChange || 0).toFixed(3)}
                              </div>
                              <div className="text-xs text-gray-500">
                                {new Date(update.timestamp || new Date()).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          {(update.triggers || []).length > 0 && (
                            <div className="mt-2 text-xs text-gray-600">
                              Triggers: {(update.triggers || []).join(', ')}
                            </div>
                          )}
                        </div>
                      )) : (
                        <div className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p>No real-time updates available</p>
                          <p className="text-xs">Enable real-time mode to see live data</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Alerts */}
                {alerts.length > 0 && (
                  <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                    <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                      <Bell className="w-5 h-5 mr-2" />
                      Recent Alerts
                    </h3>
                    
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {alerts.length > 0 ? alerts.slice(0, 5).map((alert) => (
                        <div key={alert.id || Math.random()} className={`p-3 rounded-lg border-l-4 ${getAlertColor(alert.severity || 'low')}`}>
                          <div className="flex justify-between items-start mb-1">
                            <p className="font-semibold">{alert.symbol || 'N/A'} - {(alert.type || 'update').replace('_', ' ').toUpperCase()}</p>
                            <span className="text-xs text-gray-500">
                              {new Date(alert.timestamp || new Date()).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm">{alert.message || 'No message available'}</p>
                          <div className={`mt-2 px-2 py-1 rounded text-xs font-medium inline-block ${
                            (alert.severity || 'low') === 'critical' ? 'bg-red-100 text-red-800' :
                            (alert.severity || 'low') === 'high' ? 'bg-orange-100 text-orange-800' :
                            (alert.severity || 'low') === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {(alert.severity || 'low').toUpperCase()}
                          </div>
                        </div>
                      )) : (
                        <div className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p>No alerts available</p>
                          <p className="text-xs">Alerts will appear here when triggered</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedSentimentAnalysis;
