# Stock Finance Full-Stack Application Setup Guide

## 🚀 Complete Setup Instructions

This guide will help you set up the complete full-stack Stock Finance application with frontend, backend, and Supabase database.

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Git
- Supabase account (free tier available)

## 🗄️ Database Setup (Supabase)

### Step 1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Choose your organization
5. Fill in project details:
   - **Name**: `stock-finance-db`
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose closest to your location
6. Click "Create new project"
7. Wait for project to be created (2-3 minutes)

### Step 2: Get Supabase Credentials

1. In your Supabase dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public key** (starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9`)
   - **service_role secret key** (starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9`)

### Step 3: Execute Database Schema

1. In Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire content from `database/supabase-schema.sql`
4. Paste it into the SQL editor
5. Click **"Run"** button
6. Wait for execution to complete (should show "Success. No rows returned")

### Step 4: Verify Database Setup

1. Go to **Table Editor** in Supabase
2. You should see all tables created:
   - `users`
   - `stocks`
   - `portfolios`
   - `stock_prices`
   - `market_news`
   - And many more...

## 🔧 Backend Setup

### Step 1: Install Dependencies

```bash
cd "c:\Users\Pavan Kumar R\Downloads\Stock-Finance\backend"
npm install
```

### Step 2: Environment Configuration

1. Copy the example environment file:
```bash
copy .env.example .env
```

2. Edit `.env` file with your credentials:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Supabase Configuration (from Step 2 above)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random_at_least_32_characters
JWT_EXPIRES_IN=7d

# External API Keys (Optional - will use mock data if not provided)
FINNHUB_API_KEY=your_finnhub_api_key
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_api_key

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

### Step 3: Get External API Keys (Optional)

**Finnhub API (Free tier available):**
1. Go to [https://finnhub.io/register](https://finnhub.io/register)
2. Create free account
3. Get your API key from dashboard
4. Add to `.env` file

**Alpha Vantage API (Free tier available):**
1. Go to [https://www.alphavantage.co/support/#api-key](https://www.alphavantage.co/support/#api-key)
2. Get free API key
3. Add to `.env` file

**Note:** The application works with mock data if API keys are not provided.

### Step 4: Start Backend Server

```bash
npm run dev
```

You should see:
```
🚀 Server running on port 5000
📊 Environment: development
🌐 API URL: http://localhost:5000/api
💻 Health Check: http://localhost:5000/health
✅ Supabase connection successful
```

## 🎨 Frontend Setup

### Step 1: Install Dependencies

```bash
cd "c:\Users\Pavan Kumar R\Downloads\Stock-Finance\project"
npm install
```

### Step 2: Update Frontend Configuration

1. Create or edit `src/config/api.ts`:

```typescript
// Frontend API configuration
const API_BASE_URL = 'http://localhost:5000/api';

export const apiConfig = {
  baseURL: API_BASE_URL,
  timeout: 30000,
};

export default API_BASE_URL;
```

### Step 3: Start Frontend Development Server

```bash
npm run dev
```

You should see:
```
  VITE v5.4.2  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

## 🔗 Connect Frontend to Backend

### Update Frontend API Service

Edit `project/src/services/api.ts` to use your backend:

```typescript
// Replace the existing API configuration with:
const API_BASE_URL = 'http://localhost:5000/api';

// Update all API calls to use the backend
export const fetchStockData = async (symbol: string) => {
  const response = await fetch(`${API_BASE_URL}/stocks/${symbol}/quote`);
  return response.json();
};

// Add authentication headers for protected routes
const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};
```

## 🔐 Authentication Setup

### Backend Authentication

The backend includes JWT-based authentication with the following endpoints:

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/change-password` - Change password

### Frontend Authentication

Add authentication components to your frontend:

1. **Login Component** (`src/components/Auth/Login.tsx`)
2. **Register Component** (`src/components/Auth/Register.tsx`)
3. **Auth Context** (`src/contexts/AuthContext.tsx`)

## 🧪 Testing the Setup

### 1. Test Backend Health

Visit: [http://localhost:5000/health](http://localhost:5000/health)

Should return:
```json
{
  "status": "OK",
  "timestamp": "2024-10-23T08:29:00.000Z",
  "uptime": 123.456,
  "environment": "development"
}
```

### 2. Test Database Connection

Visit: [http://localhost:5000/api/stocks](http://localhost:5000/api/stocks)

Should return stock data from the database.

### 3. Test Frontend

1. Open [http://localhost:5173](http://localhost:5173)
2. You should see the stock finance dashboard
3. Try creating an account and logging in

## 📊 Available API Endpoints

### Public Endpoints
- `GET /api/stocks` - Get all stocks
- `GET /api/stocks/:symbol` - Get stock by symbol
- `GET /api/stocks/:symbol/quote` - Get real-time quote
- `GET /api/stocks/:symbol/history` - Get price history
- `GET /api/news` - Get market news
- `GET /api/ml/predictions/:symbol` - Get ML predictions

### Protected Endpoints (Require Authentication)
- `GET /api/portfolios` - Get user portfolios
- `POST /api/portfolios` - Create portfolio
- `GET /api/users/dashboard` - Get dashboard data
- `GET /api/alerts` - Get user alerts
- `POST /api/alerts` - Create alert

## 🔄 Real-time Features

The application includes WebSocket support for real-time updates:

- Stock price updates
- Portfolio value changes
- News feed updates
- Alert notifications

Connect to WebSocket at: `ws://localhost:5000`

## 🚀 Production Deployment

### Backend Deployment

1. **Environment Variables**: Set production environment variables
2. **Database**: Use production Supabase instance
3. **Security**: Enable HTTPS, update CORS settings
4. **Monitoring**: Add logging and monitoring

### Frontend Deployment

1. **Build**: `npm run build`
2. **Deploy**: Upload `dist` folder to hosting service
3. **Environment**: Update API URLs for production

## 🛠️ Troubleshooting

### Common Issues

1. **Port already in use**:
   ```bash
   # Kill process on port 5000
   netstat -ano | findstr :5000
   taskkill /PID <PID> /F
   ```

2. **Supabase connection failed**:
   - Check your credentials in `.env`
   - Verify project URL and API keys
   - Ensure database schema was executed

3. **CORS errors**:
   - Check `FRONTEND_URL` in backend `.env`
   - Verify frontend is running on correct port

4. **Authentication issues**:
   - Check JWT_SECRET is set
   - Verify token is being sent in requests

### Getting Help

- Check browser console for errors
- Check backend logs in terminal
- Verify database tables in Supabase dashboard
- Test API endpoints individually

## 🎯 Next Steps

1. **Customize UI**: Modify the frontend components
2. **Add Features**: Implement additional functionality
3. **Optimize Performance**: Add caching and optimization
4. **Deploy**: Deploy to production environment
5. **Monitor**: Set up monitoring and analytics

## 📝 Commands Summary

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend  
cd project
npm install
npm run dev

# Access Points
Frontend: http://localhost:5173
Backend API: http://localhost:5000/api
Health Check: http://localhost:5000/health
WebSocket: ws://localhost:5000
```

Your full-stack Stock Finance application is now ready! 🎉
