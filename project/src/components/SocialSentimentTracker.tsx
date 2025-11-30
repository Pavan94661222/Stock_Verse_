import React, { useState, useEffect } from 'react';
import { 
  MessageCircle, TrendingUp, TrendingDown, Hash, Users, 
  Heart, Share, Eye, BarChart3, RefreshCw, Filter,
  Globe, Clock, Zap, Target, AlertTriangle
} from 'lucide-react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface SocialSentimentTrackerProps {
  darkMode: boolean;
}

interface SocialMention {
  id: string;
  platform: 'twitter' | 'reddit' | 'discord' | 'telegram' | 'news';
  content: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  timestamp: Date;
  author: string;
  engagement: {
    likes: number;
    shares: number;
    comments: number;
  };
  influence: number;
  verified: boolean;
}

interface TrendingTopic {
  topic: string;
  mentions: number;
  sentiment: number;
  change24h: number;
  relatedStocks: string[];
}

interface InfluencerInsight {
  name: string;
  platform: string;
  followers: number;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  recentPost: string;
  influence: number;
}

interface SentimentMetrics {
  overall: number;
  bullish: number;
  bearish: number;
  neutral: number;
  volume24h: number;
  trending: string[];
}

const genAI = new GoogleGenerativeAI('AIzaSyAFAeIfHxE7pOwSqezf4XnzY6--JmE2Nj4');

