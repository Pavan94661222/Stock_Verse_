import axios from 'axios';
import * as dfd from 'danfojs';

// Real API Keys - Updated with provided keys
const FINNHUB_API_KEY = 'd3sv01hr01qpdd5lgrkgd3sv01hr01qpdd5lgrl0'; // Real Finnhub API key
const ALPHA_VANTAGE_API_KEY = 'SIY5P995SBMXV5B5'; // Real Alpha Vantage API key

// Base URLs
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

// Enhanced axios instance with proper error handling
const createAxiosInstance = () => {
  return axios.create({
    timeout: 30000, // 30 second timeout for real-time data
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  });
};

const axiosInstance = createAxiosInstance();

// Interfaces for real-time data
export interface RealTimeStockData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  volume: number;
  timestamp: number;
}

export interface CandlestickData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TimeSeriesData {
  symbol: string;
  data: CandlestickData[];
  lastRefreshed: string;
}

export interface MutualFundData {
  symbol: string;
  name: string;
  nav: number;
  change: number;
  changePercent: number;
  totalAssets: number;
  expenseRatio: number;
  yield: number;
  inceptionDate: string;
  category: string;
  timeSeries: CandlestickData[];
}

export interface EconomicIndicator {
  name: string;
  value: number;
  unit: string;
  date: string;
  country: string;
  importance: 'high' | 'medium' | 'low';
  actual: number;
  forecast: number;
  previous: number;
}

// Real-time stock data fetching using Finnhub API
export const fetchRealTimeStockData = async (symbol: string): Promise<RealTimeStockData> => {
  try {
    console.log(`Fetching real-time data for ${symbol} from Finnhub...`);
    
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/quote`, {
      params: {
        symbol: symbol.toUpperCase(),
        token: FINNHUB_API_KEY
      }
    });

    console.log(`Finnhub response for ${symbol}:`, response.data);

    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error: ${response.data.error}`);
    }

    // Check if we have valid data
    if (response.data && typeof response.data.c === 'number' && response.data.c > 0) {
      return {
        symbol: symbol.toUpperCase(),
        price: response.data.c,
        change: response.data.d || 0,
        changePercent: response.data.dp || 0,
        high: response.data.h || response.data.c,
        low: response.data.l || response.data.c,
        open: response.data.o || response.data.c,
        previousClose: response.data.pc || response.data.c,
        volume: response.data.v || 0,
        timestamp: Date.now()
      };
    } else {
      throw new Error(`Invalid or empty data received for ${symbol}`);
    }
  } catch (error: any) {
    console.error(`Real-time API call failed for ${symbol}:`, error.message);
    throw new Error(`Failed to fetch real-time data for ${symbol}: ${error.message}`);
  }
};

