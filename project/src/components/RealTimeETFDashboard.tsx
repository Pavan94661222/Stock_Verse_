import React, { useState, useEffect } from "react";
import {
  LineChart,
  TrendingUp,
  BarChart,
  Loader2,
  RefreshCw,
  PieChart,
  Target,
  Activity,
} from "lucide-react";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

interface RealTimeETFDashboardProps {
  darkMode: boolean;
}

interface IntradayData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface WeeklyData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  adjustedClose: number;
  volume: number;
  dividendAmount: number;
}

interface MonthlyData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  adjustedClose: number;
  volume: number;
  dividendAmount: number;
}

interface FundData {
  symbol: string;
  name: string;
  nav: number;
  change: number;
  changePercent: number;
  volume: number;
  totalAssets: string;
  expenseRatio: string;
  yield: string;
  category: string;
  timeSeries: {
    date: string;
    price: number;
  }[];
  historicalData: {
    date: string;
    open: number;
    close: number;
    high: number;
    low: number;
    volume: number;
    percentChange: number;
  }[];
  intradayData: IntradayData[];
  weeklyData: WeeklyData[];
  monthlyData: MonthlyData[];
  marketStatus: string;
  topHoldings: {
    name: string;
    percentage: number;
    shares: number;
  }[];
  performance: {
    ytd: number;
    oneYear: number;
    threeYear: number;
    fiveYear: number;
  };
  riskMetrics: {
    beta: number;
    sharpeRatio: number;
    standardDeviation: number;
    maxDrawdown: number;
  };
}

const RAPIDAPI_KEY = "bf04dda054mshc542a0c6a2eb790p1ce5fajsnd50854022bba";
const RAPIDAPI_HOST = "alpha-vantage.p.rapidapi.com";
const RAPIDAPI_KEY_2 = "f42db75729msh0e9f16deb05fb74p111761jsn607eb65b8951";
const RAPIDAPI_HOST_2 = "alpha-vantage12.p.rapidapi.com";
const ALPHA_VANTAGE_API_KEY = "XV49MOTUXA0UQHB8";
const CACHE_KEY = "etf_data_cache";
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Cache helpers
const getCachedData = (symbol: string): FundData | null => {
  try {
    const cache = localStorage.getItem(CACHE_KEY);
    if (cache) {
      const allCache = JSON.parse(cache);
      const symbolCache = allCache[symbol];
      if (symbolCache && Date.now() - symbolCache.timestamp < CACHE_DURATION) {
        console.log(`📦 Using cached data for ${symbol}`);
        return symbolCache.data;
      }
    }
  } catch (error) {
    console.error("Cache read error:", error);
  }
  return null;
};

const setCachedData = (symbol: string, data: FundData) => {
  try {
    const cache = localStorage.getItem(CACHE_KEY);
    const allCache = cache ? JSON.parse(cache) : {};
    allCache[symbol] = {
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(allCache));
    console.log(`💾 Cached data for ${symbol}`);
  } catch (error) {
    console.error("Cache write error:", error);
  }
};

