// Real-time Sentiment WebSocket Service
import NewsAndSentimentAPI, { SentimentData } from './newsAndSentimentAPI';

export interface RealTimeSentimentUpdate {
  symbol: string;
  timestamp: string;
  sentimentChange: number;
  newsCount: number;
  socialCount: number;
  alertLevel: 'low' | 'medium' | 'high' | 'critical';
  triggers: string[];
}

export interface SentimentAlert {
  id: string;
  symbol: string;
  type: 'sentiment_spike' | 'sentiment_drop' | 'volume_surge' | 'breaking_news';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: string;
  data: any;
}

class RealTimeSentimentService {
  private ws: WebSocket | null = null;
  private newsAPI: NewsAndSentimentAPI;
  private subscribers: Map<string, ((data: any) => void)[]> = new Map();
  private sentimentCache: Map<string, SentimentData> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private updateInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.newsAPI = new NewsAndSentimentAPI();
    this.initializeWebSocket();
    this.startPeriodicUpdates();
  }

  // Initialize WebSocket connection
  private initializeWebSocket() {
    try {
      // Connect to your backend WebSocket
      this.ws = new WebSocket('ws://localhost:5000');
      
      this.ws.onopen = () => {
        console.log('✅ Real-time sentiment WebSocket connected');
        this.reconnectAttempts = 0;
        
        // Subscribe to sentiment updates
        this.send({
          type: 'subscribe',
          channel: 'sentiment_updates',
          params: { symbols: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA'] }
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWebSocketMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('❌ Sentiment WebSocket disconnected');
        this.handleReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
      this.handleReconnect();
    }
  }

  // Handle WebSocket reconnection
  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.initializeWebSocket();
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('Max reconnection attempts reached. Switching to polling mode.');
      this.startPollingMode();
    }
  }

  // Handle incoming WebSocket messages
  private handleWebSocketMessage(data: any) {
    switch (data.type) {
      case 'sentiment_update':
        this.handleSentimentUpdate(data);
        break;
      case 'sentiment_alert':
        this.handleSentimentAlert(data);
        break;
      case 'news_update':
        this.handleNewsUpdate(data);
        break;
      case 'social_update':
        this.handleSocialUpdate(data);
        break;
      default:
        console.log('Unknown message type:', data.type);
    }
  }

  // Handle sentiment updates
  private handleSentimentUpdate(data: any) {
    const { symbol, sentimentData } = data;
    
    // Cache the new sentiment data
    this.sentimentCache.set(symbol, sentimentData);
    
    // Calculate sentiment change
    const previousSentiment = this.sentimentCache.get(symbol);
    const sentimentChange = previousSentiment 
      ? sentimentData.overallSentiment.score - previousSentiment.overallSentiment.score
      : 0;

    // Create real-time update
    const update: RealTimeSentimentUpdate = {
      symbol,
      timestamp: new Date().toISOString(),
      sentimentChange,
      newsCount: sentimentData.breakdown.news.totalArticles,
      socialCount: sentimentData.breakdown.social.totalPosts,
      alertLevel: this.calculateAlertLevel(sentimentChange, sentimentData),
      triggers: this.identifyTriggers(sentimentData)
    };

    // Notify subscribers
    this.notifySubscribers('sentiment_update', { symbol, update, sentimentData });
  }

  // Handle sentiment alerts
  private handleSentimentAlert(data: any) {
    const alert: SentimentAlert = {
      id: data.id || Date.now().toString(),
      symbol: data.symbol,
      type: data.alertType,
      severity: data.severity,
      message: data.message,
      timestamp: data.timestamp || new Date().toISOString(),
      data: data.alertData
    };

    this.notifySubscribers('sentiment_alert', alert);
  }

  // Handle news updates
  private handleNewsUpdate(data: any) {
    this.notifySubscribers('news_update', data);
  }

  // Handle social media updates
  private handleSocialUpdate(data: any) {
    this.notifySubscribers('social_update', data);
  }

  // Start periodic updates (fallback when WebSocket is not available)
  private startPeriodicUpdates() {
    this.updateInterval = setInterval(async () => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        // Fetch updates for tracked symbols
        const symbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA'];
        
        for (const symbol of symbols) {
          try {
            const sentimentData = await this.newsAPI.getComprehensiveSentiment(symbol);
            this.handleSentimentUpdate({ symbol, sentimentData });
          } catch (error) {
            console.error(`Error fetching sentiment for ${symbol}:`, error);
          }
        }
      }
    }, 30000); // Update every 30 seconds
  }

  // Start polling mode (when WebSocket fails)
  private startPollingMode() {
    console.log('🔄 Starting polling mode for sentiment updates');
    
    setInterval(async () => {
      const symbols = Array.from(this.subscribers.keys());
      
      for (const symbol of symbols) {
        try {
          const sentimentData = await this.newsAPI.getComprehensiveSentiment(symbol);
          this.handleSentimentUpdate({ symbol, sentimentData });
        } catch (error) {
          console.error(`Polling error for ${symbol}:`, error);
        }
      }
    }, 60000); // Poll every minute
  }

  // Calculate alert level based on sentiment change
  private calculateAlertLevel(sentimentChange: number, sentimentData: SentimentData): 'low' | 'medium' | 'high' | 'critical' {
    const absChange = Math.abs(sentimentChange);
    const volatility = sentimentData.volatility;
    
    if (absChange > 0.5 || volatility > 0.8) return 'critical';
    if (absChange > 0.3 || volatility > 0.6) return 'high';
    if (absChange > 0.1 || volatility > 0.4) return 'medium';
    return 'low';
  }

  // Identify sentiment triggers
  private identifyTriggers(sentimentData: SentimentData): string[] {
    const triggers: string[] = [];
    
    if (sentimentData.breakdown.news.totalArticles > 20) {
      triggers.push('High news volume');
    }
    
    if (sentimentData.breakdown.social.totalPosts > 100) {
      triggers.push('High social media activity');
    }
    
    if (Math.abs(sentimentData.momentum) > 0.3) {
      triggers.push('Strong sentiment momentum');
    }
    
    if (sentimentData.volatility > 0.6) {
      triggers.push('High sentiment volatility');
    }
    
    return triggers;
  }

  // Send message via WebSocket
  private send(message: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  // Subscribe to sentiment updates for a symbol
  public subscribe(symbol: string, callback: (data: any) => void) {
    if (!this.subscribers.has(symbol)) {
      this.subscribers.set(symbol, []);
    }
    
    this.subscribers.get(symbol)!.push(callback);
    
    // Subscribe via WebSocket if connected
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({
        type: 'subscribe',
        channel: 'sentiment_updates',
        params: { symbols: [symbol] }
      });
    }
    
    // Fetch initial data
    this.fetchInitialSentiment(symbol);
  }

  // Unsubscribe from sentiment updates
  public unsubscribe(symbol: string, callback: (data: any) => void) {
    const callbacks = this.subscribers.get(symbol);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
      
      if (callbacks.length === 0) {
        this.subscribers.delete(symbol);
        
        // Unsubscribe via WebSocket
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.send({
            type: 'unsubscribe',
            channel: 'sentiment_updates',
            params: { symbols: [symbol] }
          });
        }
      }
    }
  }

  // Subscribe to alerts
  public subscribeToAlerts(callback: (alert: SentimentAlert) => void) {
    this.subscribe('alerts', callback);
  }

  // Fetch initial sentiment data
  private async fetchInitialSentiment(symbol: string) {
    try {
      const sentimentData = await this.newsAPI.getComprehensiveSentiment(symbol);
      this.sentimentCache.set(symbol, sentimentData);
      
      this.notifySubscribers('sentiment_update', {
        symbol,
        update: {
          symbol,
          timestamp: new Date().toISOString(),
          sentimentChange: 0,
          newsCount: sentimentData.breakdown.news.totalArticles,
          socialCount: sentimentData.breakdown.social.totalPosts,
          alertLevel: 'low' as const,
          triggers: []
        },
        sentimentData
      });
    } catch (error) {
      console.error(`Error fetching initial sentiment for ${symbol}:`, error);
    }
  }

  // Notify subscribers
  private notifySubscribers(type: string, data: any) {
    if (type === 'sentiment_alert') {
      // Notify alert subscribers
      const alertCallbacks = this.subscribers.get('alerts');
      if (alertCallbacks) {
        alertCallbacks.forEach(callback => callback(data));
      }
    } else {
      // Notify symbol-specific subscribers
      const symbol = data.symbol;
      const callbacks = this.subscribers.get(symbol);
      if (callbacks) {
        callbacks.forEach(callback => callback({ type, data }));
      }
    }
  }

  // Get cached sentiment data
  public getCachedSentiment(symbol: string): SentimentData | null {
    return this.sentimentCache.get(symbol) || null;
  }

  // Force refresh sentiment data
  public async refreshSentiment(symbol: string): Promise<SentimentData> {
    const sentimentData = await this.newsAPI.getComprehensiveSentiment(symbol);
    this.sentimentCache.set(symbol, sentimentData);
    return sentimentData;
  }

  // Get real-time sentiment summary for multiple symbols
  public getSentimentSummary(symbols: string[]): {
    symbol: string;
    sentiment: number;
    change: number;
    alertLevel: string;
  }[] {
    return symbols.map(symbol => {
      const cached = this.sentimentCache.get(symbol);
      return {
        symbol,
        sentiment: cached?.overallSentiment.score || 0,
        change: 0, // Would need historical data for real change calculation
        alertLevel: cached ? this.calculateAlertLevel(0, cached) : 'low'
      };
    });
  }

  // Cleanup
  public disconnect() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    
    if (this.ws) {
      this.ws.close();
    }
    
    this.subscribers.clear();
    this.sentimentCache.clear();
  }
}

// Export singleton instance
export const realTimeSentimentService = new RealTimeSentimentService();
export default RealTimeSentimentService;
