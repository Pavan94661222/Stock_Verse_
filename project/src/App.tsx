import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import {
  TrendingUp, BarChart3, Bot, Briefcase, Calendar,
  Moon, Sun, Menu, X, DollarSign, Brain, PieChart, LogOut, User, Activity,
  MessageCircle, Target, Zap
} from 'lucide-react';

// Import components
import RealTimeDashboard from './components/RealTimeDashboard';
import UnifiedSentimentAnalysis from './components/UnifiedSentimentAnalysis';
import Portfolio from './components/Portfolio';
import AIChat from './components/AIChat';
import EnhancedEconomicCalendar from './components/EnhancedEconomicCalendar';
import TechnicalAnalysis from './components/TechnicalAnalysis';
import AlertSystem from './components/AlertSystem';
import Predictions from './components/Predictions';
import RealTimeETFDashboard from './components/RealTimeETFDashboard';
import LoginPage from './components/Auth/LoginPage';
import SignupPage from './components/Auth/SignupPage';
import AdvancedMarketAnalysis from './components/AdvancedMarketAnalysis';
import SocialSentimentTracker from './components/SocialSentimentTracker';
import AdvancedOptionsFlow from './components/AdvancedOptionsFlow';
import { AuthProvider, useAuth } from './components/Auth/AuthContext';

interface NavigationProps {
  darkMode: boolean;
  setDarkMode: (mode: boolean) => void;
}