const fundList = [
  {
    symbol: "SPY",
    name: "SPDR S&P 500 ETF Trust",
    category: "Large Cap Blend",
  },
  { symbol: "QQQ", name: "Invesco QQQ Trust", category: "Technology" },
  {
    symbol: "VTI",
    name: "Vanguard Total Stock Market ETF",
    category: "Total Market",
  },
  {
    symbol: "EEM",
    name: "iShares MSCI Emerging Markets ETF",
    category: "Emerging Markets",
  },
  {
    symbol: "EFA",
    name: "iShares MSCI EAFE ETF",
    category: "International Developed",
  },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", category: "Large Cap Blend" },
  {
    symbol: "IVV",
    name: "iShares Core S&P 500 ETF",
    category: "Large Cap Blend",
  },
  {
    symbol: "VIG",
    name: "Vanguard Dividend Appreciation ETF",
    category: "Dividend",
  },
  {
    symbol: "AGG",
    name: "iShares Core U.S. Aggregate Bond ETF",
    category: "Bonds",
  },
  { symbol: "ARKK", name: "ARK Innovation ETF", category: "Innovation" },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", category: "Small Cap" },
  { symbol: "VUG", name: "Vanguard Growth ETF", category: "Large Cap Growth" },
  { symbol: "VTV", name: "Vanguard Value ETF", category: "Large Cap Value" },
  { symbol: "GLD", name: "SPDR Gold Shares", category: "Commodities" },
  {
    symbol: "VEA",
    name: "Vanguard FTSE Developed Markets ETF",
    category: "International",
  },
  {
    symbol: "VWO",
    name: "Vanguard FTSE Emerging Markets ETF",
    category: "Emerging Markets",
  },
  {
    symbol: "IYR",
    name: "iShares U.S. Real Estate ETF",
    category: "Real Estate",
  },
  {
    symbol: "XLF",
    name: "Financial Select Sector SPDR Fund",
    category: "Financial",
  },
  {
    symbol: "XLK",
    name: "Technology Select Sector SPDR Fund",
    category: "Technology",
  },
  { symbol: "XLE", name: "Energy Select Sector SPDR Fund", category: "Energy" },
];

// Rate limiting tracking
const rateLimitTracker = {
  lastCall: 0,
  callCount: 0,
  resetTime: Date.now() + 60000,
  isBlocked: false,
};

