import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

interface AIChatProps {
  darkMode: boolean;
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface CachedResponse {
  question: string;
  answer: string;
  timestamp: number;
}

const CACHE_KEY = 'ai_chat_cache';
const CACHE_TIME = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_KEY = 'ai_rate_limit';
const MAX_REQUESTS_PER_DAY = 45; // Leave buffer from 50 limit

const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY as string,
});

const AIChat: React.FC<AIChatProps> = ({ darkMode }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hello! I'm your AI financial assistant. I can help you with stock analysis, market trends, investment strategies, and answer any questions about the financial markets. What would you like to know?",
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [requestCount, setRequestCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check rate limit on mount
  useEffect(() => {
    const rateLimitData = localStorage.getItem(RATE_LIMIT_KEY);
    if (rateLimitData) {
      const { count, date } = JSON.parse(rateLimitData);
      const today = new Date().toDateString();
      if (date === today) {
        setRequestCount(count);
      } else {
        // Reset count for new day
        localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ count: 0, date: today }));
        setRequestCount(0);
      }
    }
  }, []);

  // Check cache for similar questions
  const getCachedResponse = (question: string): string | null => {
    try {
      const cache = localStorage.getItem(CACHE_KEY);
      if (cache) {
        const cached: CachedResponse[] = JSON.parse(cache);
        const normalizedQuestion = question.toLowerCase().trim();
        const match = cached.find(item => 
          item.question.toLowerCase().trim() === normalizedQuestion &&
          Date.now() - item.timestamp < CACHE_TIME
        );
        if (match) {
          console.log('📦 Using cached AI response');
          return match.answer;
        }
      }
    } catch (error) {
      console.error('Cache read error:', error);
    }
    return null;
  };

  // Save response to cache
  const cacheResponse = (question: string, answer: string) => {
    try {
      const cache = localStorage.getItem(CACHE_KEY);
      const cached: CachedResponse[] = cache ? JSON.parse(cache) : [];
      
      // Remove old entries
      const validCache = cached.filter(item => Date.now() - item.timestamp < CACHE_TIME);
      
      // Add new entry (limit to 50 entries)
      validCache.push({ question, answer, timestamp: Date.now() });
      if (validCache.length > 50) validCache.shift();
      
      localStorage.setItem(CACHE_KEY, JSON.stringify(validCache));
      console.log('💾 AI response cached');
    } catch (error) {
      console.error('Cache write error:', error);
    }
  };

  // Update rate limit counter
  const incrementRateLimit = () => {
    const today = new Date().toDateString();
    const newCount = requestCount + 1;
    setRequestCount(newCount);
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ count: newCount, date: today }));
  };
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();

  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Check rate limit
      if (requestCount >= MAX_REQUESTS_PER_DAY) {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `⚠️ Daily API limit reached (${MAX_REQUESTS_PER_DAY} requests). Your limit will reset tomorrow. In the meantime, try rephrasing previous questions to get cached responses, or explore other StockVerse features.`,
          sender: 'ai',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
        setIsLoading(false);
        return;
      }

      // Check cache first
      const cachedAnswer = getCachedResponse(inputText);
      if (cachedAnswer) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: cachedAnswer,
          sender: 'ai',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
        setIsLoading(false);
        return;
      }

      // Make API call
      incrementRateLimit();
      const prompt = `
        You are a professional financial advisor and market analyst AI assistant for StockVerse, a comprehensive financial platform. 
        
        Context: The user is asking about: "${inputText}"
        
        Please provide helpful, accurate, and professional financial advice or information. Focus on:
        - Stock market analysis and trends
        - Investment strategies and recommendations
        - Risk assessment and portfolio management
        - Market news and economic indicators
        - Technical analysis insights
        - General financial education
        
        IMPORTANT FORMATTING RULES:
        - DO NOT use asterisks (*) or markdown symbols for formatting
        - Use clear section headers with numbers (1., 2., 3.)
        - Use bullet points with dashes (-)
        - Separate sections with blank lines
        - Use proper paragraph breaks for readability
        - Keep responses well-structured and easy to scan
        
        Always include appropriate disclaimers about financial advice and encourage users to do their own research.
        Keep responses informative but concise, and always maintain a professional yet friendly tone.
        
        If the question is not related to finance or investing, politely redirect the conversation back to financial topics.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const aiResponse = response.text || "I apologize, but I'm having trouble processing your request right now. Please try again.";

      // Cache the response
      cacheResponse(inputText, aiResponse);

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        sender: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error: any) {
      console.error('Error generating AI response:', error);
      
      let errorText = "I apologize, but I'm experiencing technical difficulties.";
      
      // Check if it's a rate limit error
      if (error.message?.includes('429') || error.message?.includes('quota')) {
        errorText = `⚠️ API rate limit exceeded. You've used ${requestCount}/${MAX_REQUESTS_PER_DAY} requests today. Please try again later or rephrase previous questions to use cached responses. The limit resets daily.`;
      } else {
        errorText = "I apologize, but I'm experiencing technical difficulties. Please check your connection and try again. In the meantime, you can explore other features of StockVerse.";
      }
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: errorText,
        sender: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const quickPrompts = [
    "What are the current market trends?",
    "How should I diversify my portfolio?",
    "Explain technical analysis basics",
    "What's happening with tech stocks?",
    "Investment strategies for beginners",
    "How to analyze stock fundamentals?"
  ];

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b p-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full">
              <Bot className="text-white" size={24} />
            </div>
            <div>
              <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                AI Financial Assistant
              </h2>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Get personalized financial insights and market analysis
              </p>
            </div>
          </div>
          <div className={`text-xs px-3 py-1 rounded-full ${
            requestCount >= MAX_REQUESTS_PER_DAY 
              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              : requestCount >= MAX_REQUESTS_PER_DAY * 0.8
              ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
              : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
          }`}>
            {requestCount}/{MAX_REQUESTS_PER_DAY} requests today
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex max-w-[80%] ${message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start space-x-3`}>
              <div className={`p-2 rounded-full ${
                message.sender === 'user' 
                  ? 'bg-blue-600 ml-3' 
                  : 'bg-gradient-to-r from-purple-500 to-pink-500 mr-3'
              }`}>
                {message.sender === 'user' ? (
                  <User className="text-white" size={16} />
                ) : (
                  <Bot className="text-white" size={16} />
                )}
              </div>
              <div className={`p-4 rounded-2xl shadow-lg ${
                message.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-br-sm'
                  : darkMode
                    ? 'bg-gray-800 text-gray-100 rounded-bl-sm border border-gray-700'
                    : 'bg-gray-100 text-gray-900 rounded-bl-sm'
              }`}>
                <div className="text-sm leading-relaxed space-y-3">
                  {message.sender === 'ai' ? (
                    message.text.split('\n\n').map((paragraph, idx) => (
                      <div key={idx}>
                        {paragraph.split('\n').map((line, lineIdx) => {
                          // Check if it's a numbered section header
                          if (/^\d+\.\s/.test(line)) {
                            return (
                              <h3 key={lineIdx} className={`font-bold text-base mt-4 mb-2 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                {line}
                              </h3>
                            );
                          }
                          // Check if it's a bullet point
                          if (line.trim().startsWith('-')) {
                            return (
                              <div key={lineIdx} className="flex items-start space-x-2 ml-4 my-1">
                                <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>•</span>
                                <span>{line.replace(/^-\s*/, '')}</span>
                              </div>
                            );
                          }
                          // Regular paragraph
                          return line.trim() ? (
                            <p key={lineIdx} className="my-2">{line}</p>
                          ) : null;
                        })}
                      </div>
                    ))
                  ) : (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  )}
                </div>
                <p className={`text-xs mt-3 opacity-70`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full">
                <Bot className="text-white" size={16} />
              </div>
              <div className={`p-4 rounded-2xl rounded-bl-sm shadow-lg ${
                darkMode ? 'bg-gray-800 border border-gray-700' : 'bg-gray-100'
              }`}>
                <div className="flex items-center space-x-2">
                  <Loader className="animate-spin" size={16} />
                  <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    AI is thinking...
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      {messages.length <= 1 && (
        <div className={`px-4 pb-2 ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Quick questions:
          </p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt, index) => (
              <button
                key={index}
                onClick={() => setInputText(prompt)}
                className={`text-xs px-3 py-2 rounded-full border transition-colors duration-200 ${
                  darkMode
                    ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                    : 'border-gray-300 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-t p-4`}>
        <div className="flex space-x-3">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about stocks, investments, market trends..."
            disabled={isLoading}
            className={`flex-1 px-4 py-3 rounded-xl border ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'
            } focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50`}
          />
          <button
            onClick={sendMessage}
            disabled={!inputText.trim() || isLoading}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChat;