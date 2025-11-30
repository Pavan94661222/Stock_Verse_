-- Supabase Stock Finance Application Database Schema
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
CREATE TYPE subscription_type AS ENUM ('free', 'premium', 'enterprise');
CREATE TYPE investment_experience AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE risk_tolerance AS ENUM ('low', 'medium', 'high');
CREATE TYPE transaction_type AS ENUM ('buy', 'sell', 'dividend', 'split', 'transfer');
CREATE TYPE model_type AS ENUM ('linear_regression', 'random_forest', 'lstm', 'arima', 'svm');
CREATE TYPE prediction_type AS ENUM ('price', 'trend', 'volatility', 'volume');
CREATE TYPE prediction_horizon AS ENUM ('1d', '7d', '30d', '90d', '1y');
CREATE TYPE impact_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE alert_type AS ENUM ('price_above', 'price_below', 'volume_spike', 'news', 'earnings', 'custom');

-- Users table with Supabase Auth integration
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    subscription_type subscription_type DEFAULT 'free',
    role VARCHAR(20) DEFAULT 'user'
);

-- User profiles for additional information
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    date_of_birth DATE,
    country VARCHAR(50),
    timezone VARCHAR(50) DEFAULT 'UTC',
    investment_experience investment_experience DEFAULT 'beginner',
    risk_tolerance risk_tolerance DEFAULT 'medium',
    investment_goals TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stocks/Securities master table
CREATE TABLE stocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    exchange VARCHAR(50),
    sector VARCHAR(100),
    industry VARCHAR(100),
    country VARCHAR(50) DEFAULT 'US',
    currency VARCHAR(10) DEFAULT 'USD',
    market_cap BIGINT,
    shares_outstanding BIGINT,
    ipo_date DATE,
    website VARCHAR(200),
    logo_url VARCHAR(500),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Real-time stock prices
CREATE TABLE stock_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    price DECIMAL(15,4) NOT NULL,
    open_price DECIMAL(15,4),
    high_price DECIMAL(15,4),
    low_price DECIMAL(15,4),
    close_price DECIMAL(15,4),
    volume BIGINT DEFAULT 0,
    change_amount DECIMAL(15,4),
    change_percent DECIMAL(8,4),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- Historical stock data for charts and analysis
CREATE TABLE stock_historical_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    open_price DECIMAL(15,4) NOT NULL,
    high_price DECIMAL(15,4) NOT NULL,
    low_price DECIMAL(15,4) NOT NULL,
    close_price DECIMAL(15,4) NOT NULL,
    adjusted_close DECIMAL(15,4),
    volume BIGINT NOT NULL DEFAULT 0,
    dividend_amount DECIMAL(10,4) DEFAULT 0,
    split_coefficient DECIMAL(10,4) DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(stock_id, date)
);

-- User portfolios
CREATE TABLE portfolios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    total_value DECIMAL(15,2) DEFAULT 0,
    cash_balance DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Portfolio holdings
CREATE TABLE portfolio_holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    quantity DECIMAL(15,4) NOT NULL,
    average_cost DECIMAL(15,4) NOT NULL,
    current_price DECIMAL(15,4),
    market_value DECIMAL(15,2),
    unrealized_gain_loss DECIMAL(15,2),
    unrealized_gain_loss_percent DECIMAL(8,4),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(portfolio_id, stock_id)
);

-- Transaction history
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    transaction_type transaction_type NOT NULL,
    quantity DECIMAL(15,4) NOT NULL,
    price DECIMAL(15,4) NOT NULL,
    total_amount DECIMAL(15,2) NOT NULL,
    fees DECIMAL(10,2) DEFAULT 0,
    transaction_date TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Watchlists for users to track stocks
CREATE TABLE watchlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Watchlist items
CREATE TABLE watchlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    watchlist_id UUID NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    UNIQUE(watchlist_id, stock_id)
);

-- ML Predictions storage
CREATE TABLE ml_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stock_id UUID NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
    model_type model_type NOT NULL,
    prediction_type prediction_type NOT NULL,
    prediction_horizon prediction_horizon NOT NULL,
    predicted_value DECIMAL(15,4),
    confidence_score DECIMAL(5,4),
    actual_value DECIMAL(15,4),
    prediction_date DATE NOT NULL,
    target_date DATE NOT NULL,
    model_version VARCHAR(50),
    features_used JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Market news and sentiment