const Navigation: React.FC<NavigationProps> = ({ darkMode, setDarkMode }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { path: '/', icon: Activity, label: 'Real-Time Dashboard', color: 'text-blue-500' },
    { path: '/market-analysis', icon: Brain, label: 'Market Intelligence', color: 'text-purple-500' },
    { path: '/sentiment', icon: TrendingUp, label: 'AI Sentiment Analysis', color: 'text-green-500' },
    { path: '/social-sentiment', icon: MessageCircle, label: 'Social Sentiment', color: 'text-pink-500' },
    { path: '/options-flow', icon: Target, label: 'Options Flow', color: 'text-orange-500' },
    { path: '/predictions', icon: Zap, label: 'ML Predictions', color: 'text-yellow-500' },
    { path: '/etf', icon: PieChart, label: 'ETF/Funds', color: 'text-indigo-500' },
    { path: '/portfolio', icon: Briefcase, label: 'Portfolio', color: 'text-emerald-500' },
    { path: '/technical', icon: BarChart3, label: 'Technical', color: 'text-cyan-500' },
    { path: '/calendar', icon: Calendar, label: 'Economic Calendar', color: 'text-red-500' },
    { path: '/chat', icon: Bot, label: 'AI Chat', color: 'text-violet-500' },
  ];

  return (
    <nav className={`${darkMode ? 'bg-gray-900/95 border-gray-700' : 'bg-white/95 border-gray-200'} border-b sticky top-0 z-50 transition-all duration-300 backdrop-blur-xl shadow-lg`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg blur opacity-75 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative bg-gradient-to-r from-blue-500 to-purple-600 p-2 rounded-lg">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              <div>
                <span className={`text-xl font-bold bg-gradient-to-r ${darkMode ? 'from-blue-400 to-purple-400' : 'from-blue-600 to-purple-600'} bg-clip-text text-transparent`}>
                  StockVerse AI
                </span>
                <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Advanced Market Intelligence
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            {navItems.map(({ path, icon: Icon, label, color }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  location.pathname === path
                    ? darkMode
                      ? 'bg-gray-800 text-white shadow-lg ring-1 ring-gray-700'
                      : 'bg-gray-100 text-gray-900 shadow-lg ring-1 ring-gray-200'
                    : darkMode
                      ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Icon size={16} className={location.pathname === path ? color : ''} />
                <span className="hidden xl:block">{label}</span>
              </Link>
            ))}
          </div>

          {/* User Menu & Theme Toggle */}
          <div className="flex items-center space-x-3">
            {user && (
              <div className="hidden md:flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <User size={16} className="text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                  </div>
                  <div>
                    <span className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      {user.name}
                    </span>
                    <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Premium User
                    </div>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className={`p-2 rounded-lg ${
                    darkMode
                      ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  } transition-all duration-200`}
                  title="Logout"
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}
            
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg ${
                darkMode
                  ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              } transition-all duration-200`}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`lg:hidden p-2 rounded-lg ${
                darkMode
                  ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              } transition-all duration-200`}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden">
            <div className={`px-2 pt-2 pb-3 space-y-1 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'} rounded-lg mt-2 shadow-lg`}>
              {navItems.map(({ path, icon: Icon, label, color }) => (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-3 rounded-lg text-base font-medium transition-all duration-200 ${
                    location.pathname === path
                      ? darkMode
                        ? 'bg-gray-700 text-white'
                        : 'bg-gray-200 text-gray-900'
                      : darkMode
                        ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  <Icon size={20} className={location.pathname === path ? color : ''} />
                  <span>{label}</span>
                </Link>
              ))}
              
              {user && (
                <div className="pt-3 border-t border-gray-600">
                  <div className="flex items-center space-x-3 px-3 py-2">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <User size={16} className="text-white" />
                    </div>
                    <div>
                      <span className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        {user.name}
                      </span>
                      <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Premium User
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg text-base font-medium ${
                      darkMode
                        ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-200'
                    } transition-all duration-200`}
                  >
                    <LogOut size={20} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full blur opacity-75 animate-pulse"></div>
            <div className="relative bg-gradient-to-r from-blue-500 to-purple-600 p-4 rounded-full">
              <DollarSign className="text-white animate-pulse" size={48} />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">StockVerse AI</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">Loading Advanced Market Intelligence...</p>
          <div className="mt-4 flex justify-center">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const AppContent: React.FC = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('stockverse-theme');
    return saved ? JSON.parse(saved) : false;
  });

  const { user } = useAuth();

  useEffect(() => {
    localStorage.setItem('stockverse-theme', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  if (!user) {
    return (
      <div className={`min-h-screen transition-colors duration-300 ${
        darkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'
      }`}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'
    }`}>
      <Navigation darkMode={darkMode} setDarkMode={setDarkMode} />
      
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={
            <ProtectedRoute>
              <RealTimeDashboard darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/market-analysis" element={
            <ProtectedRoute>
              <AdvancedMarketAnalysis darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/sentiment" element={
            <ProtectedRoute>
              <UnifiedSentimentAnalysis darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/social-sentiment" element={
            <ProtectedRoute>
              <SocialSentimentTracker darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/options-flow" element={
            <ProtectedRoute>
              <AdvancedOptionsFlow darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/predictions" element={
            <ProtectedRoute>
              <Predictions darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/etf" element={
            <ProtectedRoute>
              <RealTimeETFDashboard darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/portfolio" element={
            <ProtectedRoute>
              <Portfolio darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/technical" element={
            <ProtectedRoute>
              <TechnicalAnalysis darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/calendar" element={
            <ProtectedRoute>
              <EnhancedEconomicCalendar darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/chat" element={
            <ProtectedRoute>
              <AIChat darkMode={darkMode} />
            </ProtectedRoute>
          } />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/signup" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Alert System - Global */}
      <AlertSystem darkMode={darkMode} />
      
      {/* Enhanced Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col space-y-3 z-40">
        {/* AI Chat Button */}
        <Link
          to="/chat"
          className="group relative bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white p-4 rounded-full shadow-lg transform hover:scale-110 transition-all duration-300"
        >
          <Bot size={24} />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-900 text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            AI Assistant
          </div>
        </Link>

        {/* Options Flow Button */}
        <Link
          to="/options-flow"
          className="group relative bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white p-4 rounded-full shadow-lg transform hover:scale-110 transition-all duration-300"
        >
          <Target size={24} />
          <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-900 text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            Options Flow
          </div>
        </Link>

        {/* Social Sentiment Button */}
        <Link
          to="/social-sentiment"
          className="group relative bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white p-4 rounded-full shadow-lg transform hover:scale-110 transition-all duration-300"
        >
          <MessageCircle size={24} />
          <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-900 text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            Social Sentiment
          </div>
        </Link>
      </div>

      {/* Enhanced Live Data Indicator */}
      <div className="fixed bottom-6 left-6 z-40">
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-3 rounded-full shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
              <div className="absolute inset-0 w-3 h-3 bg-white rounded-full animate-ping"></div>
            </div>
            <div>
              <div className="text-sm font-semibold">Live Market Data</div>
              <div className="text-xs opacity-90">Real-time • AI Enhanced</div>
            </div>
          </div>
        </div>
      </div>

      {/* Market Status Banner */}
      <div className="fixed top-16 left-1/2 transform -translate-x-1/2 z-30">
        <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-full px-6 py-2 shadow-lg backdrop-blur-sm`}>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>Market Open</span>
            </div>
            <div className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              NYSE: 9:30 AM - 4:00 PM EST
            </div>
            <div className="flex items-center space-x-1">
              <Brain size={14} className="text-purple-500" />
              <span className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>AI Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
};

export default App;