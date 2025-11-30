import React, { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, Activity, MessageCircle, 
  Newspaper, Twitter, BarChart3, AlertCircle, RefreshCw
} from 'lucide-react';
import NewsAndSentimentAPI, { NewsArticle, SentimentData, TwitterData } from '../services/newsAndSentimentAPI';

interface EnhancedSentimentProps {
  darkMode: boolean;
}

const EnhancedSentimentAnalysis: React.FC<EnhancedSentimentProps> = ({ darkMode }) => {
  const [selectedStock, setSelectedStock] = useState<string>('AAPL');
  const [loading, setLoading] = useState<boolean>(false);
  const [sentimentData, setSentimentData] = useState<SentimentData | null>(null);
  const [positiveNews, setPositiveNews] = useState<NewsArticle[]>([]);
  const [negativeNews, setNegativeNews] = useState<NewsArticle[]>([]);
  const [twitterData, setTwitterData] = useState<TwitterData | null>(null);
  const [marketNews, setMarketNews] = useState<NewsArticle[]>([]);
  const [error, setError] = useState<string>('');

  const newsAPI = new NewsAndSentimentAPI();

  const fetchSentimentData = async (ticker: string) => {
    setLoading(true);
    setError('');
    
    try {
      const data = await newsAPI.getAllSentimentData(ticker);
      setSentimentData(data.comprehensive);
      setPositiveNews(data.positiveNews);
      setNegativeNews(data.negativeNews);
      setTwitterData(data.twitterData);
      setMarketNews(data.marketNews);
    } catch (err: any) {
      setError(`Failed to fetch sentiment data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSentimentData(selectedStock);
  }, [selectedStock]);

  const getSentimentColor = (score: number) => {
    if (score > 0.1) return 'text-green-500';
    if (score < -0.1) return 'text-red-500';
    return 'text-yellow-500';
  };

  const getSentimentBg = (score: number) => {
    if (score > 0.1) return 'bg-green-100 border-green-300';
    if (score < -0.1) return 'bg-red-100 border-red-300';
    return 'bg-yellow-100 border-yellow-300';
  };

  const stocks = [
    'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'NFLX'
  ];

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} p-6`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className={`text-4xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
            Real-Time Sentiment Analysis
          </h1>
          <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Comprehensive sentiment analysis from multiple news sources and social media
          </p>
        </div>

        {/* Stock Selection */}
        <div className="mb-8">
          <div className="flex flex-wrap gap-3">
            {stocks.map(stock => (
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
              onClick={() => fetchSentimentData(selectedStock)}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
          </div>
        ) : sentimentData && (
          <div className="space-y-8">
            {/* Overall Sentiment Card */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                Overall Sentiment for {selectedStock}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className={`p-4 rounded-lg border-2 ${getSentimentBg(sentimentData.overallSentiment.score)}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Overall Score</p>
                      <p className={`text-2xl font-bold ${getSentimentColor(sentimentData.overallSentiment.score)}`}>
                        {sentimentData.overallSentiment.score.toFixed(3)}
                      </p>
                      <p className="text-sm capitalize">{sentimentData.overallSentiment.label}</p>
                    </div>
                    {sentimentData.overallSentiment.score > 0 ? (
                      <TrendingUp className="w-8 h-8 text-green-500" />
                    ) : sentimentData.overallSentiment.score < 0 ? (
                      <TrendingDown className="w-8 h-8 text-red-500" />
                    ) : (
                      <Activity className="w-8 h-8 text-yellow-500" />
                    )}
                  </div>
                </div>

                <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <p className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Confidence</p>
                  <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {(sentimentData.overallSentiment.confidence * 100).toFixed(1)}%
                  </p>
                </div>

                <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <p className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Momentum</p>
                  <p className={`text-2xl font-bold ${getSentimentColor(sentimentData.momentum)}`}>
                    {sentimentData.momentum.toFixed(3)}
                  </p>
                </div>

                <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <p className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Volatility</p>
                  <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {sentimentData.volatility.toFixed(3)}
                  </p>
                </div>
              </div>
            </div>

            {/* News vs Social Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* News Sentiment */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                  <Newspaper className="w-5 h-5 mr-2" />
                  News Sentiment
                </h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-green-600">Positive</span>
                    <span className="font-bold">{sentimentData.breakdown.news.positive}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-red-600">Negative</span>
                    <span className="font-bold">{sentimentData.breakdown.news.negative}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-yellow-600">Neutral</span>
                    <span className="font-bold">{sentimentData.breakdown.news.neutral}</span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between items-center font-bold">
                      <span>Total Articles</span>
                      <span>{sentimentData.breakdown.news.totalArticles}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Media Sentiment */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                  <Twitter className="w-5 h-5 mr-2" />
                  Social Media Sentiment
                </h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-green-600">Positive</span>
                    <span className="font-bold">{sentimentData.breakdown.social.positive}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-red-600">Negative</span>
                    <span className="font-bold">{sentimentData.breakdown.social.negative}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-yellow-600">Neutral</span>
                    <span className="font-bold">{sentimentData.breakdown.social.neutral}</span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between items-center font-bold">
                      <span>Total Posts</span>
                      <span>{sentimentData.breakdown.social.totalPosts}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* News Articles */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Positive News */}
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className="text-xl font-bold text-green-600 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Positive News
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
                  Negative News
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

            {/* Twitter Analysis */}
            {twitterData && (
              <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
                <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center`}>
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Twitter Analysis
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Total Tweets</p>
                    <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {twitterData.summary.totalTweets}
                    </p>
                  </div>
                  <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Avg Sentiment</p>
                    <p className={`text-2xl font-bold ${getSentimentColor(twitterData.summary.averageSentiment)}`}>
                      {twitterData.summary.averageSentiment.toFixed(3)}
                    </p>
                  </div>
                  <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Engagement</p>
                    <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {Math.round(twitterData.summary.engagementScore)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {twitterData.tweets.slice(0, 5).map((tweet, index) => (
                    <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <p className={`${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                        {tweet.text}
                      </p>
                      <div className="flex justify-between items-center text-xs">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                          @{tweet.author}
                        </span>
                        <span className={`font-bold ${getSentimentColor(tweet.sentiment.score)}`}>
                          {tweet.sentiment.score.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedSentimentAnalysis;
