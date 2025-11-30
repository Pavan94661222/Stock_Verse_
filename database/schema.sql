-- Stock Finance Application Database Schema
-- This schema supports user management, portfolio tracking, stock data, and ML predictions

-- Create database
CREATE DATABASE IF NOT EXISTS stock_finance_db;
USE stock_finance_db;

-- Users table for authentication and user management
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    subscription_type ENUM('free', 'premium', 'enterprise') DEFAULT 'free'
);

-- User profiles for additional information
CREATE TABLE user_profiles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    country VARCHAR(50),
    timezone VARCHAR(50),
    investment_experience ENUM('beginner', 'intermediate', 'advanced') DEFAULT 'beginner',
    risk_tolerance ENUM('low', 'medium', 'high') DEFAULT 'medium',
    investment_goals TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Stocks/Securities master table
CREATE TABLE stocks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    symbol VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    exchange VARCHAR(50),
    sector VARCHAR(100),
    industry VARCHAR(100),
    country VARCHAR(50),
    currency VARCHAR(10) DEFAULT 'USD',
    market_cap BIGINT,
    shares_outstanding BIGINT,
    ipo_date DATE,
    website VARCHAR(200),
    logo_url VARCHAR(500),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Real-time stock prices
CREATE TABLE stock_prices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    stock_id INT NOT NULL,
    price DECIMAL(15,4) NOT NULL,
    open_price DECIMAL(15,4),
    high_price DECIMAL(15,4),
    low_price DECIMAL(15,4),
    close_price DECIMAL(15,4),
    volume BIGINT,
    change_amount DECIMAL(15,4),
    change_percent DECIMAL(8,4),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date DATE NOT NULL,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    INDEX idx_stock_date (stock_id, date),
    INDEX idx_timestamp (timestamp)
);

-- Historical stock data for charts and analysis
CREATE TABLE stock_historical_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    stock_id INT NOT NULL,
    date DATE NOT NULL,
    open_price DECIMAL(15,4) NOT NULL,
    high_price DECIMAL(15,4) NOT NULL,
    low_price DECIMAL(15,4) NOT NULL,
    close_price DECIMAL(15,4) NOT NULL,
    adjusted_close DECIMAL(15,4),
    volume BIGINT NOT NULL,
    dividend_amount DECIMAL(10,4) DEFAULT 0,
    split_coefficient DECIMAL(10,4) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    UNIQUE KEY unique_stock_date (stock_id, date),
    INDEX idx_stock_date (stock_id, date)
);

-- User portfolios
CREATE TABLE portfolios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    total_value DECIMAL(15,2) DEFAULT 0,
    cash_balance DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Portfolio holdings
CREATE TABLE portfolio_holdings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    portfolio_id INT NOT NULL,
    stock_id INT NOT NULL,
    quantity DECIMAL(15,4) NOT NULL,
    average_cost DECIMAL(15,4) NOT NULL,
    current_price DECIMAL(15,4),
    market_value DECIMAL(15,2),
    unrealized_gain_loss DECIMAL(15,2),
    unrealized_gain_loss_percent DECIMAL(8,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    UNIQUE KEY unique_portfolio_stock (portfolio_id, stock_id)
);

-- Transaction history
CREATE TABLE transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    portfolio_id INT NOT NULL,
    stock_id INT NOT NULL,
    transaction_type ENUM('buy', 'sell', 'dividend', 'split', 'transfer') NOT NULL,
    quantity DECIMAL(15,4) NOT NULL,
    price DECIMAL(15,4) NOT NULL,
    total_amount DECIMAL(15,2) NOT NULL,
    fees DECIMAL(10,2) DEFAULT 0,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, transaction_date),
    INDEX idx_portfolio_date (portfolio_id, transaction_date)
);

-- Watchlists for users to track stocks
CREATE TABLE watchlists (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Watchlist items
CREATE TABLE watchlist_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    watchlist_id INT NOT NULL,
    stock_id INT NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (watchlist_id) REFERENCES watchlists(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    UNIQUE KEY unique_watchlist_stock (watchlist_id, stock_id)
);

-- ML Predictions storage
CREATE TABLE ml_predictions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    stock_id INT NOT NULL,
    model_type ENUM('linear_regression', 'random_forest', 'lstm', 'arima', 'svm') NOT NULL,
    prediction_type ENUM('price', 'trend', 'volatility', 'volume') NOT NULL,
    prediction_horizon ENUM('1d', '7d', '30d', '90d', '1y') NOT NULL,
    predicted_value DECIMAL(15,4),
    confidence_score DECIMAL(5,4),
    actual_value DECIMAL(15,4),
    prediction_date DATE NOT NULL,
    target_date DATE NOT NULL,
    model_version VARCHAR(50),
    features_used JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    INDEX idx_stock_prediction_date (stock_id, prediction_date),
    INDEX idx_target_date (target_date)
);

