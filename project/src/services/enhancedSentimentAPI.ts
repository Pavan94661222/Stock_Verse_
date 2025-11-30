// Enhanced Sentiment Analysis API Integration
import axios from 'axios';

// API Configuration
const API_KEYS = {
  // News APIs
  newsAPI: 'your_newsapi_key',
  benzinga: 'your_benzinga_key',
  
  // Social Media APIs
  twitterBearer: 'your_twitter_bearer_token',
  redditClientId: 'your_reddit_client_id',
  stocktwits: 'your_stocktwits_key',
  
  // Financial Data APIs
  financialModelingPrep: 'your_fmp_key',
  quandl: 'your_quandl_key',
  
  // AI/ML APIs
  openAI: 'your_openai_key',
  huggingFace: 'your_huggingface_key',
  
  // Alternative Data
  satelliteLogic: 'your_satellite_key',
  economicCalendar: 'your_economic_calendar_key'
};

// Data Interfaces
export interface NewsArticle {
  title: string;
  content: string;
  source: string;
  publishedAt: string;
  sentiment: number;
  relevanceScore: number;
  url: string;
  author?: string;
}

export interface SocialMediaPost {
  platform: 'twitter' | 'reddit' | 'stocktwits';
  content: string;
  author: string;
  timestamp: string;
  engagement: {
    likes: number;
    shares: number;
    comments: number;
  };
  sentiment: number;
  influence_score: number;
}

export interface EconomicEvent {
  name: string;
  country: string;
  impact: 'low' | 'medium' | 'high';
  actual?: number;
  forecast?: number;
  previous?: number;
  timestamp: string;
  currency: string;
}

export interface AlternativeData {
  satelliteData?: {
    retailFootfall: number;
    parkingLotOccupancy: number;
    constructionActivity: number;
  };
  webTraffic?: {
    companyWebsiteTraffic: number;
    competitorAnalysis: number[];
  };
  jobPostings?: {
    hiringTrends: number;
    skillDemand: string[];
  };
}

// Enhanced Sentiment Analysis Class
export class EnhancedSentimentAnalyzer {
  private newsCache = new Map<string, NewsArticle[]>();
  private socialCache = new Map<string, SocialMediaPost[]>();
  
  // 1. Multi-Source News Analysis
  async fetchNewsData(symbol: string, timeframe: '1h' | '6h' | '24h' | '7d' = '24h'): Promise<NewsArticle[]> {
    const cacheKey = `${symbol}-${timeframe}`;
    if (this.newsCache.has(cacheKey)) {
      return this.newsCache.get(cacheKey)!;
    }

    const newsPromises = [
      this.fetchNewsAPI(symbol, timeframe),
      this.fetchBenzingaNews(symbol, timeframe),
      this.fetchMarketWatchNews(symbol, timeframe),
      this.fetchReutersNews(symbol, timeframe)
    ];

    try {
      const newsResults = await Promise.allSettled(newsPromises);
      const allNews = newsResults
        .filter(result => result.status === 'fulfilled')
        .flatMap(result => (result as PromiseFulfilledResult<NewsArticle[]>).value);

      // Deduplicate and rank by relevance
      const uniqueNews = this.deduplicateNews(allNews);
      const rankedNews = await this.rankNewsByRelevance(uniqueNews, symbol);
      
      this.newsCache.set(cacheKey, rankedNews);
      return rankedNews;
    } catch (error) {
      console.error('Error fetching news data:', error);
      return [];
    }
  }

  // 2. Social Media Sentiment Analysis
  async fetchSocialMediaSentiment(symbol: string): Promise<SocialMediaPost[]> {
    const cacheKey = `social-${symbol}`;
    if (this.socialCache.has(cacheKey)) {
      return this.socialCache.get(cacheKey)!;
    }

    const socialPromises = [
      this.fetchTwitterSentiment(symbol),
      this.fetchRedditSentiment(symbol),
      this.fetchStockTwitsSentiment(symbol)
    ];

    try {
      const socialResults = await Promise.allSettled(socialPromises);
      const allPosts = socialResults
        .filter(result => result.status === 'fulfilled')
        .flatMap(result => (result as PromiseFulfilledResult<SocialMediaPost[]>).value);

      const rankedPosts = this.rankPostsByInfluence(allPosts);
      this.socialCache.set(cacheKey, rankedPosts);
      return rankedPosts;
    } catch (error) {
      console.error('Error fetching social media data:', error);
      return [];
    }
  }

