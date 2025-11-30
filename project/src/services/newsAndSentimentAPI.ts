// Comprehensive News and Sentiment API Integration
import axios from 'axios';

// API Configuration with your provided keys
const API_CONFIG = {
  finnhub: {
    apiKey: 'd3sv01hr01qpdd5lgrkgd3sv01hr01qpdd5lgrl0',
    baseUrl: 'https://finnhub.io/api/v1'
  },
  rapidAPI: {
    key1: '277a3090d0msh1ea5017ea7defbfp103410jsnde62c85a672b',
    key2: 'a877699b86msh4640768e50e3d3bp136ea5jsn468affc25962',
    stockSentimentHost: 'stock-sentiment-api.p.rapidapi.com',
    twitterHost: 'twitter-api45.p.rapidapi.com',
    financeDataHost: 'real-time-finance-data.p.rapidapi.com'
  },
  financialModelingPrep: {
    apiKey: 'YOUR_FMP_API_KEY', // Replace with your actual key
    baseUrl: 'https://financialmodelingprep.com/api/v3'
  }
};

// Enhanced interfaces for comprehensive data
export interface NewsArticle {
  id: string;
  title: string;
  content: string;
  summary: string;
  source: string;
  author?: string;
  publishedAt: string;
  url: string;
  imageUrl?: string;
  sentiment: {
    score: number; // -1 to 1
    label: 'positive' | 'negative' | 'neutral';
    confidence: number;
  };
  relevanceScore: number;
  category: string;
  relatedSymbols: string[];
}

export interface SentimentData {
  symbol: string;
  timestamp: string;
  overallSentiment: {
    score: number; // -1 to 1
    label: 'positive' | 'negative' | 'neutral';
    confidence: number;
  };
  breakdown: {
    news: {
      positive: number;
      negative: number;
      neutral: number;
      totalArticles: number;
    };
    social: {
      positive: number;
      negative: number;
      neutral: number;
      totalPosts: number;
    };
  };
  momentum: number; // Rate of sentiment change
  volatility: number; // Sentiment volatility
}

export interface TwitterData {
  tweets: Array<{
    id: string;
    text: string;
    author: string;
    createdAt: string;
    metrics: {
      likes: number;
      retweets: number;
      replies: number;
    };
    sentiment: {
      score: number;
      label: string;
    };
  }>;
  summary: {
    totalTweets: number;
    averageSentiment: number;
    engagementScore: number;
  };
}

// Main News and Sentiment API Class
export class NewsAndSentimentAPI {
  private cache = new Map<string, any>();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  // 1. Finnhub Market News
  async getFinnhubMarketNews(category: string = 'general'): Promise<NewsArticle[]> {
    const cacheKey = `finnhub-news-${category}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${API_CONFIG.finnhub.baseUrl}/news`, {
        params: {
          category,
          token: API_CONFIG.finnhub.apiKey
        }
      });

      const articles: NewsArticle[] = response.data.map((item: any, index: number) => ({
        id: `finnhub-${item.id || index}`,
        title: item.headline,
        content: item.summary || '',
        summary: item.summary || '',
        source: item.source,
        publishedAt: new Date(item.datetime * 1000).toISOString(),
        url: item.url,
        imageUrl: item.image,
        sentiment: {
          score: 0, // Will be calculated
          label: 'neutral' as const,
          confidence: 0
        },
        relevanceScore: 0.8,
        category: item.category || category,
        relatedSymbols: item.related ? item.related.split(',') : []
      }));

      // Calculate sentiment for each article
      const articlesWithSentiment = await Promise.all(
        articles.map(async (article) => ({
          ...article,
          sentiment: await this.calculateTextSentiment(article.title + ' ' + article.content)
        }))
      );