-- Market news and sentiment
CREATE TABLE market_news (
    id INT PRIMARY KEY AUTO_INCREMENT,
    headline VARCHAR(500) NOT NULL,
    summary TEXT,
    content TEXT,
    source VARCHAR(100),
    author VARCHAR(100),
    url VARCHAR(1000),
    image_url VARCHAR(1000),
    published_at TIMESTAMP,
    category VARCHAR(50),
    sentiment_score DECIMAL(3,2), -- -1 to 1
    impact_score DECIMAL(3,2), -- 0 to 1
    related_stocks JSON, -- Array of stock symbols
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_published_date (published_at),
    INDEX idx_category (category)
);

-- Economic indicators and calendar events
CREATE TABLE economic_events (
    id INT PRIMARY KEY AUTO_INCREMENT,
    event_name VARCHAR(200) NOT NULL,
    country VARCHAR(50),
    category VARCHAR(100),
    impact ENUM('low', 'medium', 'high') NOT NULL,
    actual_value DECIMAL(15,4),
    forecast_value DECIMAL(15,4),
    previous_value DECIMAL(15,4),
    unit VARCHAR(50),
    event_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_event_date (event_date),
    INDEX idx_country_date (country, event_date)
);

-- User alerts and notifications
CREATE TABLE alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    stock_id INT,
    alert_type ENUM('price_above', 'price_below', 'volume_spike', 'news', 'earnings', 'custom') NOT NULL,
    condition_value DECIMAL(15,4),
    message VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    is_triggered BOOLEAN DEFAULT FALSE,
    triggered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    INDEX idx_user_active (user_id, is_active)
);

-- User sessions for authentication
CREATE TABLE user_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (session_token),
    INDEX idx_expires (expires_at)
);

-- API usage tracking
CREATE TABLE api_usage (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    endpoint VARCHAR(200) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INT,
    response_time_ms INT,
    request_size INT,
    response_size INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_date (user_id, created_at),
    INDEX idx_endpoint_date (endpoint, created_at)
);

-- System settings and configuration
CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    updated_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert some initial system settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('market_open_time', '09:30:00', 'Market opening time (EST)'),
('market_close_time', '16:00:00', 'Market closing time (EST)'),
('data_refresh_interval', '60', 'Data refresh interval in seconds'),
('max_watchlist_items', '50', 'Maximum items per watchlist'),
('max_portfolios_per_user', '10', 'Maximum portfolios per user'),
('default_currency', 'USD', 'Default currency for the application');

-- Insert some sample stocks
INSERT INTO stocks (symbol, name, exchange, sector, industry, country, currency) VALUES
('AAPL', 'Apple Inc.', 'NASDAQ', 'Technology', 'Consumer Electronics', 'US', 'USD'),
('MSFT', 'Microsoft Corporation', 'NASDAQ', 'Technology', 'Software', 'US', 'USD'),
('GOOGL', 'Alphabet Inc.', 'NASDAQ', 'Technology', 'Internet Services', 'US', 'USD'),
('AMZN', 'Amazon.com Inc.', 'NASDAQ', 'Consumer Discretionary', 'E-commerce', 'US', 'USD'),
('TSLA', 'Tesla Inc.', 'NASDAQ', 'Consumer Discretionary', 'Electric Vehicles', 'US', 'USD'),
('NVDA', 'NVIDIA Corporation', 'NASDAQ', 'Technology', 'Semiconductors', 'US', 'USD'),
('META', 'Meta Platforms Inc.', 'NASDAQ', 'Technology', 'Social Media', 'US', 'USD'),
('NFLX', 'Netflix Inc.', 'NASDAQ', 'Communication Services', 'Streaming', 'US', 'USD'),
('SPY', 'SPDR S&P 500 ETF', 'NYSE', 'ETF', 'Index Fund', 'US', 'USD'),
('QQQ', 'Invesco QQQ Trust', 'NASDAQ', 'ETF', 'Technology ETF', 'US', 'USD');

