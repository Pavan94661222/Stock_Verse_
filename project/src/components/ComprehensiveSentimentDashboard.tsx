import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Activity, Bell, AlertTriangle,
  Newspaper, Twitter, BarChart3, RefreshCw, Zap, Eye
} from 'lucide-react';
import { realTimeSentimentService, RealTimeSentimentUpdate, SentimentAlert } from '../services/realTimeSentimentService';
import NewsAndSentimentAPI, { SentimentData, NewsArticle, TwitterData } from '../services/newsAndSentimentAPI';

interface DashboardProps {
  darkMode: boolean;
}

const ComprehensiveSentimentDashboard: React.FC<DashboardProps> = ({ darkMode }) => {
  const [selectedStock, setSelectedStock] = useState<string>('AAPL');
  const [sentimentData, setSentimentData] = useState<SentimentData | null>(null);
  const [realtimeUpdates, setRealtimeUpdates] = useState<RealTimeSentimentUpdate[]>([]);
  const [alerts, setAlerts] = useState<SentimentAlert[]>([]);
  const [positiveNews, setPositiveNews] = useState<NewsArticle[]>([]);
  const [negativeNews, setNegativeNews] = useState<NewsArticle[]>([]);
  const [twitterData, setTwitterData] = useState<TwitterData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [isRealTimeActive, setIsRealTimeActive] = useState<boolean>(true);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const newsAPI = new NewsAndSentimentAPI();

  const watchedStocks = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'NFLX'];

  // Handle real-time sentiment updates
  const handleSentimentUpdate = useCallback((updateData: any) => {
    if (updateData.type === 'sentiment_update') {
      const { symbol, update, sentimentData: newSentimentData } = updateData.data;
      
      if (symbol === selectedStock) {
        setSentimentData(newSentimentData);
        setLastUpdate(new Date().toLocaleTimeString());
      }
      
      // Add to real-time updates
      setRealtimeUpdates(prev => [update, ...prev.slice(0, 19)]); // Keep last 20 updates
    }
  }, [selectedStock]);

  // Handle sentiment alerts
  const handleSentimentAlert = useCallback((alert: SentimentAlert) => {
    setAlerts(prev => [alert, ...prev.slice(0, 9)]); // Keep last 10 alerts
    
    // Show browser notification for critical alerts
    if (alert.severity === 'critical' && 'Notification' in window) {
      new Notification(`Critical Alert: ${alert.symbol}`, {
        body: alert.message,
        icon: '/favicon.ico'
      });
    }
  }, []);

  // Initialize real-time services
  useEffect(() => {
    // Subscribe to sentiment updates for selected stock
    realTimeSentimentService.subscribe(selectedStock, handleSentimentUpdate);
    
    // Subscribe to alerts
    realTimeSentimentService.subscribeToAlerts(handleSentimentAlert);
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    return () => {
      realTimeSentimentService.unsubscribe(selectedStock, handleSentimentUpdate);
    };
  }, [selectedStock, handleSentimentUpdate, handleSentimentAlert]);

  // Fetch comprehensive data
  const fetchComprehensiveData = async (ticker: string) => {
    setLoading(true);
    try {
      const data = await newsAPI.getAllSentimentData(ticker);
      setSentimentData(data.comprehensive);
      setPositiveNews(data.positiveNews);
      setNegativeNews(data.negativeNews);
      setTwitterData(data.twitterData);
      setLastUpdate(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Error fetching comprehensive data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchComprehensiveData(selectedStock);
  }, [selectedStock]);

  // Toggle real-time updates
  const toggleRealTime = () => {
    setIsRealTimeActive(!isRealTimeActive);
    if (!isRealTimeActive) {
      realTimeSentimentService.subscribe(selectedStock, handleSentimentUpdate);
    } else {
      realTimeSentimentService.unsubscribe(selectedStock, handleSentimentUpdate);
    }
  };

  // Get sentiment color
  const getSentimentColor = (score: number) => {
    if (score > 0.1) return 'text-green-500';
    if (score < -0.1) return 'text-red-500';
    return 'text-yellow-500';
  };

  // Get alert color
  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} p-6`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className={`text-4xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
              Comprehensive Sentiment Dashboard
            </h1>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Real-time sentiment analysis with multi-source intelligence
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={toggleRealTime}
              className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-all ${
                isRealTimeActive
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-500 text-white'
              }`}
            >
              <Zap className={`w-4 h-4 mr-2 ${isRealTimeActive ? 'animate-pulse' : ''}`} />
              Real-time {isRealTimeActive ? 'ON' : 'OFF'}
            </button>
            
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Last update: {lastUpdate}
            </div>
          </div>
        </div>

        {/* Stock Selection */}
        <div className="mb-8">
          <div className="flex flex-wrap gap-3">
            {watchedStocks.map(stock => (
              <button
                key={stock}
                onClick={() => setSelectedStock(stock)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  selectedStock === stock
                    ? 'bg-blue-500 text-white'
                    : darkMode
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {stock}
              </button>
            ))}
            <button
              onClick={() => fetchComprehensiveData(selectedStock)}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Real-time Alerts */}
        {alerts.length > 0 && (
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 mb-8`}>
            <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
              <Bell className="w-5 h-5 mr-2" />
              Recent Alerts
            </h2>
            
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {alerts.map((alert, index) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border-l-4 ${getAlertColor(alert.severity)}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">{alert.symbol} - {alert.type.replace('_', ' ').toUpperCase()}</p>
                      <p className="text-sm">{alert.message}</p>
                    </div>
                    <span className="text-xs opacity-75">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Sentiment Overview */}
        {sentimentData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Overall Sentiment */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                Overall Sentiment
              </h3>
              
              <div className="text-center">
                <div className={`text-6xl font-bold ${getSentimentColor(sentimentData.overallSentiment.score)} mb-2`}>
                  {sentimentData.overallSentiment.score.toFixed(3)}
                </div>
                <div className="text-lg capitalize mb-4">
                  {sentimentData.overallSentiment.label}
                </div>
                <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Confidence: {(sentimentData.overallSentiment.confidence * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Momentum & Volatility */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                Market Dynamics
              </h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Momentum</span>
                    <span className={`font-bold ${getSentimentColor(sentimentData.momentum)}`}>
                      {sentimentData.momentum.toFixed(3)}
                    </span>
                  </div>
                  <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2`}>
                    <div
                      className={`h-2 rounded-full ${
                        sentimentData.momentum > 0 ? 'bg-green-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.min(Math.abs(sentimentData.momentum) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Volatility</span>
                    <span className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {sentimentData.volatility.toFixed(3)}
                    </span>
                  </div>
                  <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2`}>
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${Math.min(sentimentData.volatility * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Data Sources Summary */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                Data Sources
              </h3>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <Newspaper className="w-4 h-4 mr-2 text-blue-500" />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>News Articles</span>
                  </div>
                  <span className="font-bold">{sentimentData.breakdown.news.totalArticles}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <Twitter className="w-4 h-4 mr-2 text-blue-400" />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Social Posts</span>
                  </div>
                  <span className="font-bold">{sentimentData.breakdown.social.totalPosts}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <TrendingUp className="w-4 h-4 mr-2 text-green-500" />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Positive</span>
                  </div>
                  <span className="font-bold text-green-500">
                    {sentimentData.breakdown.news.positive + sentimentData.breakdown.social.positive}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <TrendingDown className="w-4 h-4 mr-2 text-red-500" />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-700'}>Negative</span>
                  </div>
                  <span className="font-bold text-red-500">
                    {sentimentData.breakdown.news.negative + sentimentData.breakdown.social.negative}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Real-time Updates Stream */}
        {realtimeUpdates.length > 0 && (
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 mb-8`}>
            <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
              <Activity className="w-5 h-5 mr-2" />
              Real-time Updates
            </h2>
            
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {realtimeUpdates.map((update, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} flex justify-between items-center`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="font-semibold">{update.symbol}</span>
                    <span className={`text-sm ${getSentimentColor(update.sentimentChange)}`}>
                      {update.sentimentChange > 0 ? '+' : ''}{update.sentimentChange.toFixed(3)}
                    </span>
                    <div className="flex space-x-2 text-xs">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {update.newsCount} news
                      </span>
                      <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded">
                        {update.socialCount} social
                      </span>
                    </div>
                  </div>
                  <span className="text-xs opacity-75">
                    {new Date(update.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* News Analysis Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Positive News */}
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
            <h3 className="text-xl font-bold text-green-600 mb-4 flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Positive Sentiment News
            </h3>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {positiveNews.map((article, index) => (
                <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                    {article.title}
                  </h4>
                  <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-2`}>
                    {article.summary}
                  </p>
                  <div className="flex justify-between items-center text-xs">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                      {article.source}
                    </span>
                    <span className="text-green-600 font-bold">
                      {article.sentiment.score.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Negative News */}
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
            <h3 className="text-xl font-bold text-red-600 mb-4 flex items-center">
              <TrendingDown className="w-5 h-5 mr-2" />
              Negative Sentiment News
            </h3>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {negativeNews.map((article, index) => (
                <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <h4 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>
                    {article.title}
                  </h4>
                  <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-2`}>
                    {article.summary}
                  </p>
                  <div className="flex justify-between items-center text-xs">
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                      {article.source}
                    </span>
                    <span className="text-red-600 font-bold">
                      {article.sentiment.score.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComprehensiveSentimentDashboard;
