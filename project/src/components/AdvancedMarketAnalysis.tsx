import React, { useState, useEffect } from 'react';
import marketDataAPI from '../services/marketDataAPI';
import yahooFinnhubAPI from '../services/yahooFinnhubAPI';
import yahooFinanceAPI from '../services/yahooFinanceAPI';
import { 
  Brain, TrendingUp, TrendingDown, AlertTriangle, Target, 
  Zap, Activity, BarChart3, PieChart, RefreshCw, Eye,
  Globe, Calendar, Clock, DollarSign, Percent, Volume2,
  ArrowUpRight, ArrowDownRight, Star, Award, LineChart
} from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Line, Bar, Radar, Doughnut } from 'react-chartjs-2';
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
  RadialLinearScale,
  ArcElement
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement,
  RadialLinearScale,
  ArcElement
);

interface AdvancedMarketAnalysisProps {
  darkMode: boolean;
}

interface MarketSentiment {
  overall: 'bullish' | 'bearish' | 'neutral';
  score: number;
  confidence: number;
  factors: {
    technical: number;
    fundamental: number;
    news: number;
    social: number;
  };
}

interface SectorAnalysis {
  sector: string;
  performance: number;
  momentum: number;
  volatility: number;
  outlook: 'positive' | 'negative' | 'neutral';
  topStocks: string[];
}

interface MarketRegime {
  regime: 'bull_market' | 'bear_market' | 'sideways' | 'volatile';
  confidence: number;
  duration: number;
  characteristics: string[];
}

interface RiskMetrics {
  vix: number;
  marketStress: number;
  correlations: number;
  liquidityRisk: number;
  geopoliticalRisk: number;
}

interface MarketMover {
  symbol: string;
  name: string;
  change: number;
  price: number;
  changesPercentage: number;
}

interface MarketMovers {
  gainers: MarketMover[];
  losers: MarketMover[];
  mostActive: MarketMover[];
}

interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface MarketIndices {
  sp500: MarketIndex;
  dow: MarketIndex;
  nasdaq: MarketIndex;
  vix: MarketIndex;
}

interface TrendingStock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}


const genAI = new GoogleGenerativeAI('AIzaSyC7MUrP5MIxIMcdSTAuXNXdnLS3fXOLsxY');