const SocialSentimentTracker: React.FC<SocialSentimentTrackerProps> = ({ darkMode }) => {
  const [socialMentions, setSocialMentions] = useState<SocialMention[]>([]);
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [influencerInsights, setInfluencerInsights] = useState<InfluencerInsight[]>([]);
  const [sentimentMetrics, setSentimentMetrics] = useState<SentimentMetrics | null>(null);
  const [selectedStock, setSelectedStock] = useState('AAPL');
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [timeframe, setTimeframe] = useState('24h');
  const [loading, setLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');

  const platforms = ['all', 'twitter', 'reddit', 'discord', 'telegram', 'news'];
  const timeframes = ['1h', '6h', '24h', '7d', '30d'];
  const stocks = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'GME', 'AMC'];

  useEffect(() => {
    fetchSocialData();
  }, [selectedStock, selectedPlatform, timeframe]);

  const fetchSocialData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        generateSocialMentions(),
        generateTrendingTopics(),
        generateInfluencerInsights(),
        generateSentimentMetrics(),
        generateAIAnalysis()
      ]);
    } catch (error) {
      console.error('Error fetching social data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateSocialMentions = async () => {
    const platforms: ('twitter' | 'reddit' | 'discord' | 'telegram' | 'news')[] = 
      ['twitter', 'reddit', 'discord', 'telegram', 'news'];
    const sentiments: ('positive' | 'negative' | 'neutral')[] = ['positive', 'negative', 'neutral'];
    
    const mentions: SocialMention[] = Array.from({ length: 50 }, (_, i) => ({
      id: `mention-${i}`,
      platform: platforms[Math.floor(Math.random() * platforms.length)],
      content: generateMockContent(selectedStock),
      sentiment: sentiments[Math.floor(Math.random() * sentiments.length)],
      score: Math.random() * 100,
      timestamp: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
      author: `@user${Math.floor(Math.random() * 10000)}`,
      engagement: {
        likes: Math.floor(Math.random() * 1000),
        shares: Math.floor(Math.random() * 100),
        comments: Math.floor(Math.random() * 50)
      },
      influence: Math.random() * 100,
      verified: Math.random() > 0.8
    }));

    setSocialMentions(mentions);
  };

  const generateMockContent = (stock: string): string => {
    const templates = [
      `$${stock} looking strong today! 🚀`,
      `Bullish on $${stock} for the long term`,
      `$${stock} earnings coming up, expecting big moves`,
      `Technical analysis shows $${stock} breaking resistance`,
      `$${stock} to the moon! 🌙`,
      `Bearish on $${stock}, seeing weakness`,
      `$${stock} fundamentals looking solid`,
      `Options flow on $${stock} is interesting today`,
      `$${stock} institutional buying detected`,
      `Market makers manipulating $${stock} again`
    ];
    return templates[Math.floor(Math.random() * templates.length)];
  };

  const generateTrendingTopics = async () => {
    const topics = [
      'Earnings Season', 'Fed Meeting', 'Inflation Data', 'Tech Selloff',
      'Meme Stocks', 'Options Expiry', 'Crypto Correlation', 'ESG Investing',
      'Supply Chain', 'Interest Rates', 'Recession Fears', 'AI Revolution'
    ];

    const trending: TrendingTopic[] = topics.slice(0, 8).map(topic => ({
      topic,
      mentions: Math.floor(Math.random() * 10000) + 1000,
      sentiment: (Math.random() - 0.5) * 100,
      change24h: (Math.random() - 0.5) * 200,
      relatedStocks: stocks.slice(0, 3)
    }));

    setTrendingTopics(trending);
  };

  const generateInfluencerInsights = async () => {
    const influencers = [
      'CathieWood', 'elonmusk', 'chamath', 'DeItaone', 'unusual_whales',
      'zerohedge', 'jimcramer', 'GuyAdami', 'stoolpresidente', 'ryancohen'
    ];

    const insights: InfluencerInsight[] = influencers.slice(0, 6).map(name => ({
      name,
      platform: Math.random() > 0.5 ? 'Twitter' : 'Reddit',
      followers: Math.floor(Math.random() * 5000000) + 100000,
      sentiment: Math.random() > 0.6 ? 'bullish' : Math.random() > 0.3 ? 'bearish' : 'neutral',
      recentPost: `Recent thoughts on ${selectedStock} and market conditions...`,
      influence: Math.random() * 100
    }));

    setInfluencerInsights(insights);
  };

  const generateSentimentMetrics = async () => {
    const bullish = Math.random() * 60 + 20;
    const bearish = Math.random() * 40 + 10;
    const neutral = 100 - bullish - bearish;

    const metrics: SentimentMetrics = {
      overall: (bullish - bearish) / 2 + 50,
      bullish,
      bearish,
      neutral,
      volume24h: Math.floor(Math.random() * 100000) + 10000,
      trending: ['#HODL', '#DiamondHands', '#ToTheMoon', '#BearMarket', '#Bullish']
    };

    setSentimentMetrics(metrics);
  };

  const generateAIAnalysis = async () => {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const prompt = `
        Analyze the social sentiment for ${selectedStock} based on the following data:
        - Platform focus: ${selectedPlatform}
        - Timeframe: ${timeframe}
        - Current market conditions
        
        Provide insights on:
        1. Overall sentiment trend and reliability
        2. Key themes in social discussions
        3. Potential market impact of social sentiment
        4. Risk factors from social media influence
        5. Contrarian indicators to watch
        
        Keep analysis professional and data-driven.
      `;

      const result = await model.generateContent(prompt);
      const analysis = result.response?.text() || 'AI analysis temporarily unavailable.';
      setAiAnalysis(analysis);
    } catch (error) {
      console.error('Error generating AI analysis:', error);
      setAiAnalysis('AI analysis temporarily unavailable. Please try again later.');
    }
  };

  const createSentimentChart = () => {
    if (!sentimentMetrics) return null;

    const last24Hours = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date();
      hour.setHours(hour.getHours() - (23 - i));
      return {
        time: hour.toLocaleTimeString([], { hour: '2-digit' }),
        sentiment: 40 + Math.random() * 20 + Math.sin(i * 0.5) * 10
      };
    });

    return {
      labels: last24Hours.map(d => d.time),
      datasets: [
        {
          label: 'Sentiment Score',
          data: last24Hours.map(d => d.sentiment),
          borderColor: '#3B82F6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    };
  };

  const createPlatformChart = () => {
    const platformData = {
      Twitter: Math.floor(Math.random() * 5000) + 1000,
      Reddit: Math.floor(Math.random() * 3000) + 500,
      Discord: Math.floor(Math.random() * 1000) + 200,
      Telegram: Math.floor(Math.random() * 800) + 100,
      News: Math.floor(Math.random() * 500) + 50
    };

    return {
      labels: Object.keys(platformData),
      datasets: [
        {
          data: Object.values(platformData),
          backgroundColor: [
            '#1DA1F2', '#FF4500', '#5865F2', '#0088CC', '#FF6B35'
          ],
          borderWidth: 2,
          borderColor: darkMode ? '#1F2937' : '#FFFFFF'
        }
      ]
    };
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'twitter': return <MessageCircle className="text-blue-400" size={16} />;
      case 'reddit': return <Users className="text-orange-500" size={16} />;
      case 'discord': return <Hash className="text-indigo-500" size={16} />;
      case 'telegram': return <Share className="text-blue-500" size={16} />;
      case 'news': return <Globe className="text-green-500" size={16} />;
      default: return <MessageCircle size={16} />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
      case 'bullish':
        return 'text-green-600';
      case 'negative':
      case 'bearish':
        return 'text-red-600';
      default:
        return 'text-yellow-600';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-4xl font-bold bg-gradient-to-r ${darkMode ? 'from-purple-400 to-pink-400' : 'from-purple-600 to-pink-600'} bg-clip-text text-transparent`}>
            Social Sentiment Intelligence
          </h1>
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'} mt-2`}>
            Real-time social media sentiment analysis and trend tracking
          </p>
        </div>
        <button
          onClick={fetchSocialData}
          disabled={loading}
          className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-2 rounded-lg transition-all duration-200 disabled:opacity-50"
        >
          <RefreshCw className={`${loading ? 'animate-spin' : ''}`} size={16} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Controls */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              }`}
            >
              {stocks.map(stock => (
                <option key={stock} value={stock}>{stock}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Platform
            </label>
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              {platforms.map(platform => (
                <option key={platform} value={platform}>
                  {platform === 'all' ? 'All Platforms' : platform.charAt(0).toUpperCase() + platform.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Timeframe
            </label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              {timeframes.map(tf => (
                <option key={tf} value={tf}>{tf}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {sentimentMetrics && (
                <div>
                  <div>Volume: {sentimentMetrics.volume24h.toLocaleString()}</div>
                  <div>Mentions in {timeframe}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sentiment Overview */}
      {sentimentMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Overall Sentiment</h3>
              <Target className="text-purple-500" size={20} />
            </div>
            <p className={`text-3xl font-bold ${
              sentimentMetrics.overall > 60 ? 'text-green-600' :
              sentimentMetrics.overall < 40 ? 'text-red-600' : 'text-yellow-600'
            }`}>
              {sentimentMetrics.overall.toFixed(0)}
            </p>
            <div className={`w-full ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2 mt-2`}>
              <div
                className={`h-2 rounded-full ${
                  sentimentMetrics.overall > 60 ? 'bg-green-500' :
                  sentimentMetrics.overall < 40 ? 'bg-red-500' : 'bg-yellow-500'
                }`}
                style={{ width: `${sentimentMetrics.overall}%` }}
              ></div>
            </div>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Bullish</h3>
              <TrendingUp className="text-green-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-green-600">
              {sentimentMetrics.bullish.toFixed(0)}%
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Positive mentions
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Bearish</h3>
              <TrendingDown className="text-red-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-red-600">
              {sentimentMetrics.bearish.toFixed(0)}%
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Negative mentions
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Volume</h3>
              <BarChart3 className="text-blue-500" size={20} />
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {(sentimentMetrics.volume24h / 1000).toFixed(1)}K
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Mentions in {timeframe}
            </p>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sentiment Timeline */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Sentiment Timeline (24h)
          </h3>
          <div style={{ height: '300px' }}>
            <Line
              data={createSentimentChart() || { labels: [], datasets: [] }}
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
                    ticks: { color: darkMode ? '#9CA3AF' : '#6B7280' },
                    grid: { color: darkMode ? '#374151' : '#E5E7EB' }
                  }
                }
              }}
            />
          </div>
        </div>

        {/* Platform Distribution */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Platform Distribution
          </h3>
          <div style={{ height: '300px' }}>
            <Doughnut
              data={createPlatformChart()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'right',
                    labels: {
                      color: darkMode ? '#FFFFFF' : '#000000',
                      usePointStyle: true
                    }
                  }
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Trending Topics & Influencers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Trending Topics */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Trending Topics
          </h3>
          <div className="space-y-4">
            {trendingTopics.map((topic, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {topic.topic}
                  </p>
                  <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {topic.mentions.toLocaleString()} mentions
                  </p>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-semibold ${
                    topic.sentiment > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {topic.sentiment > 0 ? '+' : ''}{topic.sentiment.toFixed(0)}
                  </span>
                  <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    {topic.change24h > 0 ? '+' : ''}{topic.change24h.toFixed(0)}% 24h
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Influencer Insights */}
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
          <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Influencer Insights
          </h3>
          <div className="space-y-4">
            {influencerInsights.map((influencer, index) => (
              <div key={index} className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      @{influencer.name}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${getSentimentColor(influencer.sentiment)} bg-opacity-20`}>
                      {influencer.sentiment}
                    </span>
                  </div>
                  <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {(influencer.followers / 1000000).toFixed(1)}M followers
                  </span>
                </div>
                <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  {influencer.recentPost}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    {influencer.platform}
                  </span>
                  <div className="flex items-center space-x-1">
                    <Zap size={12} className="text-yellow-500" />
                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {influencer.influence.toFixed(0)} influence
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Mentions */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Recent Mentions
        </h3>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {socialMentions.slice(0, 10).map((mention) => (
            <div key={mention.id} className={`p-4 rounded-lg border ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    {getPlatformIcon(mention.platform)}
                    <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {mention.author}
                    </span>
                    {mention.verified && (
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                    <span className={`text-xs px-2 py-1 rounded ${getSentimentColor(mention.sentiment)} bg-opacity-20`}>
                      {mention.sentiment}
                    </span>
                  </div>
                  <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    {mention.content}
                  </p>
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Heart size={12} />
                      <span>{mention.engagement.likes}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Share size={12} />
                      <span>{mention.engagement.shares}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MessageCircle size={12} />
                      <span>{mention.engagement.comments}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock size={12} />
                      <span>{mention.timestamp.toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-semibold ${getSentimentColor(mention.sentiment)}`}>
                    {mention.score.toFixed(0)}
                  </div>
                  <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Score
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Analysis */}
      <div className={`${darkMode ? 'bg-gradient-to-br from-purple-900 to-pink-900 border-purple-700' : 'bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200'} border rounded-xl p-8`}>
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full">
            <MessageCircle className="text-white" size={24} />
          </div>
          <div>
            <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              AI Social Sentiment Analysis
            </h3>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Advanced sentiment analysis powered by Gemini AI
            </p>
          </div>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <MessageCircle className="animate-pulse mx-auto mb-4 text-purple-500" size={48} />
              <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Analyzing social sentiment...
              </p>
            </div>
          </div>
        ) : (
          <div className={`prose max-w-none ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            {aiAnalysis.split('\n').map((paragraph, index) => (
              <p key={index} className="mb-4 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SocialSentimentTracker;