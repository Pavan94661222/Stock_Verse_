// Yahoo Finance & Finnhub API Integration
// Using REST APIs instead of yahoo-finance2 (which is Node.js only)
import axios from 'axios';

// API Configuration
const FINNHUB_CONFIG = {
  apiKey: 'd3sv01hr01qpdd5lgrkgd3sv01hr01qpdd5lgrl0',
  baseUrl: 'https://finnhub.io/api/v1'
};

// Interfaces
export interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume?: number;
}

export interface TrendingStock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}

export interface NewsArticle {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number;
  image?: string;
  category?: string;
  sentiment?: number;
}

export interface MarketIndicesData {
  sp500: MarketIndex;
  dow: MarketIndex;
  nasdaq: MarketIndex;
  vix: MarketIndex;
}

class YahooFinnhubAPI {
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  // 1. Market Indices (Yahoo Finance REST API)
  async getMarketIndices(): Promise<MarketIndicesData> {
    const cacheKey = 'market-indices';
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log('📊 Fetching Market Indices from Yahoo Finance...');

      // Yahoo Finance API endpoint
      const symbols = '^GSPC,^DJI,^IXIC,^VIX';
      const response = await axios.get(
        `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols}`,
        { timeout: 10000 }
      );

      const quotes = response.data.quoteResponse.result;
      
      const findQuote = (symbol: string) => quotes.find((q: any) => q.symbol === symbol) || {};

      const result: MarketIndicesData = {
        sp500: {
          symbol: '^GSPC',
          name: 'S&P 500',
          price: findQuote('^GSPC').regularMarketPrice || 0,
          change: findQuote('^GSPC').regularMarketChange || 0,
          changePercent: findQuote('^GSPC').regularMarketChangePercent || 0,
          volume: findQuote('^GSPC').regularMarketVolume
        },
        dow: {
          symbol: '^DJI',
          name: 'Dow Jones',
          price: findQuote('^DJI').regularMarketPrice || 0,
          change: findQuote('^DJI').regularMarketChange || 0,
          changePercent: findQuote('^DJI').regularMarketChangePercent || 0,
          volume: findQuote('^DJI').regularMarketVolume
        },
        nasdaq: {
          symbol: '^IXIC',
          name: 'NASDAQ',
          price: findQuote('^IXIC').regularMarketPrice || 0,
          change: findQuote('^IXIC').regularMarketChange || 0,
          changePercent: findQuote('^IXIC').regularMarketChangePercent || 0,
          volume: findQuote('^IXIC').regularMarketVolume
        },
        vix: {
          symbol: '^VIX',
          name: 'VIX',
          price: findQuote('^VIX').regularMarketPrice || 0,
          change: findQuote('^VIX').regularMarketChange || 0,
          changePercent: findQuote('^VIX').regularMarketChangePercent || 0
        }
      };

      console.log('✅ Market Indices fetched:', result);
      this.setCache(cacheKey, result);
      return result;

    } catch (error: any) {
      console.error('❌ Market Indices fetch failed:', error.message);
      throw error; // Don't use fallback, let it fail
    }
  }

  // 2. Trending Stocks (Yahoo Finance REST API)
  async getTrendingStocks(): Promise<TrendingStock[]> {
    const cacheKey = 'trending-stocks';
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log('🔥 Fetching Trending Stocks from Yahoo Finance...');

      const response = await axios.get(
        'https://query1.finance.yahoo.com/v1/finance/trending/US',
        { timeout: 10000 }
      );

      if (!response.data.finance.result || response.data.finance.result.length === 0) {
        throw new Error('No trending data');
      }

      const quotes = response.data.finance.result[0].quotes || [];

      const trendingStocks: TrendingStock[] = quotes.slice(0, 10).map((quote: any) => ({
        symbol: quote.symbol || '',
        name: quote.shortName || quote.longName || quote.symbol || '',
        price: quote.regularMarketPrice || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        volume: quote.regularMarketVolume || 0
      }));

      console.log('✅ Trending Stocks fetched:', trendingStocks.length);
      this.setCache(cacheKey, trendingStocks);
      return trendingStocks;

    } catch (error: any) {
      console.error('❌ Trending Stocks fetch failed:', error.message);
      throw error; // Don't use fallback, let it fail
    }
  }

  // 3. Market News (Finnhub)
  async getMarketNews(limit: number = 10): Promise<NewsArticle[]> {
    const cacheKey = `market-news-${limit}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log('📰 Fetching Market News from Finnhub...');

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/news`,
        {
          params: {
            category: 'general',
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      if (!response.data || !Array.isArray(response.data)) {
        throw new Error('Invalid news data');
      }

      const news: NewsArticle[] = response.data.slice(0, limit).map((article: any) => ({
        id: article.id,
        headline: article.headline,
        summary: article.summary,
        source: article.source,
        url: article.url,
        datetime: article.datetime,
        image: article.image,
        category: article.category,
        sentiment: this.calculateSentiment(article.headline + ' ' + article.summary)
      }));

      console.log('✅ Market News fetched:', news.length, 'articles');
      this.setCache(cacheKey, news);
      return news;

    } catch (error: any) {
      console.error('❌ Market News fetch failed:', error.message);
      throw error; // Don't use fallback, let it fail
    }
  }

  // 4. Company News (Finnhub)
  async getCompanyNews(symbol: string, limit: number = 5): Promise<NewsArticle[]> {
    const cacheKey = `company-news-${symbol}-${limit}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📰 Fetching Company News for ${symbol} from Finnhub...`);

      const toDate = new Date();
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 7); // Last 7 days

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/company-news`,
        {
          params: {
            symbol: symbol,
            from: fromDate.toISOString().split('T')[0],
            to: toDate.toISOString().split('T')[0],
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      if (!response.data || !Array.isArray(response.data)) {
        throw new Error('Invalid company news data');
      }

      const news: NewsArticle[] = response.data.slice(0, limit).map((article: any) => ({
        id: article.id,
        headline: article.headline,
        summary: article.summary,
        source: article.source,
        url: article.url,
        datetime: article.datetime,
        image: article.image,
        category: article.category,
        sentiment: this.calculateSentiment(article.headline + ' ' + article.summary)
      }));

      console.log('✅ Company News fetched:', news.length, 'articles');
      this.setCache(cacheKey, news);
      return news;

    } catch (error: any) {
      console.error('❌ Company News fetch failed:', error.message);
      return [];
    }
  }

  // 5. Stock Quote (Yahoo Finance REST API)
  async getStockQuote(symbol: string): Promise<any> {
    const cacheKey = `stock-quote-${symbol}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📈 Fetching Stock Quote for ${symbol} from Yahoo Finance...`);

      const response = await axios.get(
        `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbol}`,
        { timeout: 10000 }
      );

      const quote = response.data.quoteResponse.result[0];

      console.log('✅ Stock Quote fetched:', symbol);
      this.setCache(cacheKey, quote);
      return quote;

    } catch (error: any) {
      console.error('❌ Stock Quote fetch failed:', error.message);
      return null;
    }
  }

  // 6. Market Status (Finnhub)
  async getMarketStatus(): Promise<any> {
    const cacheKey = 'market-status';
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log('🕐 Fetching Market Status from Finnhub...');

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/stock/market-status`,
        {
          params: {
            exchange: 'US',
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      console.log('✅ Market Status fetched:', response.data);
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ Market Status fetch failed:', error.message);
      return { isOpen: false, session: 'unknown' };
    }
  }

  // Simple sentiment calculation (basic keyword analysis)
  private calculateSentiment(text: string): number {
    const positiveWords = ['gain', 'up', 'rise', 'surge', 'rally', 'bull', 'profit', 'growth', 'positive', 'strong'];
    const negativeWords = ['loss', 'down', 'fall', 'drop', 'bear', 'decline', 'negative', 'weak', 'crash', 'plunge'];

    const lowerText = text.toLowerCase();
    let score = 0;

    positiveWords.forEach(word => {
      if (lowerText.includes(word)) score += 0.1;
    });

    negativeWords.forEach(word => {
      if (lowerText.includes(word)) score -= 0.1;
    });

    return Math.max(-1, Math.min(1, score)); // Clamp between -1 and 1
  }

  // 7. Get Stock Candles (Historical Price Data)
  async getStockCandles(symbol: string, resolution: string = 'D', daysBack: number = 30): Promise<any> {
    const cacheKey = `candles-${symbol}-${resolution}-${daysBack}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching Stock Candles for ${symbol} from Finnhub...`);

      const to = Math.floor(Date.now() / 1000);
      const from = to - (daysBack * 24 * 60 * 60);

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/stock/candle`,
        {
          params: {
            symbol: symbol,
            resolution: resolution,
            from: from,
            to: to,
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      if (response.data.s === 'no_data') {
        throw new Error('No candle data available');
      }

      console.log('✅ Stock Candles fetched:', response.data.t?.length || 0, 'data points');
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ Stock Candles fetch failed:', error.message);
      return null;
    }
  }

  // 8. Get Technical Indicators - RSI
  async getTechnicalIndicatorRSI(symbol: string, resolution: string = 'D', timeperiod: number = 14): Promise<any> {
    const cacheKey = `rsi-${symbol}-${resolution}-${timeperiod}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📈 Fetching RSI for ${symbol} from Finnhub...`);

      const to = Math.floor(Date.now() / 1000);
      const from = to - (60 * 24 * 60 * 60); // 60 days back

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/indicator`,
        {
          params: {
            symbol: symbol,
            resolution: resolution,
            from: from,
            to: to,
            indicator: 'rsi',
            timeperiod: timeperiod,
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      console.log('✅ RSI fetched');
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ RSI fetch failed:', error.message);
      return null;
    }
  }

  // 9. Get Technical Indicators - MACD
  async getTechnicalIndicatorMACD(symbol: string, resolution: string = 'D'): Promise<any> {
    const cacheKey = `macd-${symbol}-${resolution}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching MACD for ${symbol} from Finnhub...`);

      const to = Math.floor(Date.now() / 1000);
      const from = to - (60 * 24 * 60 * 60); // 60 days back

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/indicator`,
        {
          params: {
            symbol: symbol,
            resolution: resolution,
            from: from,
            to: to,
            indicator: 'macd',
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      console.log('✅ MACD fetched');
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ MACD fetch failed:', error.message);
      return null;
    }
  }

  // 10. Get Technical Indicators - SMA
  async getTechnicalIndicatorSMA(symbol: string, resolution: string = 'D', timeperiod: number = 20): Promise<any> {
    const cacheKey = `sma-${symbol}-${resolution}-${timeperiod}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📈 Fetching SMA ${timeperiod} for ${symbol} from Finnhub...`);

      const to = Math.floor(Date.now() / 1000);
      const from = to - (90 * 24 * 60 * 60); // 90 days back

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/indicator`,
        {
          params: {
            symbol: symbol,
            resolution: resolution,
            from: from,
            to: to,
            indicator: 'sma',
            timeperiod: timeperiod,
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      console.log('✅ SMA fetched');
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ SMA fetch failed:', error.message);
      return null;
    }
  }

  // 11. Get Technical Indicators - Bollinger Bands
  async getTechnicalIndicatorBB(symbol: string, resolution: string = 'D', timeperiod: number = 20): Promise<any> {
    const cacheKey = `bb-${symbol}-${resolution}-${timeperiod}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching Bollinger Bands for ${symbol} from Finnhub...`);

      const to = Math.floor(Date.now() / 1000);
      const from = to - (60 * 24 * 60 * 60); // 60 days back

      const response = await axios.get(
        `${FINNHUB_CONFIG.baseUrl}/indicator`,
        {
          params: {
            symbol: symbol,
            resolution: resolution,
            from: from,
            to: to,
            indicator: 'bbands',
            timeperiod: timeperiod,
            token: FINNHUB_CONFIG.apiKey
          },
          timeout: 10000
        }
      );

      console.log('✅ Bollinger Bands fetched');
      this.setCache(cacheKey, response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ Bollinger Bands fetch failed:', error.message);
      return null;
    }
  }

  // Clear cache
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ Yahoo/Finnhub cache cleared');
  }
}

export default new YahooFinnhubAPI();