const AdvancedMarketAnalysis: React.FC<AdvancedMarketAnalysisProps> = ({ darkMode }) => {
  const [marketSentiment, setMarketSentiment] = useState<MarketSentiment | null>(null);
  const [sectorAnalysis, setSectorAnalysis] = useState<SectorAnalysis[]>([]);
  const [marketRegime, setMarketRegime] = useState<MarketRegime | null>(null);
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null);
  const [marketMovers, setMarketMovers] = useState<MarketMovers | null>(null);
  const [marketIndices, setMarketIndices] = useState<MarketIndices | null>(null);
  const [trendingStocks, setTrendingStocks] = useState<TrendingStock[]>([]);
  const [aiInsightBoxes, setAiInsightBoxes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState('1D');
  
  // New Yahoo Finance API states
  const [yahooMovers, setYahooMovers] = useState<any>(null);
  const [yahooTrending, setYahooTrending] = useState<any[]>([]);
  const [indianIndices, setIndianIndices] = useState<any[]>([]);
  const [analystRecs, setAnalystRecs] = useState<any[]>([]);
  const [upgradesDowngrades, setUpgradesDowngrades] = useState<any[]>([]);
  const [marketSummaryWithSpark, setMarketSummaryWithSpark] = useState<any[]>([]);
  const [screenerStocks, setScreenerStocks] = useState<any[]>([]);
  const [indianTrending, setIndianTrending] = useState<any[]>([]);
  const [sparkChartData, setSparkChartData] = useState<any[]>([]);

  const timeframes = ['1D', '1W', '1M', '3M', '6M', '1Y'];

  useEffect(() => {
    fetchAdvancedAnalysis();
  }, [selectedTimeframe]);

  const fetchAdvancedAnalysis = async () => {
    setLoading(true);
    try {
      // Generate comprehensive market analysis
      await Promise.all([
        generateMarketSentiment(),
        generateSectorAnalysis(),
        generateMarketRegime(),
        generateRiskMetrics(),
        generateMarketMovers(),
        generateMarketIndices(),
        generateTrendingStocks(),
        // New Yahoo Finance API calls
        fetchYahooMarketMovers(),
        fetchYahooTrending(),
        fetchIndianIndices(),
        fetchTopStocksAnalystRecs(),
        fetchMarketSummaryWithSpark(),
        fetchScreenerStocks(),
        fetchIndianTrendingStocks(),
        fetchSparkChartsForIndices()
      ]);
      
      // Generate AI insights AFTER all data is loaded
      await generateAIInsights();
      
      console.log('✅ All data loaded successfully');
    } catch (error) {
      console.error('Error fetching advanced analysis:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMarketSentiment = async () => {
    try {
      console.log('🔄 Fetching real market sentiment...');
      const sentiment = await marketDataAPI.getMarketSentiment();
      setMarketSentiment(sentiment);
    } catch (error) {
      console.error('Error in generateMarketSentiment:', error);
      // Fallback to mock data
      const sentiment: MarketSentiment = {
        overall: 'neutral',
        score: 50,
        confidence: 60,
        factors: {
          technical: 50,
          fundamental: 50,
          news: 50,
          social: 50
        }
      };
      setMarketSentiment(sentiment);
    }
  };

  const generateSectorAnalysis = async () => {
    try {
      console.log('🔄 Fetching real sector performance...');
      const analysis = await marketDataAPI.getSectorPerformance();
      setSectorAnalysis(analysis);
    } catch (error) {
      console.error('Error in generateSectorAnalysis:', error);
      // Fallback to mock data
      const sectors = [
        'Technology', 'Healthcare', 'Financial', 'Energy', 'Consumer Discretionary',
        'Industrials', 'Materials', 'Utilities', 'Real Estate', 'Communication Services'
      ];
      const analysis = sectors.map(sector => {
        const randomValue = Math.random();
        return {
          sector,
          performance: (Math.random() - 0.5) * 10,
          momentum: Math.random() * 100,
          volatility: Math.random() * 30,
          outlook: (randomValue > 0.66 ? 'positive' : randomValue > 0.33 ? 'neutral' : 'negative') as 'positive' | 'negative' | 'neutral',
          topStocks: []
        };
      });
      setSectorAnalysis(analysis);
    }
  };

  const generateMarketRegime = async () => {
    try {
      console.log('🔄 Fetching real market regime...');
      const regime = await marketDataAPI.getMarketRegime();
      setMarketRegime(regime);
    } catch (error) {
      console.error('Error in generateMarketRegime:', error);
      // Fallback to mock data
      const regime: MarketRegime = {
        regime: 'sideways',
        confidence: 65,
        duration: 45,
        characteristics: [
          'Market data temporarily unavailable',
          'Using historical patterns',
          'Monitor for regime changes',
          'Maintain balanced portfolio'
        ]
      };
      setMarketRegime(regime);
    }
  };

  const generateMarketMovers = async () => {
    try {
      console.log('📊 Fetching real market movers...');
      const movers = await marketDataAPI.getMarketMovers();
      setMarketMovers(movers);
    } catch (error) {
      console.error('Error in generateMarketMovers:', error);
    }
  };

  const generateMarketIndices = async () => {
    try {
      console.log('📊 Fetching Market Indices from Yahoo Finance...');
      const indices = await yahooFinnhubAPI.getMarketIndices();
      setMarketIndices(indices);
    } catch (error) {
      console.error('Error in generateMarketIndices:', error);
    }
  };

  const generateTrendingStocks = async () => {
    try {
      console.log('🔥 Fetching Trending Stocks from Yahoo Finance...');
      const trending = await yahooFinnhubAPI.getTrendingStocks();
      setTrendingStocks(trending);
    } catch (error) {
      console.error('Error in generateTrendingStocks:', error);
    }
  };


  // New Yahoo Finance API fetch functions
  const fetchYahooMarketMovers = async () => {
    try {
      console.log('📊 Fetching Yahoo Market Movers...');
      const movers = await yahooFinanceAPI.getMarketMovers('US', 6);
      setYahooMovers(movers);
    } catch (error) {
      console.error('Error fetching Yahoo movers:', error);
    }
  };

  const fetchYahooTrending = async () => {
    try {
      console.log('🔥 Fetching Yahoo Trending Tickers...');
      const trending = await yahooFinanceAPI.getTrendingTickers('US', 8);
      setYahooTrending(trending);
    } catch (error) {
      console.error('Error fetching Yahoo trending:', error);
    }
  };

  const fetchIndianIndices = async () => {
    try {
      console.log('🇮🇳 Fetching Indian Market Indices...');
      const indices = await yahooFinanceAPI.getIndianMarketIndices();
      setIndianIndices(indices);
    } catch (error) {
      console.error('Error fetching Indian indices:', error);
    }
  };

  const fetchMarketSummaryWithSpark = async () => {
    try {
      console.log('📊 Fetching Market Summary with Spark Charts...');
      const summary = await yahooFinanceAPI.getMarketSummaryWithSpark('US');
      setMarketSummaryWithSpark(summary);
    } catch (error) {
      console.error('Error fetching market summary with spark:', error);
    }
  };

  const fetchScreenerStocks = async () => {
    try {
      console.log('🔍 Fetching Screener Stocks...');
      const stocks = await yahooFinanceAPI.getScreenerStocks('MOST_ACTIVES', 10);
      setScreenerStocks(stocks);
    } catch (error) {
      console.error('Error fetching screener stocks:', error);
    }
  };

  const fetchIndianTrendingStocks = async () => {
    try {
      console.log('🇮🇳 Fetching Indian Trending Stocks...');
      const trending = await yahooFinanceAPI.getTrendingTickers('IN', 8);
      setIndianTrending(trending);
    } catch (error) {
      console.error('Error fetching Indian trending:', error);
    }
  };

  const fetchSparkChartsForIndices = async () => {
    try {
      console.log('📈 Fetching Spark Charts for Major Indices...');
      const symbols = ['^GSPC', '^DJI', '^IXIC', '^NSEI', '^BSESN'];
      const sparkData = await yahooFinanceAPI.getSparkData(symbols, '5m', '1d');
      setSparkChartData(sparkData);
    } catch (error) {
      console.error('Error fetching spark charts:', error);
    }
  };

  const fetchTopStocksAnalystRecs = async () => {
    try {
      console.log('👔 Fetching Analyst Recommendations...');
      const topSymbols = ['AAPL', 'TSLA', 'NVDA', 'MSFT'];
      const recs = await Promise.all(
        topSymbols.map(async (symbol) => {
          const rec = await yahooFinanceAPI.getRecommendations(symbol);
          const upgrades = await yahooFinanceAPI.getUpgradesDowngrades(symbol);
          return { symbol, recommendation: rec, upgrades: upgrades.slice(0, 3) };
        })
      );
      setAnalystRecs(recs.filter(r => r.recommendation !== null));
      
      // Collect all upgrades/downgrades
      const allUpgrades = recs.flatMap(r => 
        r.upgrades.map(u => ({ ...u, symbol: r.symbol }))
      );
      setUpgradesDowngrades(allUpgrades);
    } catch (error) {
      console.error('Error fetching analyst recs:', error);
    }
  };

  const generateRiskMetrics = async () => {
    try {
      console.log('🔄 Fetching real risk metrics...');
      const metrics = await marketDataAPI.getRiskMetrics();
      setRiskMetrics(metrics);
    } catch (error) {
      console.error('Error in generateRiskMetrics:', error);
      // Fallback to mock data
      const metrics: RiskMetrics = {
        vix: 20,
        marketStress: 50,
        correlations: 0.5,
        liquidityRisk: 50,
        geopoliticalRisk: 50
      };
      setRiskMetrics(metrics);
    }
  };

  const generateAIInsights = async () => {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      
      // Prepare context from current market data
      const marketContext = `
        Current Market Data:
        - Market Sentiment: ${marketSentiment?.overall || 'N/A'} (Score: ${marketSentiment?.score || 0})
        - Market Regime: ${marketRegime?.regime || 'N/A'} (Confidence: ${marketRegime?.confidence || 0}%)
        - VIX Level: ${riskMetrics?.vix || 0}
        - Market Stress: ${riskMetrics?.marketStress || 0}
        - Top Sectors: ${sectorAnalysis.slice(0, 3).map(s => `${s.sector} (${s.performance.toFixed(1)}%)`).join(', ')}
        - Indian Indices Count: ${indianIndices.length}
        - Trending Stocks Count: ${trendingStocks.length}
      `;

      const prompt = `
        As an advanced AI market analyst, analyze the current market data and provide 6 specific, actionable insights in JSON format.
        
        ${marketContext}
        
        Return ONLY a JSON array with 6 objects, each containing:
        {
          "title": "Brief title (e.g., 'Market Momentum', 'Risk Level')",
          "value": "Key metric or status",
          "change": "Change indicator (e.g., '+2.5%', 'Elevated')",
          "trend": "up" or "down" or "neutral",
          "description": "One sentence actionable insight (max 100 chars)",
          "icon": "emoji representing the insight"
        }
        
        Focus on: Market Direction, Risk Assessment, Sector Opportunities, Volatility Outlook, Trading Strategy, and Key Levels.
        Make insights specific, data-driven, and immediately actionable.
      `;

      const result = await model.generateContent(prompt);
      const responseText = result.response?.text() || '';
      
      // Extract JSON from response
      const jsonMatch = responseText.match(/\[\s*{[\s\S]*}\s*\]/);
      if (jsonMatch) {
        const insights = JSON.parse(jsonMatch[0]);
        setAiInsightBoxes(insights);
      } else {
        // Fallback insights
        setAiInsightBoxes([
          {
            title: 'Market Sentiment',
            value: marketSentiment?.overall || 'Neutral',
            change: `${marketSentiment?.score || 50}% confidence`,
            trend: marketSentiment?.overall === 'bullish' ? 'up' : marketSentiment?.overall === 'bearish' ? 'down' : 'neutral',
            description: 'Overall market sentiment based on technical and fundamental factors',
            icon: '📊'
          },
          {
            title: 'Volatility Index',
            value: `${riskMetrics?.vix?.toFixed(1) || 'N/A'}`,
            change: (riskMetrics?.vix || 0) > 20 ? 'Elevated' : 'Normal',
            trend: (riskMetrics?.vix || 0) > 20 ? 'up' : 'neutral',
            description: 'Current market volatility and fear gauge indicator',
            icon: '⚡'
          },
          {
            title: 'Market Regime',
            value: marketRegime?.regime?.replace('_', ' ') || 'Sideways',
            change: `${marketRegime?.duration || 0} days`,
            trend: 'neutral',
            description: 'Current market phase and expected continuation',
            icon: '🎯'
          },
          {
            title: 'Top Sector',
            value: sectorAnalysis[0]?.sector || 'Technology',
            change: `${sectorAnalysis[0]?.performance?.toFixed(1) || 0}%`,
            trend: sectorAnalysis[0]?.performance > 0 ? 'up' : 'down',
            description: 'Best performing sector with momentum analysis',
            icon: '🚀'
          },
          {
            title: 'Risk Level',
            value: (riskMetrics?.marketStress || 0) > 70 ? 'High' : (riskMetrics?.marketStress || 0) > 40 ? 'Moderate' : 'Low',
            change: `${riskMetrics?.marketStress?.toFixed(0) || 0}/100`,
            trend: (riskMetrics?.marketStress || 0) > 50 ? 'up' : 'down',
            description: 'Overall market stress and systemic risk assessment',
            icon: '🛡️'
          },
          {
            title: 'Trading Activity',
            value: screenerStocks.length > 0 ? 'Active' : 'Moderate',
            change: `${screenerStocks.length} stocks`,
            trend: 'up',
            description: 'Market liquidity and trading volume analysis',
            icon: '💹'
          }
        ]);
      }
    } catch (error) {
      console.error('Error generating AI insights:', error);
      // Set fallback insights on error
      setAiInsightBoxes([
        {
          title: 'Market Sentiment',
          value: marketSentiment?.overall || 'Neutral',
          change: `${marketSentiment?.score || 50}%`,
          trend: 'neutral',
          description: 'Overall market sentiment analysis',
          icon: '📊'
        },
        {
          title: 'Volatility',
          value: `${riskMetrics?.vix?.toFixed(1) || 'N/A'}`,
          change: 'VIX Level',
          trend: 'neutral',
          description: 'Market volatility indicator',
          icon: '⚡'
        }
      ]);
    }
  };

  const createSentimentChart = () => {
    if (!marketSentiment) return null;

    return {
      labels: ['Technical', 'Fundamental', 'News', 'Social'],
      datasets: [
        {
          label: 'Sentiment Factors',
          data: [
            marketSentiment.factors.technical,
            marketSentiment.factors.fundamental,
            marketSentiment.factors.news,
            marketSentiment.factors.social
          ],
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(139, 92, 246, 0.8)'
          ],
          borderColor: [
            '#3B82F6',
            '#10B981',
            '#F59E0B',
            '#8B5CF6'
          ],
          borderWidth: 2
        }
      ]
    };
  };

  const createSectorPerformanceChart = () => {
    return {
      labels: sectorAnalysis.map(s => s.sector),
      datasets: [
        {
          label: 'Performance (%)',
          data: sectorAnalysis.map(s => s.performance),
          backgroundColor: sectorAnalysis.map(s => 
            s.performance > 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
          ),
          borderColor: sectorAnalysis.map(s => 
            s.performance > 0 ? '#10B981' : '#EF4444'
          ),
          borderWidth: 1
        }
      ]
    };
  };

  const createRiskRadarChart = () => {
    if (!riskMetrics) return null;

    return {
      labels: ['VIX', 'Market Stress', 'Correlations', 'Liquidity Risk', 'Geopolitical Risk'],
      datasets: [
        {
          label: 'Risk Metrics',
          data: [
            riskMetrics.vix,
            riskMetrics.marketStress,
            riskMetrics.correlations * 100,
            riskMetrics.liquidityRisk,
            riskMetrics.geopoliticalRisk
          ],
          backgroundColor: 'rgba(239, 68, 68, 0.2)',
          borderColor: '#EF4444',
          borderWidth: 2,
          pointBackgroundColor: '#EF4444',
          pointBorderColor: '#FFFFFF',
          pointHoverBackgroundColor: '#FFFFFF',
          pointHoverBorderColor: '#EF4444'
        }
      ]
    };
  };

  const createSparkLineChart = (sparkData: any) => {
    if (!sparkData || !sparkData.close || sparkData.close.length === 0) return null;

    const labels = sparkData.timestamp.map((ts: number) => 
      new Date(ts * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    );

    const isPositive = sparkData.close[sparkData.close.length - 1] >= sparkData.previousClose;

    return {
      labels,
      datasets: [
        {
          label: sparkData.symbol,
          data: sparkData.close,
          borderColor: isPositive ? '#10B981' : '#EF4444',
          backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 4
        }
      ]
    };
  };

  const createMarketCapDistribution = () => {
    if (screenerStocks.length === 0) return null;

    const sectors: { [key: string]: number } = {};
    screenerStocks.forEach((stock: any) => {
      const sector = stock.sector || 'Other';
      sectors[sector] = (sectors[sector] || 0) + 1;
    });

    return {
      labels: Object.keys(sectors),
      datasets: [
        {
          label: 'Sector Distribution',
          data: Object.values(sectors),
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(139, 92, 246, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(20, 184, 166, 0.8)'
          ],
          borderColor: '#FFFFFF',
          borderWidth: 2
        }
      ]
    };
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-green-600';
      case 'bearish': return 'text-red-600';
      default: return 'text-yellow-600';
    }
  };

  const getRegimeColor = (regime: string) => {
    switch (regime) {
      case 'bull_market': return 'text-green-600 bg-green-100 dark:bg-green-900/20';
      case 'bear_market': return 'text-red-600 bg-red-100 dark:bg-red-900/20';
      case 'volatile': return 'text-orange-600 bg-orange-100 dark:bg-orange-900/20';
      default: return 'text-blue-600 bg-blue-100 dark:bg-blue-900/20';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-4xl font-bold bg-gradient-to-r ${darkMode ? 'from-blue-400 to-purple-400' : 'from-blue-600 to-purple-600'} bg-clip-text text-transparent`}>
            Advanced Market Intelligence
          </h1>
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'} mt-2`}>
            AI-Powered Multi-Dimensional Market Analysis
          </p>
          <div className="flex items-center mt-3 space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Live Analysis</span>
            </div>
            <div className="flex items-center space-x-2">
              <Brain className="w-4 h-4 text-purple-500" />
              <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>AI Enhanced</span>
            </div>
          </div>
        </div>
        <div className="flex space-x-3">
          <select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className={`px-4 py-2 border rounded-lg ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            {timeframes.map(tf => (
              <option key={tf} value={tf}>{tf}</option>
            ))}
          </select>
          <button
            onClick={fetchAdvancedAnalysis}
            disabled={loading}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2 rounded-lg transition-all duration-200 disabled:opacity-50 transform hover:scale-105"
          >
            <RefreshCw className={`${loading ? 'animate-spin' : ''}`} size={16} />
            <span>Refresh Analysis</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <RefreshCw className="animate-spin mx-auto mb-4 text-blue-500" size={48} />
            <p className={`text-xl font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Loading Market Data...
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-2`}>
              Fetching real-time market analysis
            </p>
          </div>
        </div>
      )}

      {/* Market Overview Cards */}
      {!loading && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Market Sentiment */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transform hover:scale-105 transition-all duration-300`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Market Sentiment</h3>
            <Activity className="text-blue-500" size={20} />
          </div>
          {marketSentiment && (
            <>
              <p className={`text-3xl font-bold ${getSentimentColor(marketSentiment.overall)} mb-2`}>
                {marketSentiment.overall.toUpperCase()}
              </p>
              <div className="flex items-center space-x-2">
                <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2`}>
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${marketSentiment.score}%` }}
                  ></div>
                </div>
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  {marketSentiment.score.toFixed(0)}
                </span>
              </div>
              <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'} mt-2`}>
                Confidence: {marketSentiment.confidence.toFixed(0)}%
              </p>
            </>
          )}
        </div>

        {/* Market Regime */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transform hover:scale-105 transition-all duration-300`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Market Regime</h3>
            <Target className="text-green-500" size={20} />
          </div>
          {marketRegime && (
            <>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getRegimeColor(marketRegime.regime)} mb-2`}>
                {marketRegime.regime.replace('_', ' ').toUpperCase()}
              </span>
              <p className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {marketRegime.duration} days
              </p>
              <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'} mt-2`}>
                Confidence: {marketRegime.confidence.toFixed(0)}%
              </p>
            </>
          )}
        </div>

        {/* VIX Level */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transform hover:scale-105 transition-all duration-300`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Fear & Greed</h3>
            <AlertTriangle className="text-orange-500" size={20} />
          </div>
          {riskMetrics && (
            <>
              <p className={`text-3xl font-bold ${
                riskMetrics.vix > 30 ? 'text-red-600' : 
                riskMetrics.vix > 20 ? 'text-yellow-600' : 'text-green-600'
              }`}>
                {riskMetrics.vix.toFixed(1)}
              </p>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>VIX Level</p>
              <div className="mt-2">
                <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2`}>
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      riskMetrics.vix > 30 ? 'bg-red-500' : 
                      riskMetrics.vix > 20 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(riskMetrics.vix * 2, 100)}%` }}
                  ></div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Market Stress */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 transform hover:scale-105 transition-all duration-300`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Market Stress</h3>
            <Zap className="text-purple-500" size={20} />
          </div>
          {riskMetrics && (
            <>
              <p className={`text-3xl font-bold ${
                riskMetrics.marketStress > 70 ? 'text-red-600' : 
                riskMetrics.marketStress > 40 ? 'text-yellow-600' : 'text-green-600'
              }`}>
                {riskMetrics.marketStress.toFixed(0)}
              </p>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Stress Index</p>
              <div className="mt-2">
                <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2`}>
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      riskMetrics.marketStress > 70 ? 'bg-red-500' : 
                      riskMetrics.marketStress > 40 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${riskMetrics.marketStress}%` }}
                  ></div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Market Indices from Yahoo Finance */}
      {!loading && marketIndices && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* S&P 500 */}
          <div className={`${darkMode ? 'bg-gradient-to-br from-blue-900 to-blue-800 border-blue-700' : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-blue-300' : 'text-blue-700'}`}>S&P 500</h3>
              <Globe className={`${darkMode ? 'text-blue-400' : 'text-blue-600'}`} size={20} />
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {marketIndices.sp500.price.toFixed(2)}
            </p>
            <div className="flex items-center space-x-2 mt-2">
              <span className={`text-sm font-semibold ${marketIndices.sp500.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {marketIndices.sp500.change >= 0 ? '+' : ''}{marketIndices.sp500.change.toFixed(2)}
              </span>
              <span className={`text-sm font-semibold ${marketIndices.sp500.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                ({marketIndices.sp500.changePercent >= 0 ? '+' : ''}{marketIndices.sp500.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* DOW */}
          <div className={`${darkMode ? 'bg-gradient-to-br from-purple-900 to-purple-800 border-purple-700' : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-purple-300' : 'text-purple-700'}`}>Dow Jones</h3>
              <TrendingUp className={`${darkMode ? 'text-purple-400' : 'text-purple-600'}`} size={20} />
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {marketIndices.dow.price.toFixed(2)}
            </p>
            <div className="flex items-center space-x-2 mt-2">
              <span className={`text-sm font-semibold ${marketIndices.dow.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {marketIndices.dow.change >= 0 ? '+' : ''}{marketIndices.dow.change.toFixed(2)}
              </span>
              <span className={`text-sm font-semibold ${marketIndices.dow.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                ({marketIndices.dow.changePercent >= 0 ? '+' : ''}{marketIndices.dow.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* NASDAQ */}
          <div className={`${darkMode ? 'bg-gradient-to-br from-green-900 to-green-800 border-green-700' : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-green-300' : 'text-green-700'}`}>NASDAQ</h3>
              <Activity className={`${darkMode ? 'text-green-400' : 'text-green-600'}`} size={20} />
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {marketIndices.nasdaq.price.toFixed(2)}
            </p>
            <div className="flex items-center space-x-2 mt-2">
              <span className={`text-sm font-semibold ${marketIndices.nasdaq.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {marketIndices.nasdaq.change >= 0 ? '+' : ''}{marketIndices.nasdaq.change.toFixed(2)}
              </span>
              <span className={`text-sm font-semibold ${marketIndices.nasdaq.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                ({marketIndices.nasdaq.changePercent >= 0 ? '+' : ''}{marketIndices.nasdaq.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* VIX */}
          <div className={`${darkMode ? 'bg-gradient-to-br from-orange-900 to-orange-800 border-orange-700' : 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-orange-300' : 'text-orange-700'}`}>VIX (Fear Index)</h3>
              <AlertTriangle className={`${darkMode ? 'text-orange-400' : 'text-orange-600'}`} size={20} />
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {marketIndices.vix.price.toFixed(2)}
            </p>
            <div className="flex items-center space-x-2 mt-2">
              <span className={`text-sm font-semibold ${marketIndices.vix.change >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                {marketIndices.vix.change >= 0 ? '+' : ''}{marketIndices.vix.change.toFixed(2)}
              </span>
              <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {marketIndices.vix.price < 15 ? 'Low Fear' : marketIndices.vix.price < 25 ? 'Moderate' : 'High Fear'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Trending Stocks - Full Width */}
      {!loading && trendingStocks.length > 0 && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              🔥 Trending Stocks (Yahoo Finance)
            </h3>
            <Activity className="text-orange-500" size={20} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {trendingStocks.slice(0, 10).map((stock, index) => (
              <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} hover:scale-105 transition-transform`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {stock.symbol}
                  </span>
                  <span className={`text-sm font-semibold ${stock.changePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate max-w-[100px]`}>
                    {stock.name}
                  </span>
                  <span className={`text-xs font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    ${stock.price.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Grid */}
      {!loading && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sentiment Analysis Chart */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Sentiment Factor Analysis
          </h3>
          {marketSentiment && (
            <div style={{ height: '300px' }}>
              <Radar
                data={createSentimentChart() || { labels: [], datasets: [] }}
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
                        color: darkMode ? '#9CA3AF' : '#6B7280'
                      },
                      ticks: {
                        color: darkMode ? '#9CA3AF' : '#6B7280'
                      }
                    }
                  }
                }}
              />
            </div>
          )}
        </div>

        {/* Sector Performance */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Sector Performance ({selectedTimeframe})
          </h3>
          <div style={{ height: '300px' }}>
            <Bar
              data={createSectorPerformanceChart()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                  legend: { display: false }
                },
                scales: {
                  x: {
                    ticks: { 
                      color: darkMode ? '#9CA3AF' : '#6B7280',
                      callback: (value: any) => `${value}%`
                    },
                    grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                  },
                  y: {
                    ticks: { 
                      color: darkMode ? '#9CA3AF' : '#6B7280',
                      font: { size: 10 }
                    },
                    grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                  }
                }
              }}
            />
          </div>
        </div>
      </div>

      )}

      {/* Risk Analysis */}
      {!loading && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Risk Radar */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Risk Assessment Radar
          </h3>
          {riskMetrics && (
            <div style={{ height: '250px' }}>
              <Radar
                data={createRiskRadarChart() || { labels: [], datasets: [] }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false }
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
          )}
        </div>

        {/* Market Regime Details */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Market Regime Analysis
          </h3>
          {marketRegime && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Current Regime:</span>
                <span className={`px-2 py-1 rounded text-sm font-medium ${getRegimeColor(marketRegime.regime)}`}>
                  {marketRegime.regime.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Duration:</span>
                <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {marketRegime.duration} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Confidence:</span>
                <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {marketRegime.confidence.toFixed(0)}%
                </span>
              </div>
              <div>
                <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} block mb-2`}>Key Characteristics:</span>
                <div className="space-y-1">
                  {marketRegime.characteristics.map((char, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className={`text-xs ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{char}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top Sector Movers */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Sector Momentum
          </h3>
          <div className="space-y-3">
            {sectorAnalysis.slice(0, 6).map((sector, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    sector.performance > 0 ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {sector.sector}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-semibold ${
                    sector.performance > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {sector.performance > 0 ? '+' : ''}{sector.performance.toFixed(1)}%
                  </span>
                  <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Momentum: {sector.momentum.toFixed(0)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      )}

      {/* Market Movers Section */}
      {!loading && marketMovers && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Top Gainers */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                📈 Top Gainers
              </h3>
              <TrendingUp className="text-green-500" size={20} />
            </div>
            <div className="space-y-3">
              {marketMovers.gainers.slice(0, 5).map((stock, index) => (
                <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} hover:scale-105 transition-transform`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {stock.symbol}
                    </span>
                    <span className="text-sm font-semibold text-green-600">
                      +{stock.changesPercentage.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate max-w-[140px]`}>
                      {stock.name}
                    </span>
                    <span className={`text-xs font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      ${stock.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Losers */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                📉 Top Losers
              </h3>
              <TrendingDown className="text-red-500" size={20} />
            </div>
            <div className="space-y-3">
              {marketMovers.losers.slice(0, 5).map((stock, index) => (
                <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} hover:scale-105 transition-transform`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {stock.symbol}
                    </span>
                    <span className="text-sm font-semibold text-red-600">
                      {stock.changesPercentage.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate max-w-[140px]`}>
                      {stock.name}
                    </span>
                    <span className={`text-xs font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      ${stock.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Most Active */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                🔥 Most Active
              </h3>
              <Activity className="text-blue-500" size={20} />
            </div>
            <div className="space-y-3">
              {marketMovers.mostActive.slice(0, 5).map((stock, index) => (
                <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} hover:scale-105 transition-transform`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {stock.symbol}
                    </span>
                    <span className={`text-sm font-semibold ${
                      stock.changesPercentage >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {stock.changesPercentage >= 0 ? '+' : ''}{stock.changesPercentage.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate max-w-[140px]`}>
                      {stock.name}
                    </span>
                    <span className={`text-xs font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      ${stock.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Indian Market Indices */}
      {!loading && indianIndices.length > 0 && (
        <div className={`${darkMode ? 'bg-gradient-to-br from-orange-900/20 to-green-900/20 border-orange-700/30' : 'bg-gradient-to-br from-orange-50 to-green-50 border-orange-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-orange-500 to-green-600 rounded-lg">
                <Globe className="text-white" size={20} />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  🇮🇳 Indian Market Indices
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Live NSE & BSE indices
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {indianIndices.map((index, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} border rounded-lg p-4 hover:shadow-lg transition-all`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {index.name}
                  </span>
                  {index.changePercent >= 0 ? (
                    <ArrowUpRight className="text-green-500" size={16} />
                  ) : (
                    <ArrowDownRight className="text-red-500" size={16} />
                  )}
                </div>
                <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                  {index.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </div>
                <div className={`text-sm font-semibold ${index.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {index.changePercent >= 0 ? '+' : ''}{index.changePercent.toFixed(2)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Yahoo Trending Tickers */}
      {!loading && yahooTrending.length > 0 && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <Star className="text-yellow-500" size={24} />
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  🔥 Trending Stocks
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Most searched stocks right now
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {yahooTrending.map((stock, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4 hover:scale-105 transition-transform`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {stock.symbol}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${darkMode ? 'bg-yellow-900/30 text-yellow-400' : 'bg-yellow-100 text-yellow-700'}`}>
                    #{idx + 1}
                  </span>
                </div>
                <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-2 truncate`}>
                  {stock.shortName}
                </div>
                <div className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                  ${stock.regularMarketPrice.toFixed(2)}
                </div>
                <div className={`text-sm font-semibold ${stock.regularMarketChangePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {stock.regularMarketChangePercent >= 0 ? '+' : ''}{stock.regularMarketChangePercent.toFixed(2)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Analyst Recommendations */}
      {!loading && analystRecs.length > 0 && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <Award className="text-blue-500" size={24} />
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  👔 Analyst Recommendations
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Wall Street consensus ratings
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {analystRecs.map((rec, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {rec.symbol}
                  </span>
                  <span className={`text-sm px-3 py-1 rounded-full ${
                    rec.recommendation.averageRating.includes('Buy') ? 'bg-green-500/20 text-green-500' :
                    rec.recommendation.averageRating.includes('Hold') ? 'bg-yellow-500/20 text-yellow-500' :
                    'bg-red-500/20 text-red-500'
                  }`}>
                    {rec.recommendation.averageRating}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Strong Buy</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 h-2 bg-gray-300 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500" style={{ width: `${(rec.recommendation.strongBuy / (rec.recommendation.strongBuy + rec.recommendation.buy + rec.recommendation.hold + rec.recommendation.sell + rec.recommendation.strongSell)) * 100}%` }}></div>
                      </div>
                      <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {rec.recommendation.strongBuy}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Buy</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 h-2 bg-gray-300 rounded-full overflow-hidden">
                        <div className="h-full bg-green-400" style={{ width: `${(rec.recommendation.buy / (rec.recommendation.strongBuy + rec.recommendation.buy + rec.recommendation.hold + rec.recommendation.sell + rec.recommendation.strongSell)) * 100}%` }}></div>
                      </div>
                      <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {rec.recommendation.buy}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Hold</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 h-2 bg-gray-300 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-500" style={{ width: `${(rec.recommendation.hold / (rec.recommendation.strongBuy + rec.recommendation.buy + rec.recommendation.hold + rec.recommendation.sell + rec.recommendation.strongSell)) * 100}%` }}></div>
                      </div>
                      <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {rec.recommendation.hold}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upgrades/Downgrades Feed */}
      {!loading && upgradesDowngrades.length > 0 && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <LineChart className="text-purple-500" size={24} />
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  📊 Recent Analyst Actions
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Latest upgrades & downgrades
                </p>
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
            {upgradesDowngrades.slice(0, 6).map((action, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4 hover:shadow-md transition-shadow`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {action.symbol}
                    </span>
                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {action.firm}
                    </span>
                  </div>
                  <span className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                    {new Date(action.epochGradeDate * 1000).toLocaleDateString()}
                  </span>
                </div>
                
                <div className="flex items-center space-x-3">
                  {action.fromGrade && (
                    <>
                      <span className={`text-sm px-2 py-1 rounded ${darkMode ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'}`}>
                        {action.fromGrade}
                      </span>
                      <span className={darkMode ? 'text-gray-500' : 'text-gray-400'}>→</span>
                    </>
                  )}
                  <span className={`text-sm px-2 py-1 rounded font-semibold ${
                    action.action === 'upgrade' || action.toGrade.toLowerCase().includes('buy') ? 'bg-green-500/20 text-green-500' :
                    action.action === 'downgrade' || action.toGrade.toLowerCase().includes('sell') ? 'bg-red-500/20 text-red-500' :
                    'bg-yellow-500/20 text-yellow-500'
                  }`}>
                    {action.toGrade}
                  </span>
                  
                  {action.currentPriceTarget && (
                    <span className={`text-xs ml-auto ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                      Target: ${action.currentPriceTarget}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Market Summary with Spark Charts */}
      {!loading && marketSummaryWithSpark.length > 0 && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <BarChart3 className="text-blue-500" size={24} />
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  📊 Global Market Summary with Live Charts
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Real-time indices with intraday performance
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {marketSummaryWithSpark.slice(0, 6).map((item, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4 hover:shadow-lg transition-all`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className={`text-xs font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {item.name}
                    </span>
                    <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mt-1`}>
                      {item.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </div>
                    <div className={`text-sm font-semibold ${item.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {item.changePercent >= 0 ? '+' : ''}{item.changePercent.toFixed(2)}%
                    </div>
                  </div>
                  {item.changePercent >= 0 ? (
                    <ArrowUpRight className="text-green-500" size={24} />
                  ) : (
                    <ArrowDownRight className="text-red-500" size={24} />
                  )}
                </div>
                
                {item.spark && item.spark.close && item.spark.close.length > 0 && (
                  <div style={{ height: '80px' }}>
                    <Line
                      data={createSparkLineChart(item.spark) || { labels: [], datasets: [] }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          tooltip: { enabled: false }
                        },
                        scales: {
                          x: { display: false },
                          y: { display: false }
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Indian Trending Stocks */}
      {!loading && indianTrending.length > 0 && (
        <div className={`${darkMode ? 'bg-gradient-to-br from-orange-900/20 to-green-900/20 border-orange-700/30' : 'bg-gradient-to-br from-orange-50 to-green-50 border-orange-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-orange-500 to-green-600 rounded-lg">
                <TrendingUp className="text-white" size={20} />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  🇮🇳 Trending Indian Stocks
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Most searched stocks in India right now
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {indianTrending.map((stock, idx) => (
              <div key={idx} className={`${darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} border rounded-lg p-4 hover:scale-105 transition-transform`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {stock.symbol}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${darkMode ? 'bg-orange-900/30 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                    #{idx + 1}
                  </span>
                </div>
                <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-2 truncate`}>
                  {stock.shortName}
                </div>
                <div className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                  ₹{stock.regularMarketPrice.toFixed(2)}
                </div>
                <div className={`text-sm font-semibold ${stock.regularMarketChangePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {stock.regularMarketChangePercent >= 0 ? '+' : ''}{stock.regularMarketChangePercent.toFixed(2)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Screener Stocks with Sector Distribution */}
      {!loading && screenerStocks.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Most Active Stocks List */}
          <div className={`lg:col-span-2 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <Volume2 className="text-purple-500" size={24} />
                <div>
                  <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    🔥 Most Active Stocks by Volume
                  </h3>
                  <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    Highest trading volume today
                  </p>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              {screenerStocks.slice(0, 8).map((stock, idx) => (
                <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4 hover:shadow-md transition-shadow`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${darkMode ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-700'} font-bold text-sm`}>
                        {idx + 1}
                      </div>
                      <div>
                        <div className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                          {stock.symbol}
                        </div>
                        <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate max-w-[200px]`}>
                          {stock.shortName}
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        ${stock.regularMarketPrice.toFixed(2)}
                      </div>
                      <div className={`text-sm font-semibold ${stock.regularMarketChangePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {stock.regularMarketChangePercent >= 0 ? '+' : ''}{stock.regularMarketChangePercent.toFixed(2)}%
                      </div>
                      <div className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                        Vol: {(stock.regularMarketVolume / 1000000).toFixed(1)}M
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sector Distribution Chart */}
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Sector Distribution
            </h3>
            {createMarketCapDistribution() && (
              <div style={{ height: '300px' }}>
                <Doughnut
                  data={createMarketCapDistribution() || { labels: [], datasets: [] }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: {
                          color: darkMode ? '#FFFFFF' : '#000000',
                          font: { size: 10 },
                          padding: 10
                        }
                      }
                    }
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Intraday Spark Charts for Major Indices */}
      {!loading && (
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <LineChart className="text-green-500" size={24} />
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  📈 Intraday Performance Charts
                </h3>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Live 5-minute interval charts for major indices
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sparkChartData.length > 0 ? sparkChartData.map((spark, idx) => {
              const currentPrice = spark.close[spark.close.length - 1];
              const priceChange = currentPrice - spark.previousClose;
              const priceChangePercent = (priceChange / spark.previousClose) * 100;
              
              return (
                <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
                  <div className="mb-3">
                    <div className={`text-sm font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {spark.symbol}
                    </div>
                    <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {currentPrice.toFixed(2)}
                    </div>
                    <div className={`text-sm font-semibold ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)} ({priceChangePercent >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%)
                    </div>
                  </div>
                  
                  <div style={{ height: '120px' }}>
                    <Line
                      data={createSparkLineChart(spark) || { labels: [], datasets: [] }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          tooltip: {
                            mode: 'index',
                            intersect: false,
                            backgroundColor: darkMode ? '#1F2937' : '#FFFFFF',
                            titleColor: darkMode ? '#FFFFFF' : '#000000',
                            bodyColor: darkMode ? '#9CA3AF' : '#6B7280',
                            borderColor: darkMode ? '#374151' : '#E5E7EB',
                            borderWidth: 1
                          }
                        },
                        scales: {
                          x: {
                            display: false
                          },
                          y: {
                            display: true,
                            grid: {
                              color: darkMode ? '#374151' : '#E5E7EB'
                            },
                            ticks: {
                              color: darkMode ? '#9CA3AF' : '#6B7280',
                              font: { size: 10 }
                            }
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              );
            }) : (
              // Mock data when API data isn't available
              <>
                {['S&P 500', 'NASDAQ', 'Dow Jones', 'NIFTY 50', 'SENSEX'].map((name, idx) => {
                  const mockData = Array.from({ length: 78 }, (_, i) => 
                    4500 + Math.sin(i / 10) * 50 + Math.random() * 20
                  );
                  const currentPrice = mockData[mockData.length - 1];
                  const previousPrice = mockData[0];
                  const priceChange = currentPrice - previousPrice;
                  const priceChangePercent = (priceChange / previousPrice) * 100;
                  
                  return (
                    <div key={idx} className={`${darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
                      <div className="mb-3">
                        <div className={`text-sm font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          {name}
                        </div>
                        <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                          {currentPrice.toFixed(2)}
                        </div>
                        <div className={`text-sm font-semibold ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)} ({priceChangePercent >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%)
                        </div>
                      </div>
                      
                      <div style={{ height: '120px' }}>
                        <Line
                          data={{
                            labels: mockData.map((_, i) => i),
                            datasets: [{
                              data: mockData,
                              borderColor: priceChange >= 0 ? '#10B981' : '#EF4444',
                              backgroundColor: priceChange >= 0 
                                ? 'rgba(16, 185, 129, 0.1)' 
                                : 'rgba(239, 68, 68, 0.1)',
                              fill: true,
                              tension: 0.4,
                              borderWidth: 2,
                              pointRadius: 0,
                              pointHoverRadius: 4
                            }]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: { display: false },
                              tooltip: {
                                mode: 'index',
                                intersect: false,
                                backgroundColor: darkMode ? '#1F2937' : '#FFFFFF',
                                titleColor: darkMode ? '#FFFFFF' : '#000000',
                                bodyColor: darkMode ? '#9CA3AF' : '#6B7280',
                                borderColor: darkMode ? '#374151' : '#E5E7EB',
                                borderWidth: 1
                              }
                            },
                            scales: {
                              x: { display: false },
                              y: {
                                display: true,
                                grid: { color: darkMode ? '#374151' : '#E5E7EB' },
                                ticks: {
                                  color: darkMode ? '#9CA3AF' : '#6B7280',
                                  font: { size: 10 }
                                }
                              }
                            }
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {/* AI Market Intelligence - Box Layout */}
      {!loading && (
      <div className={`${darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700' : 'bg-gradient-to-br from-blue-50 to-purple-50 border-gray-200'} border rounded-xl p-8`}>
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full">
            <Brain className="text-white" size={24} />
          </div>
          <div>
            <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              🤖 AI Market Intelligence
            </h3>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Real-time insights powered by Gemini AI analyzing current market data
            </p>
          </div>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Brain className="animate-pulse mx-auto mb-4 text-purple-500" size={48} />
              <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Analyzing market data with AI...
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {aiInsightBoxes.map((insight, index) => (
              <div key={index} className={`${darkMode ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6 hover:shadow-xl transition-all duration-300 transform hover:scale-105`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="text-3xl">{insight.icon}</div>
                    <div>
                      <h4 className={`text-sm font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-600'} uppercase tracking-wide`}>
                        {insight.title}
                      </h4>
                    </div>
                  </div>
                  {insight.trend === 'up' && <ArrowUpRight className="text-green-500" size={20} />}
                  {insight.trend === 'down' && <ArrowDownRight className="text-red-500" size={20} />}
                  {insight.trend === 'neutral' && <Activity className="text-yellow-500" size={20} />}
                </div>
                
                <div className="mb-3">
                  <div className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                    {insight.value}
                  </div>
                  <div className={`text-sm font-semibold ${
                    insight.trend === 'up' ? 'text-green-500' : 
                    insight.trend === 'down' ? 'text-red-500' : 
                    'text-yellow-500'
                  }`}>
                    {insight.change}
                  </div>
                </div>
                
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} leading-relaxed`}>
                  {insight.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
};

export default AdvancedMarketAnalysis;