  // 3. Economic Events Impact Analysis
  async fetchEconomicEvents(symbol: string): Promise<EconomicEvent[]> {
    try {
      const response = await axios.get('https://api.tradingeconomics.com/calendar', {
        params: {
          c: API_KEYS.economicCalendar,
          country: 'united states',
          importance: '2,3', // Medium and High importance
          format: 'json'
        }
      });

      return response.data.map((event: any) => ({
        name: event.Event,
        country: event.Country,
        impact: this.mapImpactLevel(event.Importance),
        actual: event.Actual,
        forecast: event.Forecast,
        previous: event.Previous,
        timestamp: event.Date,
        currency: event.Currency
      }));
    } catch (error) {
      console.error('Error fetching economic events:', error);
      return [];
    }
  }

  // 4. Alternative Data Integration
  async fetchAlternativeData(symbol: string): Promise<AlternativeData> {
    try {
      const [satelliteData, webTrafficData, jobData] = await Promise.allSettled([
        this.fetchSatelliteData(symbol),
        this.fetchWebTrafficData(symbol),
        this.fetchJobPostingsData(symbol)
      ]);

      return {
        satelliteData: satelliteData.status === 'fulfilled' ? satelliteData.value : undefined,
        webTraffic: webTrafficData.status === 'fulfilled' ? webTrafficData.value : undefined,
        jobPostings: jobData.status === 'fulfilled' ? jobData.value : undefined
      };
    } catch (error) {
      console.error('Error fetching alternative data:', error);
      return {};
    }
  }

  // 5. Multi-Model Sentiment Scoring
  async calculateComprehensiveSentiment(
    symbol: string,
    newsData: NewsArticle[],
    socialData: SocialMediaPost[],
    economicEvents: EconomicEvent[],
    alternativeData: AlternativeData
  ): Promise<{
    overallSentiment: number;
    confidence: number;
    breakdown: {
      news: number;
      social: number;
      economic: number;
      technical: number;
      alternative: number;
    };
    riskFactors: string[];
    catalysts: string[];
  }> {
    // News sentiment (weighted by source credibility and recency)
    const newsSentiment = this.calculateNewsSentiment(newsData);
    
    // Social media sentiment (weighted by influence and engagement)
    const socialSentiment = this.calculateSocialSentiment(socialData);
    
    // Economic impact sentiment
    const economicSentiment = this.calculateEconomicSentiment(economicEvents);
    
    // Alternative data sentiment
    const alternativeSentiment = this.calculateAlternativeSentiment(alternativeData);
    
    // Technical sentiment (from existing technical analysis)
    const technicalSentiment = await this.calculateTechnicalSentiment(symbol);

    // Weighted composite score
    const weights = {
      news: 0.25,
      social: 0.20,
      economic: 0.20,
      technical: 0.25,
      alternative: 0.10
    };

    const overallSentiment = 
      newsSentiment * weights.news +
      socialSentiment * weights.social +
      economicSentiment * weights.economic +
      technicalSentiment * weights.technical +
      alternativeSentiment * weights.alternative;

    // Calculate confidence based on data quality and consensus
    const confidence = this.calculateConfidence(newsData, socialData, economicEvents);

    // Identify risk factors and catalysts
    const riskFactors = this.identifyRiskFactors(newsData, economicEvents);
    const catalysts = this.identifyCatalysts(newsData, socialData);

    return {
      overallSentiment,
      confidence,
      breakdown: {
        news: newsSentiment,
        social: socialSentiment,
        economic: economicSentiment,
        technical: technicalSentiment,
        alternative: alternativeSentiment
      },
      riskFactors,
      catalysts
    };
  }

  // Private helper methods
  private async fetchNewsAPI(symbol: string, timeframe: string): Promise<NewsArticle[]> {
    try {
      const response = await axios.get('https://newsapi.org/v2/everything', {
        params: {
          q: `${symbol} OR "${this.getCompanyName(symbol)}"`,
          sortBy: 'publishedAt',
          language: 'en',
          apiKey: API_KEYS.newsAPI,
          from: this.getTimeframeDate(timeframe)
        }
      });

      return response.data.articles.map((article: any) => ({
        title: article.title,
        content: article.content || article.description,
        source: article.source.name,
        publishedAt: article.publishedAt,
        sentiment: 0, // Will be calculated
        relevanceScore: 0, // Will be calculated
        url: article.url,
        author: article.author
      }));
    } catch (error) {
      console.error('NewsAPI error:', error);
      return [];
    }
  }

