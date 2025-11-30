// Yahoo Finance API Integration via Backend Proxy
import axios from 'axios';

// Backend API Configuration
const API_CONFIG = {
  baseUrl: 'http://localhost:5000/api/market'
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

export interface MarketSummary {
  indices: {
    us: MarketIndex[];
    india: MarketIndex[];
  };
  timestamp: number;
}

export interface MarketMover {
  symbol: string;
  shortName: string;
  longName?: string;
  regularMarketPrice: number;
  regularMarketChange: number;
  regularMarketChangePercent: number;
  regularMarketVolume: number;
  marketCap?: number;
  sector?: string;
  industry?: string;
}

export interface MarketMovers {
  gainers: MarketMover[];
  losers: MarketMover[];
  mostActives: MarketMover[];
}

export interface TrendingStock {
  symbol: string;
  shortName: string;
  longName?: string;
  regularMarketPrice: number;
  regularMarketChange: number;
  regularMarketChangePercent: number;
  trendingScore?: number;
  marketCap?: number;
}

export interface SparkData {
  symbol: string;
  timestamp: number[];
  close: number[];
  previousClose: number;
  chartPreviousClose: number;
}

export interface AnalystRecommendation {
  symbol: string;
  strongBuy: number;
  buy: number;
  hold: number;
  sell: number;
  strongSell: number;
  averageRating: string;
}

export interface UpgradeDowngrade {
  epochGradeDate: number;
  firm: string;
  toGrade: string;
  fromGrade?: string;
  action: string;
  priceTargetAction?: string;
  currentPriceTarget?: number;
  priorPriceTarget?: number;
}

export interface EarningsEvent {
  ticker: string;
  companyshortname: string;
  startdatetime: string;
  epsestimate?: number;
  epsactual?: number;
  epssurprisepct?: number;
}

export interface WatchlistPerformance {
  portfolio: {
    oneDayPercentChange: number;
    oneMonthPercentChange: number | null;
    oneYearPercentChange: number | null;
    lifetimePercentChange: number | null;
  };
  symbols: { [key: string]: any };
}

export interface ScreenerStock {
  symbol: string;
  shortName: string;
  longName?: string;
  regularMarketPrice: number;
  regularMarketChange: number;
  regularMarketChangePercent: number;
  regularMarketVolume: number;
  marketCap?: number;
  sector?: string;
  industry?: string;
}

class YahooFinanceAPI {
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private getHeaders() {
    return {
      'Content-Type': 'application/json'
    };
  }

  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  // 1. Get Market Summary (US + India)
  async getMarketSummary(region: string = 'US'): Promise<MarketSummary> {
    const cacheKey = `market-summary-${region}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching Market Summary for ${region}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/summary`,
        {
          params: { region },
          timeout: 10000
        }
      );

      const result = response.data.marketSummaryAndSparkResponse?.result || [];
      
      const usIndices: MarketIndex[] = [];
      const indiaIndices: MarketIndex[] = [];

      result.forEach((item: any) => {
        const index: MarketIndex = {
          symbol: item.symbol,
          name: item.fullExchangeName || item.symbol,
          price: item.regularMarketPrice?.raw || 0,
          change: item.regularMarketChange?.raw || 0,
          changePercent: item.regularMarketChangePercent?.raw || 0,
          volume: item.regularMarketVolume?.raw
        };

        // Categorize by region
        if (item.symbol.includes('^NSEI') || item.symbol.includes('^BSESN') || 
            item.symbol.includes('.NS') || item.symbol.includes('.BO')) {
          indiaIndices.push(index);
        } else {
          usIndices.push(index);
        }
      });

      const summary: MarketSummary = {
        indices: { us: usIndices, india: indiaIndices },
        timestamp: Date.now()
      };

      console.log('✅ Market Summary fetched:', summary);
      this.setCache(cacheKey, summary);
      return summary;

    } catch (error: any) {
      console.error('❌ Market Summary fetch failed:', error.message);
      throw error;
    }
  }

  // 2. Get Market Movers (Gainers, Losers, Most Actives)
  async getMarketMovers(region: string = 'US', count: number = 10): Promise<MarketMovers> {
    const cacheKey = `market-movers-${region}-${count}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📈 Fetching Market Movers for ${region}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/movers`,
        {
          params: { region, count },
          timeout: 10000
        }
      );

      const results = response.data.finance?.result || [];
      
      const movers: MarketMovers = {
        gainers: [],
        losers: [],
        mostActives: []
      };

      results.forEach((category: any) => {
        const quotes = (category.quotes || []).map((q: any) => ({
          symbol: q.symbol,
          shortName: q.shortName || q.symbol,
          longName: q.longName,
          regularMarketPrice: q.regularMarketPrice?.raw || q.regularMarketPrice || 0,
          regularMarketChange: q.regularMarketChange?.raw || q.regularMarketChange || 0,
          regularMarketChangePercent: q.regularMarketChangePercent?.raw || q.regularMarketChangePercent || 0,
          regularMarketVolume: q.regularMarketVolume?.raw || q.regularMarketVolume || 0,
          marketCap: q.marketCap?.raw || q.marketCap,
          sector: q.sector,
          industry: q.industry
        }));

        if (category.canonicalName === 'DAY_GAINERS') {
          movers.gainers = quotes;
        } else if (category.canonicalName === 'DAY_LOSERS') {
          movers.losers = quotes;
        } else if (category.canonicalName === 'MOST_ACTIVES') {
          movers.mostActives = quotes;
        }
      });

      console.log('✅ Market Movers fetched:', {
        gainers: movers.gainers.length,
        losers: movers.losers.length,
        mostActives: movers.mostActives.length
      });

      this.setCache(cacheKey, movers);
      return movers;

    } catch (error: any) {
      console.error('❌ Market Movers fetch failed:', error.message);
      throw error;
    }
  }

  // 3. Get Trending Tickers
  async getTrendingTickers(region: string = 'US', count: number = 10): Promise<TrendingStock[]> {
    const cacheKey = `trending-tickers-${region}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`🔥 Fetching Trending Tickers for ${region}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/trending`,
        {
          params: { region },
          timeout: 10000
        }
      );

      const quotes = response.data.finance?.result?.[0]?.quotes || [];
      
      const trending: TrendingStock[] = quotes.slice(0, count).map((q: any) => ({
        symbol: q.symbol,
        shortName: q.shortName || q.symbol,
        longName: q.longName,
        regularMarketPrice: q.regularMarketPrice || 0,
        regularMarketChange: q.regularMarketChange || 0,
        regularMarketChangePercent: q.regularMarketChangePercent || 0,
        trendingScore: q.trendingScore,
        marketCap: q.marketCap
      }));

      console.log('✅ Trending Tickers fetched:', trending.length);
      this.setCache(cacheKey, trending);
      return trending;

    } catch (error: any) {
      console.error('❌ Trending Tickers fetch failed:', error.message);
      throw error;
    }
  }

  // 4. Get Quotes for Multiple Symbols
  async getQuotes(symbols: string[], region: string = 'US'): Promise<any[]> {
    const cacheKey = `quotes-${symbols.join(',')}-${region}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`💹 Fetching Quotes for ${symbols.length} symbols...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/quotes`,
        {
          params: { 
            region, 
            symbols: symbols.join(',')
          },
          timeout: 10000
        }
      );

      const quotes = response.data.quoteResponse?.result || [];
      
      console.log('✅ Quotes fetched:', quotes.length);
      this.setCache(cacheKey, quotes);
      return quotes;

    } catch (error: any) {
      console.error('❌ Quotes fetch failed:', error.message);
      throw error;
    }
  }

  // 5. Get Spark Data (Mini Charts)
  async getSparkData(symbols: string[], interval: string = '1m', range: string = '1d'): Promise<SparkData[]> {
    const cacheKey = `spark-${symbols.join(',')}-${interval}-${range}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📉 Fetching Spark Data for ${symbols.length} symbols...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/spark`,
        {
          params: { 
            symbols: symbols.join(','),
            interval,
            range
          },
          timeout: 10000
        }
      );

      const sparkResults = Object.values(response.data || {}).map((item: any) => ({
        symbol: item.symbol,
        timestamp: item.timestamp || [],
        close: item.close || [],
        previousClose: item.previousClose || 0,
        chartPreviousClose: item.chartPreviousClose || 0
      }));

      console.log('✅ Spark Data fetched:', sparkResults.length);
      this.setCache(cacheKey, sparkResults);
      return sparkResults;

    } catch (error: any) {
      console.error('❌ Spark Data fetch failed:', error.message);
      throw error;
    }
  }

  // 6. Get Analyst Recommendations
  async getRecommendations(symbol: string): Promise<AnalystRecommendation | null> {
    const cacheKey = `recommendations-${symbol}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`👔 Fetching Analyst Recommendations for ${symbol}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/recommendations/${symbol}`,
        {
          timeout: 10000
        }
      );

      const rec = response.data.finance?.result?.[0]?.recommendationTrend?.trend?.[0];
      
      if (!rec) return null;

      const recommendation: AnalystRecommendation = {
        symbol,
        strongBuy: rec.strongBuy || 0,
        buy: rec.buy || 0,
        hold: rec.hold || 0,
        sell: rec.sell || 0,
        strongSell: rec.strongSell || 0,
        averageRating: this.calculateAverageRating(rec)
      };

      console.log('✅ Recommendations fetched for:', symbol);
      this.setCache(cacheKey, recommendation);
      return recommendation;

    } catch (error: any) {
      console.error('❌ Recommendations fetch failed:', error.message);
      return null;
    }
  }

  // 7. Get Upgrades/Downgrades
  async getUpgradesDowngrades(symbol: string, region: string = 'US'): Promise<UpgradeDowngrade[]> {
    const cacheKey = `upgrades-downgrades-${symbol}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching Upgrades/Downgrades for ${symbol}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/upgrades-downgrades/${symbol}`,
        {
          params: { region },
          timeout: 10000
        }
      );

      const history = response.data.quoteSummary?.result?.[0]?.upgradeDowngradeHistory?.history || [];
      
      const upgrades: UpgradeDowngrade[] = history.slice(0, 10).map((item: any) => ({
        epochGradeDate: item.epochGradeDate,
        firm: item.firm,
        toGrade: item.toGrade,
        fromGrade: item.fromGrade,
        action: item.action,
        priceTargetAction: item.priceTargetAction,
        currentPriceTarget: item.currentPriceTarget,
        priorPriceTarget: item.priorPriceTarget
      }));

      console.log('✅ Upgrades/Downgrades fetched:', upgrades.length);
      this.setCache(cacheKey, upgrades);
      return upgrades;

    } catch (error: any) {
      console.error('❌ Upgrades/Downgrades fetch failed:', error.message);
      return [];
    }
  }

  // 8. Get Earnings Calendar
  async getEarningsCalendar(startDate: string, endDate: string): Promise<EarningsEvent[]> {
    try {
      console.log(`📅 Fetching Earnings Calendar from ${startDate} to ${endDate}...`);
      // Note: Earnings calendar endpoint not implemented in backend proxy yet
      return [];
    } catch (error: any) {
      console.error('❌ Earnings Calendar fetch failed:', error.message);
      return [];
    }
  }

  // 9. Get Indian Market Indices
  async getIndianMarketIndices(): Promise<MarketIndex[]> {
    const symbols = ['^NSEI', '^BSESN', '^NSEBANK', 'NIFTYJR.NS', 'NIFTYIT.NS'];
    
    try {
      const quotes = await this.getQuotes(symbols, 'IN');
      
      return quotes.map((q: any) => ({
        symbol: q.symbol,
        name: this.getIndianIndexName(q.symbol),
        price: q.regularMarketPrice?.raw || q.regularMarketPrice || 0,
        change: q.regularMarketChange?.raw || q.regularMarketChange || 0,
        changePercent: q.regularMarketChangePercent?.raw || q.regularMarketChangePercent || 0,
        volume: q.regularMarketVolume?.raw || q.regularMarketVolume
      }));
    } catch (error) {
      console.error('❌ Indian indices fetch failed:', error);
      return [];
    }
  }

  // Helper: Get Indian Index Name
  private getIndianIndexName(symbol: string): string {
    const names: { [key: string]: string } = {
      '^NSEI': 'NIFTY 50',
      '^BSESN': 'SENSEX',
      '^NSEBANK': 'NIFTY Bank',
      'NIFTYJR.NS': 'NIFTY Next 50',
      'NIFTYIT.NS': 'NIFTY IT'
    };
    return names[symbol] || symbol;
  }

  // Helper: Calculate Average Rating
  private calculateAverageRating(rec: any): string {
    const total = (rec.strongBuy || 0) + (rec.buy || 0) + (rec.hold || 0) + (rec.sell || 0) + (rec.strongSell || 0);
    if (total === 0) return 'N/A';

    const weighted = 
      (rec.strongBuy || 0) * 1 + 
      (rec.buy || 0) * 2 + 
      (rec.hold || 0) * 3 + 
      (rec.sell || 0) * 4 + 
      (rec.strongSell || 0) * 5;

    const avg = weighted / total;

    if (avg <= 1.5) return '1.0 - Strong Buy';
    if (avg <= 2.5) return '2.0 - Buy';
    if (avg <= 3.5) return '3.0 - Hold';
    if (avg <= 4.5) return '4.0 - Sell';
    return '5.0 - Strong Sell';
  }

  // 10. Get Watchlist Performance
  async getWatchlistPerformance(): Promise<WatchlistPerformance | null> {
    try {
      console.log(`📊 Fetching Watchlist Performance...`);
      // Note: Watchlist performance endpoint not implemented in backend proxy yet
      return null;
    } catch (error: any) {
      console.error('❌ Watchlist Performance fetch failed:', error.message);
      return null;
    }
  }

  // 11. Get Screener Stocks (Most Actives, Day Gainers, etc.)
  async getScreenerStocks(scrIds: string = 'MOST_ACTIVES', count: number = 25): Promise<ScreenerStock[]> {
    const cacheKey = `screener-${scrIds}-${count}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`🔍 Fetching Screener Stocks: ${scrIds}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/screener`,
        {
          params: { 
            scrIds,
            count
          },
          timeout: 10000
        }
      );

      const quotes = response.data.finance?.result?.[0]?.quotes || [];
      
      const stocks: ScreenerStock[] = quotes.map((q: any) => ({
        symbol: q.symbol,
        shortName: q.shortName || q.symbol,
        longName: q.longName,
        regularMarketPrice: q.regularMarketPrice || 0,
        regularMarketChange: q.regularMarketChange || 0,
        regularMarketChangePercent: q.regularMarketChangePercent || 0,
        regularMarketVolume: q.regularMarketVolume || 0,
        marketCap: q.marketCap,
        sector: q.sector,
        industry: q.industry
      }));

      console.log('✅ Screener Stocks fetched:', stocks.length);
      this.setCache(cacheKey, stocks);
      return stocks;

    } catch (error: any) {
      console.error('❌ Screener Stocks fetch failed:', error.message);
      return [];
    }
  }

  // 12. Get Market Summary with Spark Charts
  async getMarketSummaryWithSpark(region: string = 'US'): Promise<any[]> {
    const cacheKey = `market-summary-spark-${region}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      console.log(`📊 Fetching Market Summary with Spark Charts for ${region}...`);

      const response = await axios.get(
        `${API_CONFIG.baseUrl}/summary`,
        {
          params: { region },
          timeout: 10000
        }
      );

      const result = response.data.marketSummaryAndSparkResponse?.result || [];
      
      const summaryWithSpark = result.map((item: any) => ({
        symbol: item.symbol,
        name: item.fullExchangeName || item.symbol,
        price: item.regularMarketPrice?.raw || 0,
        change: item.regularMarketChange?.raw || 0,
        changePercent: item.regularMarketChangePercent?.raw || 0,
        spark: {
          timestamp: item.spark?.timestamp || [],
          close: item.spark?.close || [],
          previousClose: item.spark?.previousClose || 0
        }
      }));

      console.log('✅ Market Summary with Spark fetched:', summaryWithSpark.length);
      this.setCache(cacheKey, summaryWithSpark);
      return summaryWithSpark;

    } catch (error: any) {
      console.error('❌ Market Summary with Spark fetch failed:', error.message);
      return [];
    }
  }

  // Clear cache
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ Yahoo Finance cache cleared');
  }
}

export default new YahooFinanceAPI();