CREATE TABLE market_news (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    headline VARCHAR(500) NOT NULL,
    summary TEXT,
    content TEXT,
    source VARCHAR(100),
    author VARCHAR(100),
    url VARCHAR(1000),
    image_url VARCHAR(1000),
    published_at TIMESTAMPTZ,
    category VARCHAR(50),
    sentiment_score DECIMAL(3,2), -- -1 to 1
    impact_score DECIMAL(3,2), -- 0 to 1
    related_stocks JSONB, -- Array of stock symbols
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Economic indicators and calendar events
CREATE TABLE economic_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_name VARCHAR(200) NOT NULL,
    country VARCHAR(50),
    category VARCHAR(100),
    impact impact_level NOT NULL,
    actual_value DECIMAL(15,4),
    forecast_value DECIMAL(15,4),
    previous_value DECIMAL(15,4),
    unit VARCHAR(50),
    event_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User alerts and notifications
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stock_id UUID REFERENCES stocks(id) ON DELETE CASCADE,
    alert_type alert_type NOT NULL,
    condition_value DECIMAL(15,4),
    message VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    is_triggered BOOLEAN DEFAULT FALSE,
    triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User sessions for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- API usage tracking
CREATE TABLE api_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    endpoint VARCHAR(200) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER,
    response_time_ms INTEGER,
    request_size INTEGER,
    response_size INTEGER,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- System settings and configuration
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_stocks_symbol ON stocks(symbol);
CREATE INDEX idx_stocks_sector ON stocks(sector);
CREATE INDEX idx_stock_prices_stock_id_timestamp ON stock_prices(stock_id, timestamp DESC);
CREATE INDEX idx_stock_prices_date ON stock_prices(date);
CREATE INDEX idx_historical_data_stock_id_date ON stock_historical_data(stock_id, date DESC);
CREATE INDEX idx_portfolios_user_id ON portfolios(user_id);
CREATE INDEX idx_portfolio_holdings_portfolio_id ON portfolio_holdings(portfolio_id);
CREATE INDEX idx_transactions_user_id_date ON transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_portfolio_id_date ON transactions(portfolio_id, transaction_date DESC);
CREATE INDEX idx_ml_predictions_stock_id_date ON ml_predictions(stock_id, prediction_date DESC);
CREATE INDEX idx_news_published_date ON market_news(published_at DESC);
CREATE INDEX idx_news_category ON market_news(category);
CREATE INDEX idx_economic_events_date ON economic_events(event_date);
CREATE INDEX idx_alerts_user_id_active ON alerts(user_id, is_active);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX idx_api_usage_user_date ON api_usage(user_id, created_at DESC);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_stocks_updated_at BEFORE UPDATE ON stocks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_portfolios_updated_at BEFORE UPDATE ON portfolios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_portfolio_holdings_updated_at BEFORE UPDATE ON portfolio_holdings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_watchlists_updated_at BEFORE UPDATE ON watchlists FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (id = auth.uid()::uuid);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (id = auth.uid()::uuid);

CREATE POLICY "Users can view own user_profiles" ON user_profiles FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "Users can view own portfolios" ON portfolios FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "Users can view own portfolio_holdings" ON portfolio_holdings 
FOR ALL USING (portfolio_id IN (SELECT id FROM portfolios WHERE user_id = auth.uid()::uuid));

CREATE POLICY "Users can view own transactions" ON transactions FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "Users can view own watchlists" ON watchlists FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "Users can view own watchlist_items" ON watchlist_items 
FOR ALL USING (watchlist_id IN (SELECT id FROM watchlists WHERE user_id = auth.uid()::uuid));

CREATE POLICY "Users can view own alerts" ON alerts FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "Users can view own sessions" ON user_sessions FOR ALL USING (user_id = auth.uid()::uuid);

-- Public read access for stocks, stock_prices, stock_historical_data, market_news, economic_events
ALTER TABLE stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_historical_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_news ENABLE ROW LEVEL SECURITY;
ALTER TABLE economic_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read access for stocks" ON stocks FOR SELECT USING (true);
CREATE POLICY "Public read access for stock_prices" ON stock_prices FOR SELECT USING (true);
CREATE POLICY "Public read access for stock_historical_data" ON stock_historical_data FOR SELECT USING (true);
CREATE POLICY "Public read access for market_news" ON market_news FOR SELECT USING (true);
CREATE POLICY "Public read access for economic_events" ON economic_events FOR SELECT USING (true);
CREATE POLICY "Public read access for ml_predictions" ON ml_predictions FOR SELECT USING (true);

-- Insert initial system settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('market_open_time', '09:30:00', 'Market opening time (EST)'),
('market_close_time', '16:00:00', 'Market closing time (EST)'),
('data_refresh_interval', '60', 'Data refresh interval in seconds'),
('max_watchlist_items', '50', 'Maximum items per watchlist'),
('max_portfolios_per_user', '10', 'Maximum portfolios per user'),
('default_currency', 'USD', 'Default currency for the application');

-- Insert sample stocks
INSERT INTO stocks (symbol, name, exchange, sector, industry, country, currency, market_cap) VALUES
('AAPL', 'Apple Inc.', 'NASDAQ', 'Technology', 'Consumer Electronics', 'US', 'USD', 3000000000000),
('MSFT', 'Microsoft Corporation', 'NASDAQ', 'Technology', 'Software', 'US', 'USD', 2800000000000),
('GOOGL', 'Alphabet Inc.', 'NASDAQ', 'Technology', 'Internet Services', 'US', 'USD', 1700000000000),
('AMZN', 'Amazon.com Inc.', 'NASDAQ', 'Consumer Discretionary', 'E-commerce', 'US', 'USD', 1500000000000),
('TSLA', 'Tesla Inc.', 'NASDAQ', 'Consumer Discretionary', 'Electric Vehicles', 'US', 'USD', 800000000000),
('NVDA', 'NVIDIA Corporation', 'NASDAQ', 'Technology', 'Semiconductors', 'US', 'USD', 1200000000000),
('META', 'Meta Platforms Inc.', 'NASDAQ', 'Technology', 'Social Media', 'US', 'USD', 900000000000),
('NFLX', 'Netflix Inc.', 'NASDAQ', 'Communication Services', 'Streaming', 'US', 'USD', 200000000000),
('SPY', 'SPDR S&P 500 ETF', 'NYSE', 'ETF', 'Index Fund', 'US', 'USD', 400000000000),
('QQQ', 'Invesco QQQ Trust', 'NASDAQ', 'ETF', 'Technology ETF', 'US', 'USD', 200000000000);

-- Create functions for common operations
CREATE OR REPLACE FUNCTION add_transaction(
    p_user_id UUID,
    p_portfolio_id UUID,
    p_stock_id UUID,
    p_transaction_type transaction_type,
    p_quantity DECIMAL(15,4),
    p_price DECIMAL(15,4),
    p_fees DECIMAL(10,2) DEFAULT 0
)
RETURNS UUID AS $$
DECLARE
    transaction_id UUID;
    total_amount DECIMAL(15,2);
BEGIN
    total_amount := (p_quantity * p_price) + COALESCE(p_fees, 0);
    
    -- Insert transaction
    INSERT INTO transactions (user_id, portfolio_id, stock_id, transaction_type, quantity, price, total_amount, fees)
    VALUES (p_user_id, p_portfolio_id, p_stock_id, p_transaction_type, p_quantity, p_price, total_amount, p_fees)
    RETURNING id INTO transaction_id;
    
    -- Update portfolio holdings
    IF p_transaction_type = 'buy' THEN
        INSERT INTO portfolio_holdings (portfolio_id, stock_id, quantity, average_cost)
        VALUES (p_portfolio_id, p_stock_id, p_quantity, p_price)
        ON CONFLICT (portfolio_id, stock_id)
        DO UPDATE SET
            quantity = portfolio_holdings.quantity + p_quantity,
            average_cost = ((portfolio_holdings.average_cost * portfolio_holdings.quantity) + (p_price * p_quantity)) / (portfolio_holdings.quantity + p_quantity);
    ELSIF p_transaction_type = 'sell' THEN
        UPDATE portfolio_holdings 
        SET quantity = quantity - p_quantity
        WHERE portfolio_id = p_portfolio_id AND stock_id = p_stock_id;
        
        DELETE FROM portfolio_holdings 
        WHERE portfolio_id = p_portfolio_id AND stock_id = p_stock_id AND quantity <= 0;
    END IF;
    
    RETURN transaction_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to update portfolio values
CREATE OR REPLACE FUNCTION update_portfolio_values(p_portfolio_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Update portfolio holdings with current prices
    UPDATE portfolio_holdings ph
    SET 
        current_price = sp.price,
        market_value = ph.quantity * sp.price,
        unrealized_gain_loss = (ph.quantity * sp.price) - (ph.quantity * ph.average_cost),
        unrealized_gain_loss_percent = CASE 
            WHEN ph.average_cost > 0 THEN 
                (((ph.quantity * sp.price) - (ph.quantity * ph.average_cost)) / (ph.quantity * ph.average_cost)) * 100
            ELSE 0
        END
    FROM (
        SELECT DISTINCT ON (stock_id) stock_id, price
        FROM stock_prices 
        WHERE stock_id IN (SELECT stock_id FROM portfolio_holdings WHERE portfolio_id = p_portfolio_id)
        ORDER BY stock_id, timestamp DESC
    ) sp
    WHERE ph.portfolio_id = p_portfolio_id AND ph.stock_id = sp.stock_id;
    
    -- Update total portfolio value
    UPDATE portfolios p
    SET total_value = COALESCE((
        SELECT SUM(market_value) + p.cash_balance
        FROM portfolio_holdings 
        WHERE portfolio_id = p_portfolio_id
    ), p.cash_balance)
    WHERE p.id = p_portfolio_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
