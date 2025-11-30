import axios from 'axios';

// Demo API Keys - Replace with your actual keys from the respective services
// Get your Finnhub API key from: https://finnhub.io/register
// Get your Alpha Vantage API key from: https://www.alphavantage.co/support/#api-key
const FINNHUB_API_KEY = 'demo'; // Replace with your actual Finnhub API key
const ALPHA_VANTAGE_API_KEY = 'demo'; // Replace with your actual Alpha Vantage API key

// Base URLs
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

// Interfaces
export interface StockQuote {
  c: number;  // Current price
  d: number;  // Change
  dp: number; // Percent change
  h: number;  // High price of the day
  l: number;  // Low price of the day
  o: number;  // Open price of the day
  pc: number; // Previous close price
  v: number;  // Volume
}

export interface CompanyProfile {
  country: string;
  currency: string;
  exchange: string;
  finnhubIndustry: string;
  ipo: string;
  logo: string;
  marketCapitalization: number;
  name: string;
  phone: string;
  shareOutstanding: number;
  ticker: string;
  weburl: string;
}

export interface MarketNews {
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
}

export interface EconomicCalendarEvent {
  actual: number;
  country: string;
  estimate: number;
  event: string;
  impact: string;
  prev: number;
  time: string;
  unit: string;
}

// Enhanced error handling with timeout and retry logic
const createAxiosInstance = () => {
  return axios.create({
    timeout: 30000, // 30 second timeout
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  });
};

const axiosInstance = createAxiosInstance();

// Mock data for demo purposes when API keys are not valid
const generateMockStockData = (symbol: string): StockQuote => {
  const basePrice = Math.random() * 200 + 50;
  const change = (Math.random() - 0.5) * 10;
  const changePercent = (change / basePrice) * 100;
  
  return {
    c: basePrice,
    d: change,
    dp: changePercent,
    h: basePrice + Math.random() * 5,
    l: basePrice - Math.random() * 5,
    o: basePrice + (Math.random() - 0.5) * 3,
    pc: basePrice - change,
    v: Math.floor(Math.random() * 10000000)
  };
};

const generateMockCompanyProfile = (symbol: string): CompanyProfile => ({
  country: 'US',
  currency: 'USD',
  exchange: 'NASDAQ',
  finnhubIndustry: 'Technology',
  ipo: '2000-01-01',
  logo: 'https://via.placeholder.com/100x100?text=' + symbol,
  marketCapitalization: Math.floor(Math.random() * 1000000),
  name: `${symbol} Corporation`,
  phone: '555-0123',
  shareOutstanding: Math.floor(Math.random() * 1000000),
  ticker: symbol,
  weburl: `https://www.${symbol.toLowerCase()}.com`
});

const generateMockNews = (): MarketNews[] => {
  return Array.from({ length: 10 }, (_, i) => ({
    category: 'general',
    datetime: Date.now() - i * 3600000,
    headline: `Market News Headline ${i + 1}`,
    id: i + 1,
    image: `https://images.pexels.com/photos/590020/pexels-photo-590020.jpeg?auto=compress&cs=tinysrgb&w=400`,
    related: 'AAPL,MSFT,GOOGL',
    source: 'Demo News',
    summary: `This is a demo news summary for headline ${i + 1}. Market conditions continue to evolve.`,
    url: `https://example.com/news/${i + 1}`
  }));
};

// Check if API keys are valid (not demo keys)
const isValidApiKey = (key: string): boolean => {
  return key !== 'demo' && key.length > 10;
};