  private async fetchBenzingaNews(symbol: string, timeframe: string): Promise<NewsArticle[]> {
    try {
      const response = await axios.get(`https://api.benzinga.com/api/v2/news`, {
        params: {
          token: API_KEYS.benzinga,
          tickers: symbol,
          pageSize: 50,
          displayOutput: 'full'
        }
      });

      return response.data.map((article: any) => ({
        title: article.title,
        content: article.body,
        source: 'Benzinga',
        publishedAt: article.created,
        sentiment: 0,
        relevanceScore: 0,
        url: article.url
      }));
    } catch (error) {
      console.error('Benzinga API error:', error);
      return [];
    }
  }

  private async fetchTwitterSentiment(symbol: string): Promise<SocialMediaPost[]> {
    try {
      const response = await axios.get('https://api.twitter.com/2/tweets/search/recent', {
        headers: {
          'Authorization': `Bearer ${API_KEYS.twitterBearer}`
        },
        params: {
          query: `$${symbol} -is:retweet lang:en`,
          'tweet.fields': 'author_id,created_at,public_metrics,context_annotations',
          'user.fields': 'public_metrics,verified',
          expansions: 'author_id',
          max_results: 100
        }
      });

      return response.data.data?.map((tweet: any) => ({
        platform: 'twitter' as const,
        content: tweet.text,
        author: tweet.author_id,
        timestamp: tweet.created_at,
        engagement: {
          likes: tweet.public_metrics.like_count,
          shares: tweet.public_metrics.retweet_count,
          comments: tweet.public_metrics.reply_count
        },
        sentiment: 0, // Will be calculated
        influence_score: 0 // Will be calculated
      })) || [];
    } catch (error) {
      console.error('Twitter API error:', error);
      return [];
    }
  }

  private async fetchRedditSentiment(symbol: string): Promise<SocialMediaPost[]> {
    try {
      const subreddits = ['wallstreetbets', 'investing', 'stocks', 'SecurityAnalysis'];
      const posts: SocialMediaPost[] = [];

      for (const subreddit of subreddits) {
        const response = await axios.get(`https://www.reddit.com/r/${subreddit}/search.json`, {
          params: {
            q: symbol,
            sort: 'new',
            limit: 25,
            t: 'day'
          }
        });

        const subredditPosts = response.data.data.children.map((post: any) => ({
          platform: 'reddit' as const,
          content: post.data.title + ' ' + (post.data.selftext || ''),
          author: post.data.author,
          timestamp: new Date(post.data.created_utc * 1000).toISOString(),
          engagement: {
            likes: post.data.ups,
            shares: 0,
            comments: post.data.num_comments
          },
          sentiment: 0,
          influence_score: 0
        }));

        posts.push(...subredditPosts);
      }

      return posts;
    } catch (error) {
      console.error('Reddit API error:', error);
      return [];
    }
  }

  private async fetchStockTwitsSentiment(symbol: string): Promise<SocialMediaPost[]> {
    try {
      const response = await axios.get(`https://api.stocktwits.com/api/2/streams/symbol/${symbol}.json`);

      return response.data.messages?.map((message: any) => ({
        platform: 'stocktwits' as const,
        content: message.body,
        author: message.user.username,
        timestamp: message.created_at,
        engagement: {
          likes: message.likes?.total || 0,
          shares: message.reshares?.total || 0,
          comments: 0
        },
        sentiment: message.entities?.sentiment?.basic === 'Bullish' ? 1 : 
                  message.entities?.sentiment?.basic === 'Bearish' ? -1 : 0,
        influence_score: message.user.followers || 0
      })) || [];
    } catch (error) {
      console.error('StockTwits API error:', error);
      return [];
    }
  }

  private calculateNewsSentiment(newsData: NewsArticle[]): number {
    if (newsData.length === 0) return 0;

    // Use multiple sentiment analysis models
    const sentiments = newsData.map(article => {
      // Combine title and content sentiment
      const titleSentiment = this.analyzeSentimentWithHuggingFace(article.title);
      const contentSentiment = this.analyzeSentimentWithHuggingFace(article.content);
      
      // Weight by recency and source credibility
      const recencyWeight = this.calculateRecencyWeight(article.publishedAt);
      const credibilityWeight = this.getSourceCredibility(article.source);
      
      return (titleSentiment * 0.3 + contentSentiment * 0.7) * recencyWeight * credibilityWeight;
    });

    return sentiments.reduce((sum, sentiment) => sum + sentiment, 0) / sentiments.length;
  }

  private calculateSocialSentiment(socialData: SocialMediaPost[]): number {
    if (socialData.length === 0) return 0;

    const weightedSentiments = socialData.map(post => {
      const engagementWeight = this.calculateEngagementWeight(post.engagement);
      const influenceWeight = Math.min(post.influence_score / 10000, 1); // Normalize influence
      
      return post.sentiment * engagementWeight * influenceWeight;
    });

    return weightedSentiments.reduce((sum, sentiment) => sum + sentiment, 0) / weightedSentiments.length;
  }

