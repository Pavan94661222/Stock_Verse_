# 🆓 Free API Alternatives for Advanced Market Analysis

## ✅ **Already Implemented (RapidAPI FMP)**

### **1. Market Movers** ✅
- `/v3/stock_market/gainers` - Top gainers
- `/v3/stock_market/losers` - Top losers
- `/v3/stock_market/actives` - Most active

### **2. Sector Performance** ✅
- `/v3/sectors-performance` - Current sector performance
- `/v3/historical-sectors-performance` - Historical sector data

### **3. Fear & Greed Index** ✅
- `https://api.alternative.me/fng/` - Market sentiment

### **4. VIX & Market Regime** ✅
- Alpha Vantage TIME_SERIES_DAILY - S&P 500 data
- FRED API - Financial Stress Index

---

## 🆓 **Free Alternatives (No Premium Required)**

### **1. Yahoo Finance API (Unofficial - FREE)**

#### **A. Trending Stocks**
```javascript
const url = 'https://query1.finance.yahoo.com/v1/finance/trending/US';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.finance.result[0].quotes));
```
**Returns:** Trending stocks in US market
**Limit:** No official limit (use responsibly)

#### **B. Market Summary**
```javascript
const url = 'https://query1.finance.yahoo.com/v6/finance/quote?symbols=^GSPC,^DJI,^IXIC';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.quoteResponse.result));
```
**Returns:** S&P 500, DOW, NASDAQ data
**Symbols:**
- `^GSPC` - S&P 500
- `^DJI` - Dow Jones
- `^IXIC` - NASDAQ
- `^VIX` - VIX Index

#### **C. Stock Quote**
```javascript
const url = 'https://query1.finance.yahoo.com/v7/finance/quote?symbols=AAPL,TSLA,MSFT';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.quoteResponse.result));
```
**Returns:** Real-time quotes for multiple stocks

---

### **2. Finnhub API (FREE Tier)**

#### **A. Market News**
```javascript
const url = 'https://finnhub.io/api/v1/news?category=general&token=YOUR_API_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Latest market news with sentiment
**Free Tier:** 60 calls/minute, 30 calls/second
**Get Key:** https://finnhub.io/register

#### **B. Company News**
```javascript
const url = 'https://finnhub.io/api/v1/company-news?symbol=AAPL&from=2024-10-01&to=2024-10-29&token=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Company-specific news

#### **C. Market Status**
```javascript
const url = 'https://finnhub.io/api/v1/stock/market-status?exchange=US&token=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Market open/close status

---

### **3. Alpha Vantage (FREE)**

#### **A. Top Gainers/Losers**
```javascript
const url = 'https://www.alphavantage.co/query?function=TOP_GAINERS_LOSERS&apikey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => {
    console.log('Gainers:', data.top_gainers);
    console.log('Losers:', data.top_losers);
    console.log('Most Active:', data.most_actively_traded);
  });
```
**Returns:** Top 20 gainers, losers, most active
**Limit:** 25 calls/day (very limited!)
**Get Key:** https://www.alphavantage.co/support/#api-key

#### **B. Sector Performance**
```javascript
const url = 'https://www.alphavantage.co/query?function=SECTOR&apikey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Sector performance (real-time, 1D, 5D, 1M, 3M, YTD, 1Y, 3Y, 5Y, 10Y)

#### **C. Global Market Status**
```javascript
const url = 'https://www.alphavantage.co/query?function=MARKET_STATUS&apikey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Global market open/close status

---

### **4. IEX Cloud (FREE Tier)**

#### **A. Most Active Stocks**
```javascript
const url = 'https://cloud.iexapis.com/stable/stock/market/list/mostactive?token=YOUR_TOKEN';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** Most active stocks
**Free Tier:** 50,000 messages/month
**Get Token:** https://iexcloud.io/console/tokens

#### **B. Gainers**
```javascript
const url = 'https://cloud.iexapis.com/stable/stock/market/list/gainers?token=YOUR_TOKEN';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```

#### **C. Losers**
```javascript
const url = 'https://cloud.iexapis.com/stable/stock/market/list/losers?token=YOUR_TOKEN';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```

#### **D. Market News**
```javascript
const url = 'https://cloud.iexapis.com/stable/stock/market/news/last/10?token=YOUR_TOKEN';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```

---

### **5. Polygon.io (FREE Tier)**