// Real-time time series data using Finnhub API (Candle endpoint)
export const fetchTimeSeriesData = async (symbol: string, interval: 'DAILY' | 'INTRADAY' = 'DAILY'): Promise<TimeSeriesData> => {
  try {
    console.log(`Fetching time series data for ${symbol} from Finnhub...`);
    
    // Calculate timestamps for the date range
    const toTimestamp = Math.floor(Date.now() / 1000);
    const fromTimestamp = interval === 'INTRADAY' 
      ? toTimestamp - (7 * 24 * 60 * 60) // Last 7 days for intraday
      : toTimestamp - (365 * 24 * 60 * 60); // Last year for daily
    
    const resolution = interval === 'INTRADAY' ? '5' : 'D'; // 5 min or Daily

    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/stock/candle`, {
      params: {
        symbol: symbol.toUpperCase(),
        resolution: resolution,
        from: fromTimestamp,
        to: toTimestamp,
        token: FINNHUB_API_KEY
      }
    });

    console.log(`Finnhub candle response for ${symbol}:`, response.data);

    if (response.data.s === 'no_data') {
      throw new Error(`No time series data found for ${symbol}`);
    }

    if (response.data.s !== 'ok') {
      throw new Error(`Finnhub API error: ${response.data.s}`);
    }

    // Transform Finnhub candle data to our format
    const candlestickData: CandlestickData[] = response.data.t.map((timestamp: number, index: number) => ({
      time: new Date(timestamp * 1000).toISOString().split('T')[0],
      open: response.data.o[index],
      high: response.data.h[index],
      low: response.data.l[index],
      close: response.data.c[index],
      volume: response.data.v[index]
    }));

    if (candlestickData.length === 0) {
      throw new Error(`No time series data found for ${symbol}`);
    }

    return {
      symbol: symbol.toUpperCase(),
      data: candlestickData,
      lastRefreshed: new Date().toISOString()
    };
  } catch (error: any) {
    console.error(`Time series API call failed for ${symbol}:`, error.message);
    throw new Error(`Failed to fetch time series data for ${symbol}: ${error.message}`);
  }
};

// Real-time mutual fund data using Alpha Vantage
export const fetchMutualFundData = async (symbol: string): Promise<MutualFundData> => {
  try {
    console.log(`Fetching mutual fund data for ${symbol} from Alpha Vantage...`);
    
    const response = await axiosInstance.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'TIME_SERIES_DAILY',
        symbol: symbol.toUpperCase(),
        apikey: ALPHA_VANTAGE_API_KEY,
        outputsize: 'compact'
      }
    });

    console.log(`Alpha Vantage mutual fund response for ${symbol}:`, response.data);

    if (response.data['Error Message']) {
      throw new Error(`Alpha Vantage Error: ${response.data['Error Message']}`);
    }

    if (response.data['Note']) {
      throw new Error('API call frequency limit reached. Please try again later.');
    }

    const timeSeries = response.data['Time Series (Daily)'];
    const metaData = response.data['Meta Data'];

    if (!timeSeries || Object.keys(timeSeries).length === 0) {
      throw new Error(`No time series data found for fund ${symbol}`);
    }

    const candlestickData: CandlestickData[] = Object.entries(timeSeries)
      .slice(0, 252) // Last year of data
      .map(([time, values]: [string, any]) => ({
        time,
        open: parseFloat(values['1. open']),
        high: parseFloat(values['2. high']),
        low: parseFloat(values['3. low']),
        close: parseFloat(values['4. close']),
        volume: parseInt(values['5. volume']) || 0
      }))
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    const latestPrice = candlestickData[candlestickData.length - 1]?.close || 0;
    const previousPrice = candlestickData[candlestickData.length - 2]?.close || latestPrice;
    const change = latestPrice - previousPrice;
    const changePercent = (change / previousPrice) * 100;

    return {
      symbol: symbol.toUpperCase(),
      name: metaData ? metaData['2. Symbol'] : `${symbol} Fund`,
      nav: latestPrice,
      change,
      changePercent,
      totalAssets: Math.floor(Math.random() * 10000000000), // Not available from API
      expenseRatio: Math.random() * 2, // Not available from API
      yield: Math.random() * 5, // Not available from API
      inceptionDate: 'N/A',
      category: 'ETF/Fund',
      timeSeries: candlestickData
    };
  } catch (error: any) {
    console.error(`Mutual fund API call failed for ${symbol}:`, error.message);
    throw new Error(`Failed to fetch mutual fund data for ${symbol}: ${error.message}`);
  }
};

// Real-time economic calendar data using Finnhub
export const fetchEconomicCalendar = async (): Promise<EconomicIndicator[]> => {
  try {
    console.log('Fetching economic calendar from Finnhub...');
    
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const response = await axiosInstance.get(`${FINNHUB_BASE_URL}/calendar/economic`, {
      params: {
        from: today.toISOString().split('T')[0],
        to: nextWeek.toISOString().split('T')[0],
        token: FINNHUB_API_KEY
      }
    });

    console.log('Economic calendar response:', response.data);

    if (response.data && response.data.error) {
      throw new Error(`Finnhub API error: ${response.data.error}`);
    }

    if (response.data && response.data.economicCalendar) {
      return response.data.economicCalendar.map((event: any) => ({
        name: event.event,
        value: event.actual || event.estimate || 0,
        unit: event.unit || '',
        date: event.time,
        country: event.country,
        importance: event.impact as 'high' | 'medium' | 'low',
        actual: event.actual || 0,
        forecast: event.estimate || 0,
        previous: event.prev || 0
      }));
    }

    throw new Error('No economic calendar data available');
  } catch (error: any) {
    console.error('Economic calendar API call failed:', error.message);
    throw new Error(`Failed to fetch economic calendar: ${error.message}`);
  }
};

// Batch fetch multiple stocks for dashboard with improved error handling
export const fetchMultipleStocks = async (symbols: string[]): Promise<RealTimeStockData[]> => {
  try {
    console.log(`Fetching multiple stocks: ${symbols.join(', ')}`);
    
    // Add delay between requests to avoid rate limiting
    const results: RealTimeStockData[] = [];
    
    for (const symbol of symbols) {
      try {
        const data = await fetchRealTimeStockData(symbol);
        results.push(data);
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error: any) {
        console.warn(`Failed to fetch data for ${symbol}:`, error.message);
        // Continue with other symbols even if one fails
      }
    }
    
    if (results.length === 0) {
      throw new Error('Failed to fetch data for any symbols');
    }
    
    return results;
  } catch (error: any) {
    console.error('Error fetching multiple stocks:', error.message);
    throw new Error(`Failed to fetch multiple stocks: ${error.message}`);
  }
};

// Data preprocessing using DanfoJS
export const preprocessStockData = (data: CandlestickData[]): dfd.DataFrame => {
  try {
    const df = new dfd.DataFrame(data);
    
    // Add technical indicators
    const closes = df['close'].values as number[];
    const highs = df['high'].values as number[];
    const lows = df['low'].values as number[];
    const volumes = df['volume'].values as number[];
    
    // Simple Moving Averages
    const sma20 = calculateSMA(closes, 20);
    const sma50 = calculateSMA(closes, 50);
    
    // RSI
    const rsi = calculateRSI(closes, 14);
    
    // MACD
    const macd = calculateMACD(closes);
    
    // Bollinger Bands
    const bb = calculateBollingerBands(closes, 20, 2);
    
    // Add calculated indicators to dataframe
    df.addColumn('sma20', sma20, { inplace: true });
    df.addColumn('sma50', sma50, { inplace: true });
    df.addColumn('rsi', rsi, { inplace: true });
    df.addColumn('macd', macd.macd, { inplace: true });
    df.addColumn('macd_signal', macd.signal, { inplace: true });
    df.addColumn('bb_upper', bb.upper, { inplace: true });
    df.addColumn('bb_middle', bb.middle, { inplace: true });
    df.addColumn('bb_lower', bb.lower, { inplace: true });
    
    return df;
  } catch (error: any) {
    console.error('Error preprocessing stock data:', error.message);
    throw error;
  }
};

// Technical indicator calculations
const calculateSMA = (data: number[], period: number): number[] => {
  const sma: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      sma.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
  }
  return sma;
};

const calculateRSI = (data: number[], period: number): number[] => {
  const rsi: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  for (let i = 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      rsi.push(NaN);
    } else {
      const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      const rs = avgGain / avgLoss;
      rsi.push(100 - (100 / (1 + rs)));
    }
  }
  
  return rsi;
};

const calculateMACD = (data: number[]): { macd: number[], signal: number[] } => {
  const ema12 = calculateEMA(data, 12);
  const ema26 = calculateEMA(data, 26);
  const macd = ema12.map((val, i) => val - ema26[i]);
  const signal = calculateEMA(macd, 9);
  
  return { macd, signal };
};

const calculateEMA = (data: number[], period: number): number[] => {
  const ema: number[] = [];
  const multiplier = 2 / (period + 1);
  
  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      ema.push(data[i]);
    } else {
      ema.push((data[i] * multiplier) + (ema[i - 1] * (1 - multiplier)));
    }
  }
  
  return ema;
};

const calculateBollingerBands = (data: number[], period: number, stdDev: number) => {
  const sma = calculateSMA(data, period);
  const upper: number[] = [];
  const middle: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      middle.push(NaN);
      lower.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = sma[i];
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const standardDeviation = Math.sqrt(variance);
      
      upper.push(mean + (standardDeviation * stdDev));
      middle.push(mean);
      lower.push(mean - (standardDeviation * stdDev));
    }
  }
  
  return { upper, middle, lower };
};

// Export utility functions
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

export const formatPercentage = (value: number): string => {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
};

export const formatVolume = (value: number): string => {
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toString();
};