// Fetch with retry logic and rate limiting
const fetchWithRetry = async (endpoint: string, retries = 3): Promise<any> => {
  const now = Date.now();

  // Check if we're rate limited
  if (rateLimitTracker.isBlocked || now - rateLimitTracker.lastCall < 1000) {
    console.warn("🚫 Skipping API call due to rate limiting");
    throw new Error("Rate limit exceeded, please wait");
  }

  // Reset counter if enough time has passed
  if (now > rateLimitTracker.resetTime) {
    rateLimitTracker.callCount = 0;
    rateLimitTracker.resetTime = now + 60000;
    rateLimitTracker.isBlocked = false;
  }

  // Limit calls per minute
  if (rateLimitTracker.callCount >= 5) {
    console.warn("🚫 Rate limit reached");
    rateLimitTracker.isBlocked = true;
    throw new Error("Rate limit exceeded, please wait");
  }

  for (let i = 0; i < retries; i++) {
    try {
      rateLimitTracker.callCount++;
      rateLimitTracker.lastCall = now;

      const response = await fetch(`https://${RAPIDAPI_HOST}${endpoint}`, {
        method: "GET",
        headers: {
          "x-rapidapi-key": RAPIDAPI_KEY,
          "x-rapidapi-host": RAPIDAPI_HOST,
        },
      });

      if (response.status === 429) {
        console.warn("🚫 API returned 429 - rate limited");
        rateLimitTracker.isBlocked = true;
        throw new Error("API rate limit reached");
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      // Check for API errors
      if (data.Note || data["Error Message"]) {
        if (
          data.Note?.includes("rate limit") ||
          data.Note?.includes("API call frequency")
        ) {
          rateLimitTracker.isBlocked = true;
          throw new Error("API rate limit reached");
        }
        throw new Error(data.Note || data["Error Message"]);
      }

      return data;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

// Fetch with retry logic using RapidAPI 2 (for weekly/monthly/bulk/market status)
const fetchWithRetry2 = async (endpoint: string, retries = 3): Promise<any> => {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(`https://${RAPIDAPI_HOST_2}${endpoint}`, {
        method: "GET",
        headers: {
          "x-rapidapi-key": RAPIDAPI_KEY_2,
          "x-rapidapi-host": RAPIDAPI_HOST_2,
        },
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      // Check for API errors
      if (data.Note || data["Error Message"]) {
        throw new Error(data.Note || data["Error Message"]);
      }

      return data;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

const fetchRealETFData = async (selectedSymbol: string): Promise<FundData> => {
  const fund = fundList.find((f) => f.symbol === selectedSymbol) || fundList[0];

  try {
    // Fetch data from RapidAPI Alpha Vantage
    const [
      overviewResponse,
      timeSeriesResponse,
      quoteResponse,
      intradayResponse,
      weeklyResponse,
      monthlyResponse,
      marketStatusResponse,
    ] = await Promise.all([
      fetchWithRetry(`/query?function=OVERVIEW&symbol=${selectedSymbol}`),
      fetchWithRetry(
        `/query?function=TIME_SERIES_DAILY&symbol=${selectedSymbol}&outputsize=compact`,
      ),
      fetchWithRetry(`/query?function=GLOBAL_QUOTE&symbol=${selectedSymbol}`),
      fetchWithRetry(
        `/query?datatype=json&output_size=compact&interval=5min&function=TIME_SERIES_INTRADAY&symbol=${selectedSymbol}`,
      ),
      fetchWithRetry2(
        `/query?symbol=${selectedSymbol}&apikey=${ALPHA_VANTAGE_API_KEY}&outputsize=compact&function=TIME_SERIES_WEEKLY_ADJUSTED`,
      ),
      fetchWithRetry2(
        `/query?symbol=${selectedSymbol}&apikey=${ALPHA_VANTAGE_API_KEY}&outputsize=compact&function=TIME_SERIES_MONTHLY_ADJUSTED`,
      ),
      fetchWithRetry2(
        `/query?symbol=${selectedSymbol}&apikey=${ALPHA_VANTAGE_API_KEY}&outputsize=compact&function=MARKET_STATUS`,
      ),
    ]);

    const overview = overviewResponse;
    const timeSeries = timeSeriesResponse["Time Series (Daily)"] || {};
    const quote = quoteResponse["Global Quote"] || {};

    // Check if we have time series data
    if (Object.keys(timeSeries).length === 0) {
      console.warn(`⚠️ No time series data found for ${selectedSymbol}`);
      throw new Error(
        `No time series data available for ${selectedSymbol}. This may be due to API rate limits or invalid symbol.`,
      );
    }

    // Parse time series data
    const timeSeriesArray = Object.entries(timeSeries)
      .map(([date, data]: [string, any]) => ({
        date,
        price: parseFloat(data["4. close"]),
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Parse historical OHLCV data
    const historicalData = Object.entries(timeSeries)
      .slice(0, 60)
      .map(([date, data]: [string, any], i, arr) => {
        const close = parseFloat(data["4. close"]);
        const prevClose = i > 0 ? parseFloat(arr[i - 1][1]["4. close"]) : close;
        const percentChange = ((close - prevClose) / prevClose) * 100;

        return {
          date,
          open: parseFloat(data["1. open"]),
          close,
          high: parseFloat(data["2. high"]),
          low: parseFloat(data["3. low"]),
          volume: parseInt(data["5. volume"]),
          percentChange: i > 0 ? percentChange : 0,
        };
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Parse current quote
    const currentPrice = parseFloat(
      quote["05. price"] || overview.Price || "0",
    );
    const change = parseFloat(quote["09. change"] || "0");
    const changePercent = parseFloat(
      quote["10. change percent"]?.replace("%", "") || "0",
    );

    // Parse intraday data
    console.log("🔍 Intraday Response:", intradayResponse);
    const intradayTimeSeries = intradayResponse["Time Series (5min)"] || {};
    console.log(
      "🔍 Intraday Time Series Keys:",
      Object.keys(intradayTimeSeries).length,
    );

    const intradayData: IntradayData[] = Object.entries(intradayTimeSeries)
      .slice(0, 100)
      .map(([time, data]: [string, any]) => ({
        time,
        open: parseFloat(data["1. open"]),
        high: parseFloat(data["2. high"]),
        low: parseFloat(data["3. low"]),
        close: parseFloat(data["4. close"]),
        volume: parseInt(data["5. volume"]),
      }))
      .reverse();

    console.log(`📊 Loaded ${intradayData.length} intraday data points`);

    // Parse weekly data
    console.log("🔍 Weekly Response:", weeklyResponse);
    console.log("🔍 Weekly Response Keys:", Object.keys(weeklyResponse));
    const weeklyTimeSeries =
      weeklyResponse["Weekly Adjusted Time Series"] || {};
    const weeklyData: WeeklyData[] = Object.entries(weeklyTimeSeries)
      .slice(0, 52)
      .map(([date, data]: [string, any]) => ({
        date,
        open: parseFloat(data["1. open"]),
        high: parseFloat(data["2. high"]),
        low: parseFloat(data["3. low"]),
        close: parseFloat(data["4. close"]),
        adjustedClose: parseFloat(data["5. adjusted close"]),
        volume: parseInt(data["6. volume"]),
        dividendAmount: parseFloat(data["7. dividend amount"]),
      }))
      .reverse();

    console.log(`📅 Loaded ${weeklyData.length} weekly data points`);

    // Parse monthly data
    console.log("🔍 Monthly Response:", monthlyResponse);
    console.log("🔍 Monthly Response Keys:", Object.keys(monthlyResponse));
    const monthlyTimeSeries =
      monthlyResponse["Monthly Adjusted Time Series"] || {};
    const monthlyData: MonthlyData[] = Object.entries(monthlyTimeSeries)
      .slice(0, 24)
      .map(([date, data]: [string, any]) => ({
        date,
        open: parseFloat(data["1. open"]),
        high: parseFloat(data["2. high"]),
        low: parseFloat(data["3. low"]),
        close: parseFloat(data["4. close"]),
        adjustedClose: parseFloat(data["5. adjusted close"]),
        volume: parseInt(data["6. volume"]),
        dividendAmount: parseFloat(data["7. dividend amount"]),
      }))
      .reverse();

    console.log(`📅 Loaded ${monthlyData.length} monthly data points`);

    // Parse market status
    console.log("🔍 Market Status Response:", marketStatusResponse);
    const marketStatus =
      marketStatusResponse?.markets?.[0]?.current_status ||
      marketStatusResponse?.["Global Quote"]?.["07. latest trading day"]
        ? "open"
        : "closed";
    console.log(`🏢 Market Status: ${marketStatus}`);

    // Mock top holdings (Alpha Vantage doesn't provide ETF holdings)
    const topHoldings = [
      { name: "Apple Inc.", percentage: 7.2, shares: 5000000 },
      { name: "Microsoft Corporation", percentage: 6.8, shares: 4500000 },
      { name: "Amazon.com Inc.", percentage: 5.5, shares: 3800000 },
      { name: "NVIDIA Corporation", percentage: 4.9, shares: 3200000 },
      { name: "Alphabet Inc.", percentage: 4.3, shares: 2900000 },
    ];

    return {
      symbol: selectedSymbol,
      name: overview.Name || fund.name,
      nav: currentPrice,
      change,
      changePercent,
      volume: parseInt(quote["06. volume"] || overview.Volume || "0"),
      totalAssets: overview.MarketCapitalization
        ? `$${(parseFloat(overview.MarketCapitalization) / 1e9).toFixed(1)}B`
        : "N/A",
      expenseRatio: overview.ExpenseRatio || "N/A",
      yield: overview.DividendYield
        ? `${(parseFloat(overview.DividendYield) * 100).toFixed(2)}%`
        : "N/A",
      category: overview.AssetType || fund.category,
      timeSeries: timeSeriesArray,
      historicalData,
      intradayData,
      weeklyData,
      monthlyData,
      marketStatus,
      topHoldings,
      performance: {
        ytd: parseFloat(overview.YTDReturn || "0"),
        oneYear: parseFloat(overview["52WeekHigh"] || "0"),
        threeYear: 0,
        fiveYear: 0,
      },
      riskMetrics: {
        beta: parseFloat(overview.Beta || "1"),
        sharpeRatio: 0,
        standardDeviation: 0,
        maxDrawdown: 0,
      },
    };
  } catch (error) {
    console.error("Error fetching real ETF data:", error);
    throw error;
  }
};

const RealTimeETFDashboard: React.FC<RealTimeETFDashboardProps> = ({
  darkMode,
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState("SPY");
  const [fundData, setFundData] = useState<FundData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [selectedSymbol]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cachedData = getCachedData(selectedSymbol);
      if (cachedData) {
        setFundData(cachedData);
        setLoading(false);
        return;
      }

      console.log(`📊 Fetching real ETF data for ${selectedSymbol}...`);
      const realData = await fetchRealETFData(selectedSymbol);
      setCachedData(selectedSymbol, realData);
      setFundData(realData);
      console.log("✅ ETF data loaded successfully");
    } catch (err: any) {
      console.error("❌ ETF data error:", err);
      let errorMsg = "Failed to fetch fund data. Please try again.";

      if (
        err.message?.includes("rate limit") ||
        err.message?.includes("API call frequency")
      ) {
        errorMsg =
          "API rate limit reached. Please wait a moment and try again.";
      } else if (err.message?.includes("No time series data")) {
        errorMsg = err.message;
      } else if (err.message?.includes("HTTP 4")) {
        errorMsg =
          "API request failed. Please check your API key and try again.";
      }

      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const createCandlestickChart = () => {
    if (!fundData) return null;

    // Create bar chart to simulate candlestick
    return {
      labels: fundData.historicalData.map((item) => item.date),
      datasets: [
        {
          label: "High",
          data: fundData.historicalData.map((item) => item.high),
          backgroundColor: "rgba(34, 197, 94, 0.3)",
          borderColor: "rgba(34, 197, 94, 1)",
          borderWidth: 1,
        },
        {
          label: "Low",
          data: fundData.historicalData.map((item) => item.low),
          backgroundColor: "rgba(239, 68, 68, 0.3)",
          borderColor: "rgba(239, 68, 68, 1)",
          borderWidth: 1,
        },
        {
          label: "Close",
          data: fundData.historicalData.map((item) => item.close),
          type: "line",
          borderColor: darkMode ? "#3b82f6" : "#2563eb",
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
    };
  };

  const createIntradayChart = () => {
    if (
      !fundData ||
      !fundData.intradayData ||
      fundData.intradayData.length === 0
    )
      return null;

    return {
      labels: fundData.intradayData.map((item) => item.time),
      datasets: [
        {
          label: "Intraday Price",
          data: fundData.intradayData.map((item) => item.close),
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          tension: 0.3,
          fill: true,
          pointRadius: 0,
          pointHoverRadius: 4,
        },
      ],
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4" size={48} />
          <p
            className={`text-lg ${darkMode ? "text-gray-300" : "text-gray-600"}`}
          >
            Loading fund data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Target className="mx-auto mb-4 text-red-500" size={48} />
          <p className="text-lg text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1
            className={`text-3xl font-bold ${darkMode ? "text-white" : "text-gray-900"}`}
          >
            ETF & Mutual Fund Dashboard
          </h1>
          <p
            className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}
          >
            Real-time analysis of exchange-traded funds and mutual funds
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50"
        >
          <RefreshCw className={`${loading ? "animate-spin" : ""}`} size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Fund Selection */}
      <div
        className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
      >
        <label
          className={`block text-sm font-medium ${darkMode ? "text-gray-300" : "text-gray-700"} mb-2`}
        >
          Select ETF/Fund:
        </label>
        <select
          value={selectedSymbol}
          onChange={(e) => setSelectedSymbol(e.target.value)}
          className={`w-full p-3 border rounded-lg ${
            darkMode
              ? "bg-gray-700 border-gray-600 text-white"
              : "bg-white border-gray-300 text-gray-900"
          } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
          disabled={loading}
        >
          {fundList.map((fund) => (
            <option key={fund.symbol} value={fund.symbol}>
              {fund.symbol} - {fund.name}
            </option>
          ))}
        </select>
      </div>

      {fundData && (
        <>
          {/* Fund Overview */}
          <div
            className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2
                  className={`text-2xl font-bold ${darkMode ? "text-white" : "text-gray-900"}`}
                >
                  {fundData.name}
                </h2>
                <p
                  className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}
                >
                  {fundData.symbol} | {fundData.category}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-3xl font-bold ${darkMode ? "text-white" : "text-gray-900"}`}
                >
                  ${fundData.nav.toFixed(2)}
                </p>
                <p
                  className={`text-lg font-semibold ${
                    fundData.changePercent >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {fundData.changePercent >= 0 ? "+" : ""}
                  {fundData.change.toFixed(2)} (
                  {fundData.changePercent.toFixed(2)}%)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
              <div
                className={`${darkMode ? "bg-gray-700" : "bg-gray-50"} p-4 rounded-lg`}
              >
                <p
                  className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}
                >
                  Volume
                </p>
                <p
                  className={`text-xl font-bold ${darkMode ? "text-white" : "text-gray-900"}`}
                >
                  {(fundData.volume / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </div>

          {/* Intraday Data Display */}
          {fundData.intradayData && fundData.intradayData.length > 0 && (
            <div
              className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                📊 Intraday Data (5-minute intervals) -{" "}
                {fundData.intradayData.length} data points
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr
                      className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"}`}
                    >
                      <th
                        className={`text-left py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Time
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Open
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        High
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Low
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Close
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Volume
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fundData.intradayData.slice(0, 20).map((item, index) => (
                      <tr
                        key={index}
                        className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"} hover:${darkMode ? "bg-gray-750" : "bg-gray-50"}`}
                      >
                        <td
                          className={`py-3 px-2 ${darkMode ? "text-white" : "text-gray-900"}`}
                        >
                          {new Date(item.time).toLocaleTimeString()}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.open.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.high.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.low.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${item.close >= item.open ? "text-green-600" : "text-red-600"}`}
                        >
                          ${item.close.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          {(item.volume / 1000).toFixed(1)}K
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Weekly Data Display */}
          {fundData.weeklyData && fundData.weeklyData.length > 0 && (
            <div
              className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                📅 Weekly Data (Adjusted) - {fundData.weeklyData.length} weeks
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr
                      className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"}`}
                    >
                      <th
                        className={`text-left py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Week
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Open
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        High
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Low
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Close
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Adj Close
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Volume
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Dividend
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fundData.weeklyData.slice(0, 20).map((item, index) => (
                      <tr
                        key={index}
                        className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"} hover:${darkMode ? "bg-gray-750" : "bg-gray-50"}`}
                      >
                        <td
                          className={`py-3 px-2 ${darkMode ? "text-white" : "text-gray-900"}`}
                        >
                          {item.date}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.open.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.high.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.low.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.close.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${item.adjustedClose >= item.open ? "text-green-600" : "text-red-600"}`}
                        >
                          ${item.adjustedClose.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          {(item.volume / 1000000).toFixed(1)}M
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.dividendAmount.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Monthly Data Display */}
          {fundData.monthlyData && fundData.monthlyData.length > 0 && (
            <div
              className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                📅 Monthly Data (Adjusted) - {fundData.monthlyData.length}{" "}
                months
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr
                      className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"}`}
                    >
                      <th
                        className={`text-left py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Month
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Open
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        High
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Low
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Close
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Adj Close
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Volume
                      </th>
                      <th
                        className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                      >
                        Dividend
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fundData.monthlyData.slice(0, 12).map((item, index) => (
                      <tr
                        key={index}
                        className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"} hover:${darkMode ? "bg-gray-750" : "bg-gray-50"}`}
                      >
                        <td
                          className={`py-3 px-2 ${darkMode ? "text-white" : "text-gray-900"}`}
                        >
                          {item.date}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.open.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.high.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.low.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.close.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${item.adjustedClose >= item.open ? "text-green-600" : "text-red-600"}`}
                        >
                          ${item.adjustedClose.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          {(item.volume / 1000000).toFixed(1)}M
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.dividendAmount.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Market Status Badge */}
          <div
            className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
          >
            <div className="flex items-center justify-between">
              <h3
                className={`text-lg font-semibold ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                🏢 Market Status
              </h3>
              <span
                className={`px-4 py-2 rounded-full font-semibold ${
                  fundData.marketStatus?.toLowerCase() === "open"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {fundData.marketStatus?.toUpperCase() || "UNKNOWN"}
              </span>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Price Chart */}
            <div
              className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                Daily Price Chart (OHLC)
              </h3>
              <div className="h-80">
                <Bar
                  data={
                    createCandlestickChart() || { labels: [], datasets: [] }
                  }
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: true,
                        labels: {
                          color: darkMode ? "#FFFFFF" : "#000000",
                        },
                      },
                    },
                    scales: {
                      x: {
                        ticks: { color: darkMode ? "#9CA3AF" : "#6B7280" },
                        grid: { color: darkMode ? "#374151" : "#E5E7EB" },
                      },
                      y: {
                        ticks: { color: darkMode ? "#9CA3AF" : "#6B7280" },
                        grid: { color: darkMode ? "#374151" : "#E5E7EB" },
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Intraday Line Chart */}
            <div
              className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                Intraday Price Movement (5min)
              </h3>
              <div className="h-80">
                {fundData.intradayData && fundData.intradayData.length > 0 ? (
                  <Line
                    data={createIntradayChart() || { labels: [], datasets: [] }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { display: false },
                      },
                      scales: {
                        x: {
                          ticks: {
                            color: darkMode ? "#9CA3AF" : "#6B7280",
                            maxTicksLimit: 10,
                          },
                          grid: { color: darkMode ? "#374151" : "#E5E7EB" },
                        },
                        y: {
                          ticks: { color: darkMode ? "#9CA3AF" : "#6B7280" },
                          grid: { color: darkMode ? "#374151" : "#E5E7EB" },
                        },
                      },
                    }}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p
                      className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}
                    >
                      No intraday data available
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Historical Data Table */}
          <div
            className={`${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"} border rounded-xl p-6`}
          >
            <h3
              className={`text-lg font-semibold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
            >
              Recent Performance
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr
                    className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"}`}
                  >
                    <th
                      className={`text-left py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Date
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Open
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Close
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      High
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Low
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Change %
                    </th>
                    <th
                      className={`text-right py-3 px-2 font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                    >
                      Volume
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fundData.historicalData
                    .slice(-10)
                    .reverse()
                    .map((item, index) => (
                      <tr
                        key={index}
                        className={`border-b ${darkMode ? "border-gray-700" : "border-gray-200"} hover:${darkMode ? "bg-gray-750" : "bg-gray-50"}`}
                      >
                        <td
                          className={`py-3 px-2 ${darkMode ? "text-white" : "text-gray-900"}`}
                        >
                          {item.date}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.open.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.close.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.high.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          ${item.low.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${
                            item.percentChange >= 0
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {item.percentChange >= 0 ? "+" : ""}
                          {item.percentChange.toFixed(2)}%
                        </td>
                        <td
                          className={`py-3 px-2 text-right ${darkMode ? "text-gray-300" : "text-gray-700"}`}
                        >
                          {(item.volume / 1000000).toFixed(1)}M
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default RealTimeETFDashboard;