-- Create indexes for better performance
CREATE INDEX idx_stocks_symbol ON stocks(symbol);
CREATE INDEX idx_stocks_sector ON stocks(sector);
CREATE INDEX idx_stock_prices_timestamp ON stock_prices(timestamp);
CREATE INDEX idx_historical_data_date ON stock_historical_data(date);
CREATE INDEX idx_transactions_date ON transactions(transaction_date);
CREATE INDEX idx_ml_predictions_date ON ml_predictions(prediction_date);
CREATE INDEX idx_news_published ON market_news(published_at);

-- Create views for common queries
CREATE VIEW portfolio_summary AS
SELECT 
    p.id as portfolio_id,
    p.name as portfolio_name,
    p.user_id,
    COUNT(ph.id) as total_holdings,
    SUM(ph.market_value) as total_market_value,
    SUM(ph.unrealized_gain_loss) as total_unrealized_gain_loss,
    AVG(ph.unrealized_gain_loss_percent) as avg_gain_loss_percent
FROM portfolios p
LEFT JOIN portfolio_holdings ph ON p.id = ph.portfolio_id
GROUP BY p.id, p.name, p.user_id;

CREATE VIEW stock_performance AS
SELECT 
    s.id,
    s.symbol,
    s.name,
    sp.price as current_price,
    sp.change_amount,
    sp.change_percent,
    sp.volume,
    hd.close_price as previous_close,
    sp.timestamp as last_updated
FROM stocks s
LEFT JOIN stock_prices sp ON s.id = sp.stock_id 
LEFT JOIN stock_historical_data hd ON s.id = hd.stock_id 
WHERE sp.timestamp = (SELECT MAX(timestamp) FROM stock_prices WHERE stock_id = s.id)
AND hd.date = (SELECT MAX(date) FROM stock_historical_data WHERE stock_id = s.id AND date < CURDATE());

-- Create stored procedures for common operations
DELIMITER //

CREATE PROCEDURE AddTransaction(
    IN p_user_id INT,
    IN p_portfolio_id INT,
    IN p_stock_id INT,
    IN p_transaction_type VARCHAR(10),
    IN p_quantity DECIMAL(15,4),
    IN p_price DECIMAL(15,4),
    IN p_fees DECIMAL(10,2)
)
BEGIN
    DECLARE total_amount DECIMAL(15,2);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    START TRANSACTION;
    
    SET total_amount = (p_quantity * p_price) + IFNULL(p_fees, 0);
    
    INSERT INTO transactions (user_id, portfolio_id, stock_id, transaction_type, quantity, price, total_amount, fees)
    VALUES (p_user_id, p_portfolio_id, p_stock_id, p_transaction_type, p_quantity, p_price, total_amount, p_fees);
    
    -- Update portfolio holdings
    IF p_transaction_type = 'buy' THEN
        INSERT INTO portfolio_holdings (portfolio_id, stock_id, quantity, average_cost)
        VALUES (p_portfolio_id, p_stock_id, p_quantity, p_price)
        ON DUPLICATE KEY UPDATE
        quantity = quantity + p_quantity,
        average_cost = ((average_cost * quantity) + (p_price * p_quantity)) / (quantity + p_quantity);
    ELSEIF p_transaction_type = 'sell' THEN
        UPDATE portfolio_holdings 
        SET quantity = quantity - p_quantity
        WHERE portfolio_id = p_portfolio_id AND stock_id = p_stock_id;
        
        DELETE FROM portfolio_holdings 
        WHERE portfolio_id = p_portfolio_id AND stock_id = p_stock_id AND quantity <= 0;
    END IF;
    
    COMMIT;
END //

CREATE PROCEDURE UpdatePortfolioValues(IN p_portfolio_id INT)
BEGIN
    UPDATE portfolio_holdings ph
    JOIN stock_prices sp ON ph.stock_id = sp.stock_id
    SET 
        ph.current_price = sp.price,
        ph.market_value = ph.quantity * sp.price,
        ph.unrealized_gain_loss = (ph.quantity * sp.price) - (ph.quantity * ph.average_cost),
        ph.unrealized_gain_loss_percent = (((ph.quantity * sp.price) - (ph.quantity * ph.average_cost)) / (ph.quantity * ph.average_cost)) * 100
    WHERE ph.portfolio_id = p_portfolio_id
    AND sp.timestamp = (SELECT MAX(timestamp) FROM stock_prices WHERE stock_id = ph.stock_id);
    
    UPDATE portfolios p
    SET total_value = (
        SELECT COALESCE(SUM(market_value), 0) + p.cash_balance
        FROM portfolio_holdings 
        WHERE portfolio_id = p_portfolio_id
    )
    WHERE p.id = p_portfolio_id;
END //

DELIMITER ;