      this.setCache(cacheKey, articlesWithSentiment);
      return articlesWithSentiment;
    } catch (error) {
      console.error('Finnhub news API error:', error);
      return [];
    }
  }

  // 2. Stock Sentiment API - Positive News
  async getPositiveNews(ticker: string, count: number = 5): Promise<NewsArticle[]> {
    const cacheKey = `positive-news-${ticker}-${count}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`🔍 Fetching positive news for ${ticker}...`);
      let response;
      try {
        response = await axios.get(`https://${API_CONFIG.rapidAPI.stockSentimentHost}/top_positive_news/`, {
          params: { ticker, count },
          headers: {
            'x-rapidapi-key': API_CONFIG.rapidAPI.key1,
            'x-rapidapi-host': API_CONFIG.rapidAPI.stockSentimentHost
          },
          timeout: 15000
        });
      } catch (primaryError) {
        console.warn('⚠️ Primary API key failed, trying fallback key...');
        response = await axios.get(`https://${API_CONFIG.rapidAPI.stockSentimentHost}/top_positive_news/`, {
          params: { ticker, count },
          headers: {
            'x-rapidapi-key': API_CONFIG.rapidAPI.key2,
            'x-rapidapi-host': API_CONFIG.rapidAPI.stockSentimentHost
          },
          timeout: 15000
        });
      }

      console.log(`📊 Positive news API response for ${ticker}:`, response.data);
      console.log(`📈 Response type:`, typeof response.data, 'Is array:', Array.isArray(response.data));
      
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        const articles: NewsArticle[] = response.data.map((item: any, index: number) => {
          // Fix relative URLs to absolute URLs
          let articleUrl = item.link;
          if (articleUrl && articleUrl.startsWith('/')) {
            articleUrl = `https://finance.yahoo.com${articleUrl}`;
          }
          
          return {
            id: `positive-${ticker}-${item.rank || index}`,
            title: item.title,
            content: `Positive sentiment article about ${ticker}`,
            summary: item.title,
            source: 'Financial News',
            publishedAt: item.date || new Date().toISOString(),
            url: articleUrl,
            sentiment: {
              score: Math.abs(item.compound || 0.7),
              label: 'positive' as const,
              confidence: 0.8
            },
            relevanceScore: 0.9,
            category: 'positive_news',
            relatedSymbols: [ticker]
          };
        });

        console.log(`✅ Found ${articles.length} positive articles for ${ticker}`);
        this.setCache(cacheKey, articles);
        return articles;
      } else {
        console.warn(`⚠️ No positive news data returned for ${ticker}. Response:`, response.data);
      }
    } catch (error: any) {
      console.error(`❌ Positive news API error for ${ticker}:`, error.message);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
    }
    
    console.log(`📭 Returning empty array for positive news (${ticker})`);
    return [];
  }

  // 3. Stock Sentiment API - Negative News
  async getNegativeNews(ticker: string, count: number = 5): Promise<NewsArticle[]> {
    const cacheKey = `negative-news-${ticker}-${count}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`🔍 Fetching negative news for ${ticker}...`);
      let response;
      try {
        response = await axios.get(`https://${API_CONFIG.rapidAPI.stockSentimentHost}/top_negative_news/`, {
          params: { ticker, count },
          headers: {
            'x-rapidapi-key': API_CONFIG.rapidAPI.key1,
            'x-rapidapi-host': API_CONFIG.rapidAPI.stockSentimentHost
          },
          timeout: 15000
        });
      } catch (primaryError) {
        console.warn('⚠️ Primary API key failed, trying fallback key...');
        response = await axios.get(`https://${API_CONFIG.rapidAPI.stockSentimentHost}/top_negative_news/`, {
          params: { ticker, count },
          headers: {
            'x-rapidapi-key': API_CONFIG.rapidAPI.key2,
            'x-rapidapi-host': API_CONFIG.rapidAPI.stockSentimentHost
          },
          timeout: 15000
        });
      }

      console.log(`📊 Negative news API response for ${ticker}:`, response.data);
      console.log(`📉 Response type:`, typeof response.data, 'Is array:', Array.isArray(response.data));
      
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        const articles: NewsArticle[] = response.data.map((item: any, index: number) => {
          // Fix relative URLs to absolute URLs
          let articleUrl = item.link;
          if (articleUrl && articleUrl.startsWith('/')) {
            articleUrl = `https://finance.yahoo.com${articleUrl}`;
          }
          
          return {
            id: `negative-${ticker}-${item.rank || index}`,
            title: item.title,
            content: `Negative sentiment article about ${ticker}`,
            summary: item.title,
            source: 'Financial News',
            publishedAt: item.date || new Date().toISOString(),
            url: articleUrl,
            sentiment: {
              score: item.compound || -0.7,
              label: 'negative' as const,
              confidence: 0.8
            },
            relevanceScore: 0.9,
            category: 'negative_news',
            relatedSymbols: [ticker]
          };
        });

        console.log(`✅ Found ${articles.length} negative articles for ${ticker}`);
        this.setCache(cacheKey, articles);
        return articles;
      } else {
        console.warn(`⚠️ No negative news data returned for ${ticker}. Response:`, response.data);
      }
    } catch (error: any) {
      console.error(`❌ Negative news API error for ${ticker}:`, error.message);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
    }
    
    console.log(`📭 Returning empty array for negative news (${ticker})`);
    return [];
  }

  // 4. Average Sentiment Score
  async getAverageSentiment(ticker: string): Promise<{
    averageSentiment: number;
    sentimentLabel: string;
    confidence: number;
    dataPoints: number;
  }> {
    const cacheKey = `avg-sentiment-${ticker}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`https://${API_CONFIG.rapidAPI.stockSentimentHost}/avg_sentiment/`, {
        params: { ticker },
        headers: {
          'x-rapidapi-key': API_CONFIG.rapidAPI.key1,
          'x-rapidapi-host': API_CONFIG.rapidAPI.stockSentimentHost
        }
      });

      const result = {
        averageSentiment: response.data.average_sentiment || 0,
        sentimentLabel: this.getSentimentLabel(response.data.average_sentiment || 0),
        confidence: response.data.confidence || 0.7,
        dataPoints: response.data.data_points || 0
      };

      this.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Average sentiment API error:', error);
      return {
        averageSentiment: 0,
        sentimentLabel: 'neutral',
        confidence: 0,
        dataPoints: 0
      };
    }
  }

  // 5. Twitter Sentiment Data
  async getTwitterSentiment(query: string): Promise<TwitterData> {
    const cacheKey = `twitter-${query}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`https://${API_CONFIG.rapidAPI.twitterHost}/search.php`, {
        params: {
          query,
          search_type: 'Top'
        },
        headers: {
          'x-rapidapi-key': API_CONFIG.rapidAPI.key2,
          'x-rapidapi-host': API_CONFIG.rapidAPI.twitterHost
        }
      });

      const tweets = response.data.timeline || response.data.tweets || [];
      
      const processedTweets = await Promise.all(
        tweets.slice(0, 20).map(async (tweet: any, index: number) => {
          const sentiment = await this.calculateTextSentiment(tweet.text || tweet.full_text || '');
          
          return {
            id: tweet.id_str || `tweet-${index}`,
            text: tweet.text || tweet.full_text || '',
            author: tweet.user?.screen_name || tweet.author || 'Unknown',
            createdAt: tweet.created_at || new Date().toISOString(),
            metrics: {
              likes: tweet.favorite_count || tweet.likes || 0,
              retweets: tweet.retweet_count || tweet.retweets || 0,
              replies: tweet.reply_count || tweet.replies || 0
            },
            sentiment: {
              score: sentiment.score,
              label: sentiment.label
            }
          };
        })
      );

      const averageSentiment = processedTweets.length > 0 
        ? processedTweets.reduce((sum, tweet) => sum + tweet.sentiment.score, 0) / processedTweets.length
        : 0;

      const engagementScore = processedTweets.length > 0
        ? processedTweets.reduce((sum, tweet) => 
            sum + tweet.metrics.likes + tweet.metrics.retweets * 2 + tweet.metrics.replies, 0
          ) / processedTweets.length
        : 0;

      const result: TwitterData = {
        tweets: processedTweets,
        summary: {
          totalTweets: processedTweets.length,
          averageSentiment,
          engagementScore
        }
      };

      this.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Twitter API error:', error);
      return {
        tweets: [],
        summary: {
          totalTweets: 0,
          averageSentiment: 0,
          engagementScore: 0
        }
      };
    }
  }

  // 6. Real-time Finance News
  async getRealTimeFinanceNews(symbol: string, language: string = 'en'): Promise<NewsArticle[]> {
    const cacheKey = `realtime-news-${symbol}-${language}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`https://${API_CONFIG.rapidAPI.financeDataHost}/stock-news`, {
        params: {
          symbol: `${symbol}:NASDAQ`,
          language
        },
        headers: {
          'x-rapidapi-key': API_CONFIG.rapidAPI.key2,
          'x-rapidapi-host': API_CONFIG.rapidAPI.financeDataHost
        }
      });

      const articles: NewsArticle[] = await Promise.all(
        (response.data.data || response.data || []).map(async (item: any, index: number) => {
          const sentiment = await this.calculateTextSentiment(item.title + ' ' + (item.text || ''));
          
          return {
            id: `realtime-${symbol}-${index}`,
            title: item.title,
            content: item.text || item.content || '',
            summary: item.text?.substring(0, 200) || '',
            source: item.source || 'Real-time Finance',
            publishedAt: item.time || new Date().toISOString(),
            url: item.url || '',
            imageUrl: item.image,
            sentiment,
            relevanceScore: 0.85,
            category: 'real_time_news',
            relatedSymbols: [symbol]
          };
        })
      );

      this.setCache(cacheKey, articles);
      return articles;
    } catch (error) {
      console.error('Real-time finance news API error:', error);
      return [];
    }
  }

  // 7. Financial Modeling Prep News
  async getFinancialModelingPrepNews(page: number = 0, limit: number = 20): Promise<NewsArticle[]> {
    const cacheKey = `fmp-news-${page}-${limit}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${API_CONFIG.financialModelingPrep.baseUrl}/stock_news`, {
        params: {
          page,
          limit,
          apikey: API_CONFIG.financialModelingPrep.apiKey
        }
      });

      const articles: NewsArticle[] = await Promise.all(
        response.data.map(async (item: any, index: number) => {
          const sentiment = await this.calculateTextSentiment(item.title + ' ' + (item.text || ''));
          
          return {
            id: `fmp-${item.symbol}-${index}`,
            title: item.title,
            content: item.text || '',
            summary: item.text?.substring(0, 200) || '',
            source: item.site || 'Financial Modeling Prep',
            publishedAt: item.publishedDate,
            url: item.url,
            imageUrl: item.image,
            sentiment,
            relevanceScore: 0.9,
            category: 'financial_news',
            relatedSymbols: item.symbol ? [item.symbol] : []
          };
        })
      );

      this.setCache(cacheKey, articles);
      return articles;
    } catch (error) {
      console.error('Financial Modeling Prep API error:', error);
      return [];
    }
  }

  // 8. Comprehensive Sentiment Analysis
  async getComprehensiveSentiment(ticker: string): Promise<SentimentData> {
    try {
      const [
        positiveNews,
        negativeNews,
        avgSentiment,
        twitterData,
        realtimeNews
      ] = await Promise.all([
        this.getPositiveNews(ticker, 10),
        this.getNegativeNews(ticker, 10),
        this.getAverageSentiment(ticker),
        this.getTwitterSentiment(ticker),
        this.getRealTimeFinanceNews(ticker)
      ]);

      // Combine all news sources
      const allNews = [...positiveNews, ...negativeNews, ...realtimeNews];
      
      // Calculate news sentiment breakdown
      const newsBreakdown = {
        positive: allNews.filter(n => n.sentiment.score > 0.1).length,
        negative: allNews.filter(n => n.sentiment.score < -0.1).length,
        neutral: allNews.filter(n => Math.abs(n.sentiment.score) <= 0.1).length,
        totalArticles: allNews.length
      };

      // Calculate social sentiment breakdown
      const socialBreakdown = {
        positive: twitterData.tweets.filter(t => t.sentiment.score > 0.1).length,
        negative: twitterData.tweets.filter(t => t.sentiment.score < -0.1).length,
        neutral: twitterData.tweets.filter(t => Math.abs(t.sentiment.score) <= 0.1).length,
        totalPosts: twitterData.tweets.length
      };

      // Calculate overall sentiment
      const newsWeight = 0.6;
      const socialWeight = 0.4;
      
      const newsSentimentScore = allNews.length > 0 
        ? allNews.reduce((sum, article) => sum + article.sentiment.score, 0) / allNews.length
        : 0;

      const overallScore = (newsSentimentScore * newsWeight) + (twitterData.summary.averageSentiment * socialWeight);

      // Calculate momentum (simplified - would need historical data for real implementation)
      const momentum = this.calculateMomentum(allNews, twitterData.tweets);
      
      // Calculate volatility
      const volatility = this.calculateVolatility(allNews, twitterData.tweets);

      return {
        symbol: ticker,
        timestamp: new Date().toISOString(),
        overallSentiment: {
          score: overallScore,
          label: this.getSentimentLabel(overallScore),
          confidence: avgSentiment.confidence
        },
        breakdown: {
          news: newsBreakdown,
          social: socialBreakdown
        },
        momentum,
        volatility
      };
    } catch (error) {
      console.error('Comprehensive sentiment analysis error:', error);
      return this.getDefaultSentimentData(ticker);
    }
  }

  // Helper Methods
  private async calculateTextSentiment(text: string): Promise<{
    score: number;
    label: 'positive' | 'negative' | 'neutral';
    confidence: number;
  }> {
    // Simple sentiment analysis - in production, use more sophisticated models
    const positiveWords = ['good', 'great', 'excellent', 'positive', 'up', 'gain', 'profit', 'bull', 'rise', 'strong'];
    const negativeWords = ['bad', 'terrible', 'negative', 'down', 'loss', 'bear', 'fall', 'weak', 'decline', 'drop'];
    
    const words = text.toLowerCase().split(/\s+/);
    let score = 0;
    
    words.forEach(word => {
      if (positiveWords.includes(word)) score += 1;
      if (negativeWords.includes(word)) score -= 1;
    });
    
    // Normalize score
    const normalizedScore = Math.max(-1, Math.min(1, score / Math.max(words.length / 10, 1)));
    
    const label: 'positive' | 'negative' | 'neutral' = 
      normalizedScore > 0.1 ? 'positive' : 
      normalizedScore < -0.1 ? 'negative' : 'neutral';
    
    return {
      score: normalizedScore,
      label,
      confidence: Math.min(0.9, Math.abs(normalizedScore) + 0.5)
    };
  }

  private getSentimentLabel(score: number): 'positive' | 'negative' | 'neutral' {
    if (score > 0.1) return 'positive';
    if (score < -0.1) return 'negative';
    return 'neutral';
  }

  private calculateMomentum(news: NewsArticle[], tweets: any[]): number {
    // Simplified momentum calculation based on recent sentiment
    const recentNews = news.filter(n => {
      const publishedTime = new Date(n.publishedAt).getTime();
      const sixHoursAgo = Date.now() - (6 * 60 * 60 * 1000);
      return publishedTime > sixHoursAgo;
    });

    const recentTweets = tweets.filter(t => {
      const tweetTime = new Date(t.createdAt).getTime();
      const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
      return tweetTime > threeHoursAgo;
    });

    const recentSentiment = [...recentNews, ...recentTweets].reduce((sum, item) => {
      return sum + (item.sentiment?.score || 0);
    }, 0) / Math.max([...recentNews, ...recentTweets].length, 1);

    return recentSentiment;
  }

  private calculateVolatility(news: NewsArticle[], tweets: any[]): number {
    const allSentiments = [...news, ...tweets].map(item => item.sentiment?.score || 0);
    
    if (allSentiments.length === 0) return 0;
    
    const mean = allSentiments.reduce((sum, score) => sum + score, 0) / allSentiments.length;
    const variance = allSentiments.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / allSentiments.length;
    
    return Math.sqrt(variance);
  }

  private getDefaultSentimentData(ticker: string): SentimentData {
    return {
      symbol: ticker,
      timestamp: new Date().toISOString(),
      overallSentiment: {
        score: 0,
        label: 'neutral',
        confidence: 0
      },
      breakdown: {
        news: { positive: 0, negative: 0, neutral: 0, totalArticles: 0 },
        social: { positive: 0, negative: 0, neutral: 0, totalPosts: 0 }
      },
      momentum: 0,
      volatility: 0
    };
  }


  // Cache management
  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  // Public method to get all sentiment data for a ticker
  async getAllSentimentData(ticker: string): Promise<{
    comprehensive: SentimentData;
    positiveNews: NewsArticle[];
    negativeNews: NewsArticle[];
    twitterData: TwitterData;
    marketNews: NewsArticle[];
  }> {
    const [comprehensive, positiveNews, negativeNews, twitterData, marketNews] = await Promise.all([
      this.getComprehensiveSentiment(ticker),
      this.getPositiveNews(ticker, 5),
      this.getNegativeNews(ticker, 5),
      this.getTwitterSentiment(ticker),
      this.getFinnhubMarketNews('general')
    ]);

    return {
      comprehensive,
      positiveNews,
      negativeNews,
      twitterData,
      marketNews: marketNews.filter(news => 
        news.relatedSymbols.includes(ticker) || 
        news.title.toLowerCase().includes(ticker.toLowerCase())
      )
    };
  }
}

export default NewsAndSentimentAPI;