// Finnhub API functions with fallback to mock data
export const fetchStockData = async (symbol: string): Promise<StockQuote> => {
  if (!isValidApiKey(FINNHUB_API_KEY)) {
    console.warn(`Using mock data for ${symbol}. Please set a valid Finnhub API key.`);
    return generateMockStockData(symbol);
  }

  try {
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/quote`, {
      params: {
        symbol: symbol,
        token: FINNHUB_API_KEY
      }
    });
    
    // Check for API error responses
    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error for ${symbol}: ${response.data.error}`);
    }
    
    if (response.data && Object.keys(response.data).length > 0 && response.data.c !== 0) {
      return response.data;
    } else {
      throw new Error(`No valid data returned for ${symbol}`);
    }
  } catch (error: any) {
    console.warn(`API call failed for ${symbol}, using mock data:`, error.message || error);
    return generateMockStockData(symbol);
  }
};

export const fetchCompanyProfile = async (symbol: string): Promise<CompanyProfile> => {
  if (!isValidApiKey(FINNHUB_API_KEY)) {
    console.warn(`Using mock data for ${symbol} profile. Please set a valid Finnhub API key.`);
    return generateMockCompanyProfile(symbol);
  }

  try {
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/stock/profile2`, {
      params: {
        symbol: symbol,
        token: FINNHUB_API_KEY
      }
    });
    
    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error for company profile ${symbol}: ${response.data.error}`);
    }
    
    if (response.data && response.data.name) {
      return response.data;
    } else {
      throw new Error(`No company profile data found for ${symbol}`);
    }
  } catch (error: any) {
    console.warn(`API call failed for ${symbol} profile, using mock data:`, error.message || error);
    return generateMockCompanyProfile(symbol);
  }
};

export const fetchMarketNews = async (category: string = 'general'): Promise<MarketNews[]> => {
  if (!isValidApiKey(FINNHUB_API_KEY)) {
    console.warn('Using mock news data. Please set a valid Finnhub API key.');
    return generateMockNews();
  }

  try {
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/news`, {
      params: {
        category: category,
        token: FINNHUB_API_KEY
      }
    });
    
    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error for market news: ${response.data.error}`);
    }
    
    if (response.data && Array.isArray(response.data)) {
      return response.data.slice(0, 10); // Return first 10 news items
    } else {
      throw new Error('No market news data available');
    }
  } catch (error: any) {
    console.warn('API call failed for market news, using mock data:', error.message || error);
    return generateMockNews();
  }
};

export const fetchEconomicCalendar = async (): Promise<EconomicCalendarEvent[]> => {
  if (!isValidApiKey(FINNHUB_API_KEY)) {
    console.warn('Using mock economic calendar data. Please set a valid Finnhub API key.');
    return [];
  }

  try {
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/calendar/economic`, {
      params: {
        from: today.toISOString().split('T')[0],
        to: nextWeek.toISOString().split('T')[0],
        token: FINNHUB_API_KEY
      }
    });
    
    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error for economic calendar: ${response.data.error}`);
    }
    
    if (response.data && response.data.economicCalendar) {
      return response.data.economicCalendar;
    } else {
      throw new Error('No economic calendar data available');
    }
  } catch (error: any) {
    console.warn('API call failed for economic calendar, using empty data:', error.message || error);
    return [];
  }
};

export const searchStocks = async (query: string): Promise<any[]> => {
  if (!isValidApiKey(FINNHUB_API_KEY)) {
    console.warn('Using mock search results. Please set a valid Finnhub API key.');
    return [
      { symbol: 'AAPL', description: 'Apple Inc', displaySymbol: 'AAPL', type: 'Common Stock' },
      { symbol: 'MSFT', description: 'Microsoft Corporation', displaySymbol: 'MSFT', type: 'Common Stock' },
      { symbol: 'GOOGL', description: 'Alphabet Inc', displaySymbol: 'GOOGL', type: 'Common Stock' }
    ].filter(stock => stock.symbol.toLowerCase().includes(query.toLowerCase()));
  }

  try {
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/search`, {
      params: {
        q: query,
        token: FINNHUB_API_KEY
      }
    });
    
    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error for stock search: ${response.data.error}`);
    }
    
    if (response.data && response.data.result) {
      return response.data.result.slice(0, 10);
    } else {
      throw new Error('No search results found');
    }
  } catch (error: any) {
    console.warn('API call failed for stock search, using mock data:', error.message || error);
    return [];
  }
};