  private async analyzeSentimentWithHuggingFace(text: string): Promise<number> {
    try {
      const response = await axios.post(
        'https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest',
        { inputs: text },
        {
          headers: {
            'Authorization': `Bearer ${API_KEYS.huggingFace}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data[0];
      const positive = result.find((r: any) => r.label === 'LABEL_2')?.score || 0;
      const negative = result.find((r: any) => r.label === 'LABEL_0')?.score || 0;
      
      return positive - negative; // Range: -1 to 1
    } catch (error) {
      console.error('HuggingFace sentiment analysis error:', error);
      return 0;
    }
  }

  // Additional helper methods...
  private getCompanyName(symbol: string): string {
    const companyMap: { [key: string]: string } = {
      'AAPL': 'Apple Inc',
      'MSFT': 'Microsoft Corporation',
      'GOOGL': 'Alphabet Google',
      'AMZN': 'Amazon',
      'TSLA': 'Tesla',
      // Add more mappings
    };
    return companyMap[symbol] || symbol;
  }

  private getTimeframeDate(timeframe: string): string {
    const now = new Date();
    switch (timeframe) {
      case '1h': return new Date(now.getTime() - 60 * 60 * 1000).toISOString();
      case '6h': return new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();
      case '24h': return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      case '7d': return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      default: return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    }
  }

  private deduplicateNews(articles: NewsArticle[]): NewsArticle[] {
    const seen = new Set<string>();
    return articles.filter(article => {
      const key = article.title.toLowerCase().substring(0, 50);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private async rankNewsByRelevance(articles: NewsArticle[], symbol: string): Promise<NewsArticle[]> {
    // Implement relevance scoring based on:
    // - Symbol/company name mentions
    // - Financial keywords
    // - Source credibility
    // - Recency
    return articles.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  private rankPostsByInfluence(posts: SocialMediaPost[]): SocialMediaPost[] {
    return posts.sort((a, b) => b.influence_score - a.influence_score);
  }

  private mapImpactLevel(importance: string | number): 'low' | 'medium' | 'high' {
    if (typeof importance === 'number') {
      return importance >= 3 ? 'high' : importance >= 2 ? 'medium' : 'low';
    }
    return 'medium';
  }

  private calculateRecencyWeight(publishedAt: string): number {
    const now = new Date().getTime();
    const published = new Date(publishedAt).getTime();
    const hoursAgo = (now - published) / (1000 * 60 * 60);
    
    // Exponential decay: more recent = higher weight
    return Math.exp(-hoursAgo / 24); // Decay over 24 hours
  }

  private getSourceCredibility(source: string): number {
    const credibilityMap: { [key: string]: number } = {
      'Reuters': 1.0,
      'Bloomberg': 1.0,
      'Wall Street Journal': 1.0,
      'Financial Times': 1.0,
      'Benzinga': 0.9,
      'MarketWatch': 0.8,
      'Yahoo Finance': 0.7,
      'CNBC': 0.8,
      // Add more sources
    };
    return credibilityMap[source] || 0.5;
  }

  private calculateEngagementWeight(engagement: { likes: number; shares: number; comments: number }): number {
    const totalEngagement = engagement.likes + engagement.shares * 2 + engagement.comments * 1.5;
    return Math.min(totalEngagement / 1000, 1); // Normalize to 0-1
  }

  // Placeholder methods for additional functionality
  private async fetchSatelliteData(symbol: string): Promise<any> { return {}; }
  private async fetchWebTrafficData(symbol: string): Promise<any> { return {}; }
  private async fetchJobPostingsData(symbol: string): Promise<any> { return {}; }
  private calculateEconomicSentiment(events: EconomicEvent[]): number { return 0; }
  private calculateAlternativeSentiment(data: AlternativeData): number { return 0; }
  private async calculateTechnicalSentiment(symbol: string): Promise<number> { return 0; }
  private calculateConfidence(news: NewsArticle[], social: SocialMediaPost[], events: EconomicEvent[]): number { return 0.8; }
  private identifyRiskFactors(news: NewsArticle[], events: EconomicEvent[]): string[] { return []; }
  private identifyCatalysts(news: NewsArticle[], social: SocialMediaPost[]): string[] { return []; }
  private async fetchMarketWatchNews(symbol: string, timeframe: string): Promise<NewsArticle[]> { return []; }
  private async fetchReutersNews(symbol: string, timeframe: string): Promise<NewsArticle[]> { return []; }
}

export default EnhancedSentimentAnalyzer;
