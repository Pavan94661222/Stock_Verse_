# Stock Finance Backend API

A comprehensive Node.js/Express backend API for the Stock Finance application with Supabase integration.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
copy .env.example .env

# Edit .env with your Supabase credentials
# Start development server
npm run dev
```

## 📁 Project Structure

```
backend/
├── config/
│   └── supabase.js          # Supabase client configuration
├── middleware/
│   ├── auth.js              # JWT authentication middleware
│   └── errorHandler.js      # Global error handling
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── stocks.js            # Stock data routes
│   ├── portfolios.js        # Portfolio management
│   ├── users.js             # User management
│   ├── news.js              # Market news routes
│   ├── ml.js                # ML predictions routes
│   └── alerts.js            # User alerts routes
├── services/
│   ├── websocket.js         # Real-time WebSocket service
│   └── dataSync.js          # Background data synchronization
├── .env.example             # Environment variables template
├── package.json             # Dependencies and scripts
└── server.js                # Main server file
```

## 🔧 Environment Variables

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# External API Keys
FINNHUB_API_KEY=your_finnhub_api_key
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_api_key

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/change-password` - Change password
- `POST /api/auth/refresh` - Refresh JWT token

### Stocks
- `GET /api/stocks` - Get all stocks (paginated)
- `GET /api/stocks/:symbol` - Get stock by symbol
- `GET /api/stocks/:symbol/quote` - Get real-time quote
- `GET /api/stocks/:symbol/history` - Get price history
- `GET /api/stocks/search/:query` - Search stocks
- `GET /api/stocks/sectors` - Get market sectors

### Portfolios (Protected)
- `GET /api/portfolios` - Get user portfolios
- `POST /api/portfolios` - Create new portfolio
- `GET /api/portfolios/:id` - Get portfolio by ID
- `PUT /api/portfolios/:id` - Update portfolio
- `DELETE /api/portfolios/:id` - Delete portfolio
- `POST /api/portfolios/:id/holdings` - Add stock to portfolio
- `GET /api/portfolios/:id/performance` - Get portfolio performance

### Users (Protected)
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/dashboard` - Get dashboard data
- `PUT /api/users/settings` - Update user settings
- `GET /api/users/activity` - Get user activity

### News
- `GET /api/news` - Get market news (paginated)
- `GET /api/news/:id` - Get news by ID
- `GET /api/news/categories` - Get news categories
- `GET /api/news/trending` - Get trending news
- `GET /api/news/stocks/:symbol` - Get news by stock

### ML Predictions
- `GET /api/ml/predictions/:symbol` - Get predictions for stock
- `GET /api/ml/accuracy/:symbol` - Get prediction accuracy
- `GET /api/ml/models` - Get available ML models
- `GET /api/ml/trends` - Get prediction trends
- `POST /api/ml/predict/:symbol` - Generate new prediction

### Alerts (Protected)
- `GET /api/alerts` - Get user alerts
- `POST /api/alerts` - Create new alert
- `GET /api/alerts/:id` - Get alert by ID
- `PUT /api/alerts/:id` - Update alert
- `DELETE /api/alerts/:id` - Delete alert
- `POST /api/alerts/:id/trigger` - Trigger alert
- `GET /api/alerts/stats` - Get alert statistics

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication:

1. **Register/Login**: Get JWT token
2. **Protected Routes**: Include token in Authorization header
3. **Token Format**: `Bearer <your_jwt_token>`

Example:
```javascript
const response = await fetch('/api/portfolios', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

## 🌐 WebSocket Support

Real-time features via WebSocket connection:

```javascript
const ws = new WebSocket('ws://localhost:5000');

// Subscribe to stock prices
ws.send(JSON.stringify({
  type: 'subscribe',
  channel: 'stock_prices',
  params: { symbols: ['AAPL', 'MSFT'] }
}));

// Listen for updates
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Real-time update:', data);
};
```

### Available Channels
- `stock_prices` - Real-time stock price updates
- `market_overview` - Market indices and overview
- `portfolio_updates` - Portfolio value changes
- `news_feed` - Live news updates
- `alerts` - Alert notifications

## 🔄 Background Services

The backend includes automated background services:

### Data Synchronization
- **Stock Prices**: Updates every 1 minute during market hours
- **Market News**: Syncs every 5 minutes
- **Economic Calendar**: Daily sync at 6 AM
- **Portfolio Values**: Updates every 5 minutes during market hours
- **Alert Monitoring**: Checks every 2 minutes
- **Data Cleanup**: Weekly cleanup on Sundays

### Cron Jobs
```javascript
// Stock prices - every minute during market hours
cron.schedule('*/1 * * * *', syncStockPrices);

// Market news - every 5 minutes
cron.schedule('*/5 * * * *', syncMarketNews);

// Economic calendar - daily at 6 AM
cron.schedule('0 6 * * *', syncEconomicCalendar);
```

## 🛡️ Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS Protection**: Configured for frontend domain
- **Helmet**: Security headers
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Express-validator for all inputs
- **SQL Injection Protection**: Parameterized queries via Supabase
- **Row Level Security**: Database-level access control

## 📈 Performance Features

- **Connection Pooling**: Supabase handles database connections
- **Compression**: Gzip compression for responses
- **Caching**: In-memory caching for frequently accessed data
- **Batch Operations**: Bulk database operations where possible
- **Async/Await**: Non-blocking operations throughout

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Run with coverage
npm run test:coverage

# Test specific endpoint
curl http://localhost:5000/health
```

## 📝 API Response Format

All API responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "details": "Optional error details"
}
```

### Paginated Response
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Setup
1. Set `NODE_ENV=production`
2. Use production Supabase instance
3. Set secure JWT_SECRET
4. Configure proper CORS origins
5. Set up monitoring and logging

## 🔧 Troubleshooting

### Common Issues

1. **Supabase Connection Error**
   - Check SUPABASE_URL and keys
   - Verify network connectivity
   - Check Supabase project status

2. **JWT Token Issues**
   - Verify JWT_SECRET is set
   - Check token expiration
   - Ensure proper Authorization header format

3. **Rate Limiting**
   - Adjust RATE_LIMIT_MAX_REQUESTS
   - Implement user-specific rate limiting
   - Use API keys for higher limits

4. **WebSocket Connection Issues**
   - Check firewall settings
   - Verify WebSocket support in deployment
   - Monitor connection cleanup

## 📊 Monitoring

### Health Check
```bash
curl http://localhost:5000/health
```

### Metrics Endpoints
- `/health` - Server health status
- `/api` - API documentation
- WebSocket connection count via admin interface

### Logging
- Morgan HTTP request logging
- Console logging for errors
- Structured logging for production

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit pull request

## 📄 License

MIT License - see LICENSE file for details