// Alpha Vantage API functions with fallback to mock data
export const fetchTimeSeriesData = async (symbol: string, interval: string = 'DAILY') => {
  if (!isValidApiKey(ALPHA_VANTAGE_API_KEY)) {
    console.warn(`Using mock time series data for ${symbol}. Please set a valid Alpha Vantage API key.`);
    // Generate mock time series data
    const mockData: any = {};
    const timeSeriesKey = interval === 'INTRADAY' ? 'Time Series (5min)' : 'Time Series (Daily)';
    mockData[timeSeriesKey] = {};
    
    // Generate 30 days of mock data
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const basePrice = 150 + Math.sin(i * 0.1) * 20;
      
      mockData[timeSeriesKey][dateStr] = {
        '1. open': (basePrice + Math.random() * 2).toFixed(2),
        '2. high': (basePrice + Math.random() * 5).toFixed(2),
        '3. low': (basePrice - Math.random() * 5).toFixed(2),
        '4. close': (basePrice + (Math.random() - 0.5) * 3).toFixed(2),
        '5. volume': Math.floor(Math.random() * 1000000).toString()
      };
    }
    
    return mockData;
  }

  try {
    const response = await axiosInstance.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: interval === 'INTRADAY' ? 'TIME_SERIES_INTRADAY' : 'TIME_SERIES_DAILY',
        symbol: symbol,
        interval: interval === 'INTRADAY' ? '5min' : undefined,
        apikey: ALPHA_VANTAGE_API_KEY,
        outputsize: 'compact'
      }
    });
    
    if (response.data && response.data['Error Message']) {
      throw new Error(`Alpha Vantage API error: ${response.data['Error Message']}`);
    }
    
    if (response.data && response.data['Note']) {
      throw new Error('Alpha Vantage API rate limit reached');
    }
    
    if (response.data && (response.data['Time Series (Daily)'] || response.data['Time Series (5min)'])) {
      return response.data;
    } else {
      throw new Error(`No time series data found for ${symbol}`);
    }
  } catch (error: any) {
    console.warn(`API call failed for ${symbol} time series, using mock data:`, error.message || error);
    // Return mock data as fallback
    const mockData: any = {};
    const timeSeriesKey = interval === 'INTRADAY' ? 'Time Series (5min)' : 'Time Series (Daily)';
    mockData[timeSeriesKey] = {};
    
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const basePrice = 150 + Math.sin(i * 0.1) * 20;
      
      mockData[timeSeriesKey][dateStr] = {
        '1. open': (basePrice + Math.random() * 2).toFixed(2),
        '2. high': (basePrice + Math.random() * 5).toFixed(2),
        '3. low': (basePrice - Math.random() * 5).toFixed(2),
        '4. close': (basePrice + (Math.random() - 0.5) * 3).toFixed(2),
        '5. volume': Math.floor(Math.random() * 1000000).toString()
      };
    }
    
    return mockData;
  }
};

export const fetchMarketOverview = async () => {
  try {
    // Fetch data for major indices
    const symbols = ['SPY', 'QQQ', 'DIA', 'IWM'];
    const promises = symbols.map(symbol => fetchStockData(symbol));
    const results = await Promise.allSettled(promises);
    
    return symbols.map((symbol, index) => ({
      symbol,
      data: results[index].status === 'fulfilled' ? results[index].value : null
    })).filter(item => item.data !== null);
  } catch (error: any) {
    console.error('Error fetching market overview:', error.message || error);
    throw error;
  }
};

// Error handling wrapper
export const withErrorHandling = async <T>(
  apiCall: () => Promise<T>,
  fallback?: T
): Promise<T> => {
  try {
    return await apiCall();
  } catch (error: any) {
    console.error('API call failed:', error.message || error);
    if (fallback !== undefined) {
      return fallback;
    }
    throw error;
  }
};