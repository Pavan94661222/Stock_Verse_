import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Calendar, TrendingUp, AlertCircle, Clock, Search, RefreshCw, Building2, DollarSign, Sparkles, Filter } from 'lucide-react';

interface EnhancedEconomicCalendarProps {
  darkMode: boolean;
}

interface EconomicEvent {
  ticker: string;
  companyshortname: string;
  eventname: string;
  startdatetime: string;
  startdatetimetype: string;
  epsestimate?: number;
  epsactual?: number;
  epssurprisepct?: number;
  timeZoneShortName: string;
  gmtOffsetMilliSeconds: number;
}

interface CachedData {
  data: EconomicEvent[];
  timestamp: number;
  region: string;
}

const CACHE_KEY = 'eco_calendar_data';
const CACHE_TIME = 15 * 60 * 1000; // 15 minutes

const EnhancedEconomicCalendar: React.FC<EnhancedEconomicCalendarProps> = ({ darkMode }) => {
  const [events, setEvents] = useState<EconomicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState('US');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastFetch, setLastFetch] = useState<number>(0);
  const debounceTimer = useRef<NodeJS.Timeout>();

  const regions = ['US', 'IN', 'GB', 'EU', 'JP', 'CA', 'AU'];

  // Check cache first
  const getCachedData = (region: string): EconomicEvent[] | null => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsedCache: CachedData = JSON.parse(cached);
        const isValid = Date.now() - parsedCache.timestamp < CACHE_TIME;
        const isSameRegion = parsedCache.region === region;
        
        if (isValid && isSameRegion) {
          console.log('📦 Using cached data (age:', Math.round((Date.now() - parsedCache.timestamp) / 1000), 'seconds)');
          return parsedCache.data;
        }
      }
    } catch (error) {
      console.error('Cache read error:', error);
    }
    return null;
  };

  // Save to cache
  const setCachedData = (data: EconomicEvent[], region: string) => {
    try {
      const cacheData: CachedData = {
        data,
        timestamp: Date.now(),
        region
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      console.log('💾 Data cached for', region);
    } catch (error) {
      console.error('Cache write error:', error);
    }
  };

  // Debounced fetch function
  const debouncedFetch = useCallback((region: string) => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      fetchEconomicEvents(region);
    }, 1500);
  }, []);

  useEffect(() => {
    // Check cache first
    const cached = getCachedData(selectedRegion);
    if (cached) {
      setEvents(cached);
      setLoading(false);
      setLastFetch(Date.now());
    } else {
      // Use debounced fetch for initial load
      debouncedFetch(selectedRegion);
    }

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [selectedRegion]);

  const fetchEconomicEvents = async (region?: string) => {
    const targetRegion = region || selectedRegion;
    setLoading(true);
    try {
      const today = new Date();
      const startDate = new Date(today);
      startDate.setDate(today.getDate() - 7);
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + 30);

      const filters = [
        {
          operator: 'gte',
          operands: ['startdatetime', startDate.toISOString().split('T')[0]]
        },
        {
          operator: 'lt',
          operands: ['startdatetime', endDate.toISOString().split('T')[0]]
        },
        {
          operator: 'eq',
          operands: ['region', selectedRegion.toLowerCase()]
        }
      ];

      const response = await fetch(
        `http://localhost:5000/api/market/calendar/events?region=${targetRegion}&size=100&offset=0`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(filters)
        }
      );

      const data = await response.json();
      
      console.log('📦 API Response:', data);
      
      if (data.events?.events) {
        setEvents(data.events.events);
        setCachedData(data.events.events, targetRegion);
        setLastFetch(Date.now());
        console.log(`✅ Loaded ${data.events.events.length} earnings events`);
      } else if (data.error) {
        console.error('❌ API Error:', data.error, data.details);
        alert(`API Error: ${data.details || data.error}`);
      }
    } catch (error) {
      console.error('Error fetching economic events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      weekday: 'short'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getSurpriseColor = (surprise?: number) => {
    if (!surprise) return 'text-gray-500';
    if (surprise > 10) return 'text-green-600 dark:text-green-400';
    if (surprise < -10) return 'text-red-600 dark:text-red-400';
    return 'text-yellow-600 dark:text-yellow-400';
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.companyshortname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.ticker?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4 text-blue-500" size={48} />
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Loading earnings calendar...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Gradient */}
      <div className={`${darkMode ? 'bg-gradient-to-r from-blue-900/30 to-purple-900/30' : 'bg-gradient-to-r from-blue-50 to-purple-50'} rounded-2xl p-8 border ${darkMode ? 'border-blue-800' : 'border-blue-200'}`}>
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <Calendar className="text-blue-500" size={32} />
              <h1 className={`text-4xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                📅 Economic Calendar
              </h1>
            </div>
            <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Track earnings announcements and company events
            </p>
            <div className="flex items-center space-x-2 mt-3">
              <Sparkles className="text-yellow-500" size={16} />
              <span className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Real-time data from Yahoo Finance
              </span>
            </div>
          </div>
          <button
            onClick={() => fetchEconomicEvents()}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
          >
            <RefreshCw size={18} />
            <span className="font-semibold">Refresh</span>
          </button>
          {lastFetch > 0 && (
            <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Last updated: {Math.round((Date.now() - lastFetch) / 60000)} min ago
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className={`${darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} border rounded-2xl p-6 backdrop-blur-sm`}>
        <div className="flex items-center space-x-3 mb-4">
          <Filter size={20} className="text-blue-500" />
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Filters & Search
          </h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Search Companies
            </label>
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by company name or ticker..."
                className={`w-full pl-12 pr-4 py-3 border rounded-xl ${
                  darkMode
                    ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
              Region
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl ${
                darkMode
                  ? 'bg-gray-700/50 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
            >
              {regions.map(region => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={`mt-4 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} flex items-center space-x-2`}>
          <Building2 size={16} />
          <span>Showing <strong>{filteredEvents.length}</strong> of <strong>{events.length}</strong> events</span>
        </div>
      </div>

      {/* Events Grid */}
      <div className="grid gap-4">
        {filteredEvents.length === 0 ? (
          <div className={`${darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} border rounded-2xl p-16 text-center`}>
            <Calendar className={`mx-auto mb-4 ${darkMode ? 'text-gray-600' : 'text-gray-400'}`} size={64} />
            <p className={`text-xl font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              No events found
            </p>
            <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
              Try adjusting your filters or selecting a different region
            </p>
          </div>
        ) : (
          filteredEvents.map((event, index) => (
            <div
              key={`${event.ticker}-${index}`}
              className={`${darkMode ? 'bg-gradient-to-br from-gray-800/80 to-gray-800/50 border-gray-700 hover:from-gray-800 hover:to-gray-700' : 'bg-white border-gray-200 hover:bg-gray-50'} border rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl transform hover:-translate-y-1`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-4">
                    <span className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg">
                      {event.ticker}
                    </span>
                    {event.epssurprisepct !== undefined && event.epssurprisepct !== null && (
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold ${
                        event.epssurprisepct > 0
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : event.epssurprisepct < 0
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {event.epssurprisepct > 0 ? '📈' : event.epssurprisepct < 0 ? '📉' : '➡️'} {event.epssurprisepct.toFixed(2)}% Surprise
                      </span>
                    )}
                  </div>
                  
                  <h3 className={`text-2xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {event.companyshortname || event.ticker}
                  </h3>
                  
                  <p className={`text-sm mb-4 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {event.eventname}
                  </p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className={`${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} rounded-xl p-4`}>
                      <div className="flex items-center space-x-2 mb-2">
                        <DollarSign size={16} className="text-blue-500" />
                        <span className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          EPS Estimate
                        </span>
                      </div>
                      <p className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        ${event.epsestimate?.toFixed(2) || 'N/A'}
                      </p>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} rounded-xl p-4`}>
                      <div className="flex items-center space-x-2 mb-2">
                        <TrendingUp size={16} className="text-green-500" />
                        <span className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          EPS Actual
                        </span>
                      </div>
                      <p className={`text-lg font-bold ${getSurpriseColor(event.epssurprisepct)}`}>
                        ${event.epsactual?.toFixed(2) || 'Pending'}
                      </p>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} rounded-xl p-4`}>
                      <div className="flex items-center space-x-2 mb-2">
                        <Calendar size={16} className="text-purple-500" />
                        <span className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          Date
                        </span>
                      </div>
                      <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {formatDate(event.startdatetime)}
                      </p>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'} rounded-xl p-4`}>
                      <div className="flex items-center space-x-2 mb-2">
                        <Clock size={16} className="text-orange-500" />
                        <span className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          Time
                        </span>
                      </div>
                      <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {formatTime(event.startdatetime)}
                      </p>
                      <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                        {event.timeZoneShortName}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Legend */}
      <div className={`${darkMode ? 'bg-gradient-to-r from-gray-800/50 to-gray-800/30 border-gray-700' : 'bg-gradient-to-r from-blue-50 to-purple-50 border-gray-200'} border rounded-2xl p-6`}>
        <h3 className={`text-lg font-semibold mb-4 flex items-center space-x-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          <AlertCircle size={20} className="text-blue-500" />
          <span>Understanding Earnings Surprises</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-start space-x-3">
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
              📈 Positive
            </span>
            <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Actual EPS exceeded estimates. Typically bullish signal.
            </span>
          </div>
          <div className="flex items-start space-x-3">
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
              📉 Negative
            </span>
            <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Actual EPS missed estimates. Potentially bearish signal.
            </span>
          </div>
          <div className="flex items-start space-x-3">
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
              ⏳ Pending
            </span>
            <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Earnings not yet reported. Watch for announcements.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedEconomicCalendar;