#### **A. Market Status**
```javascript
const url = 'https://api.polygon.io/v1/marketstatus/now?apiKey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Free Tier:** 5 calls/minute
**Get Key:** https://polygon.io/

#### **B. Grouped Daily Bars**
```javascript
const url = 'https://api.polygon.io/v2/aggs/grouped/locale/us/market/stocks/2024-10-29?apiKey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data));
```
**Returns:** All stocks' daily performance

---

### **6. CoinGecko (Crypto - FREE)**

#### **A. Trending Coins**
```javascript
const url = 'https://api.coingecko.com/api/v3/search/trending';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.coins));
```
**Returns:** Trending cryptocurrencies
**No API key required!**

#### **B. Global Crypto Data**
```javascript
const url = 'https://api.coingecko.com/api/v3/global';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.data));
```
**Returns:** Total market cap, BTC dominance, etc.

---

### **7. NewsAPI.org (FREE Tier)**

#### **A. Top Business Headlines**
```javascript
const url = 'https://newsapi.org/v2/top-headlines?category=business&country=us&apiKey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.articles));
```
**Free Tier:** 100 requests/day
**Get Key:** https://newsapi.org/register

#### **B. Search Financial News**
```javascript
const url = 'https://newsapi.org/v2/everything?q=stock+market&sortBy=publishedAt&apiKey=YOUR_KEY';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.articles));
```

---

### **8. FRED API (Federal Reserve - FREE)**

#### **A. Economic Indicators**
```javascript
// Already implemented! ✅
const url = 'https://api.stlouisfed.org/fred/series/observations?series_id=GDP&api_key=YOUR_KEY&file_type=json';

fetch(url)
  .then(res => res.json())
  .then(data => console.log(data.observations));
```

**Available Indicators:**
- `GDP` - Gross Domestic Product
- `UNRATE` - Unemployment Rate
- `CPIAUCSL` - Consumer Price Index (Inflation)
- `DFF` - Federal Funds Rate
- `T10Y2Y` - 10Y-2Y Treasury Spread
- `STLFSI4` - Financial Stress Index ✅ (already using)

---

## 🎯 **Recommended Implementation Strategy**

### **Phase 1: Use What We Have** ✅
```
✅ RapidAPI FMP - Market Movers
✅ RapidAPI FMP - Sector Performance
✅ Fear & Greed Index
✅ Alpha Vantage - Market Regime
✅ FRED - Financial Stress
```

### **Phase 2: Add Yahoo Finance (FREE)**
```
1. Trending Stocks
2. Market Indices (S&P, DOW, NASDAQ)
3. Real-time Quotes
```

### **Phase 3: Add Finnhub (FREE)**
```
1. Market News with Sentiment
2. Company News
3. Market Status
```

### **Phase 4: Add NewsAPI (FREE)**
```
1. Business Headlines
2. Financial News Search
```

---

## 📊 **Comparison Table**

| API | Free Tier | Rate Limit | Best For |
|-----|-----------|------------|----------|
| **Yahoo Finance** | Unlimited* | Unofficial | Quotes, Indices, Trending |
| **Finnhub** | Yes | 60/min | News, Sentiment |
| **Alpha Vantage** | Yes | 25/day | Gainers/Losers (backup) |
| **IEX Cloud** | 50k/month | Good | Market Movers |
| **Polygon.io** | Yes | 5/min | Market Status |
| **CoinGecko** | Unlimited | Good | Crypto Data |
| **NewsAPI** | 100/day | Limited | News Headlines |
| **FRED** | Unlimited | Excellent | Economic Data ✅ |
| **RapidAPI FMP** | Limited | Good | Market Movers ✅ |

---

## 🚀 **Quick Implementation Code**

### **Yahoo Finance - Market Indices**
```typescript
async getMarketIndices() {
  const url = 'https://query1.finance.yahoo.com/v6/finance/quote?symbols=^GSPC,^DJI,^IXIC,^VIX';
  
  const response = await axios.get(url);
  const quotes = response.data.quoteResponse.result;
  
  return {
    sp500: quotes.find(q => q.symbol === '^GSPC'),
    dow: quotes.find(q => q.symbol === '^DJI'),
    nasdaq: quotes.find(q => q.symbol === '^IXIC'),
    vix: quotes.find(q => q.symbol === '^VIX')
  };
}
```

### **Finnhub - Market News**
```typescript
async getMarketNews() {
  const url = `https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`;
  
  const response = await axios.get(url);
  return response.data.slice(0, 10); // Top 10 news
}
```

---

## ✅ **Summary**

### **Currently Using (FREE):**
- ✅ Fear & Greed Index
- ✅ FRED Economic Data
- ✅ Alpha Vantage (Market Regime)

### **Currently Using (RapidAPI):**
- ✅ Market Movers (Gainers/Losers/Active)
- ✅ Sector Performance
- ✅ Historical Sector Data

### **Recommended Additions (FREE):**
1. **Yahoo Finance** - Market indices, trending stocks
2. **Finnhub** - Market news with sentiment
3. **NewsAPI** - Business headlines

### **Not Needed (Premium):**
- ❌ Economic Indicators (use FRED instead)
- ❌ Treasury Rates (use FRED instead)
- ❌ Social Sentiment (premium only)
- ❌ Institutional Data (premium only)

---

**You have a great mix of free and RapidAPI endpoints! The current implementation is solid.** 🚀
