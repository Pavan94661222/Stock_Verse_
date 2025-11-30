import express from 'express';
import axios from 'axios';

const router = express.Router();

// RapidAPI Configuration
const RAPIDAPI_CONFIG = {
  apiKey: '277a3090d0msh1ea5017ea7defbfp103410jsnde62c85a672b',
  host: 'apidojo-yahoo-finance-v1.p.rapidapi.com',
  baseUrl: 'https://apidojo-yahoo-finance-v1.p.rapidapi.com'
};

const getHeaders = () => ({
  'x-rapidapi-key': RAPIDAPI_CONFIG.apiKey,
  'x-rapidapi-host': RAPIDAPI_CONFIG.host
});

// 1. Get Market Summary
router.get('/summary', async (req, res) => {
  try {
    const { region = 'US' } = req.query;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/market/v2/get-summary`,
      {
        params: { region },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Market summary error:', error.message);
    res.status(500).json({ error: 'Failed to fetch market summary' });
  }
});

// Get Stock Candles (for Technical Analysis)
router.get('/candles/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { range = '3mo', interval = '1d' } = req.query;
    
    console.log(`📊 Fetching candles for ${symbol} from Yahoo Finance...`);
    
    const response = await axios.get(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`,
      {
        params: { range, interval },
        timeout: 10000
      }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('Candles fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch candle data' });
  }
});

// Get Economic Calendar Events
router.post('/calendar/events', async (req, res) => {
  try {
    const { region = 'US', size = 100, offset = 0 } = req.query;
    const filters = req.body || [];
    
    console.log(`📅 Fetching economic calendar events for ${region}...`);
    console.log('Request filters:', JSON.stringify(filters, null, 2));
    
    const options = {
      method: 'POST',
      url: `${RAPIDAPI_CONFIG.baseUrl}/calendar/get-events`,
      params: {
        entityIdType: 'earnings',
        region: region,
        lang: 'en-US',
        includeFields: 'ticker,companyshortname,eventname,startdatetime,startdatetimetype,epsestimate,epsactual,epssurprisepct,timeZoneShortName,gmtOffsetMilliSeconds',
        sortField: 'startdatetime',
        size: size.toString(),
        offset: offset.toString()
      },
      headers: {
        'x-rapidapi-key': RAPIDAPI_CONFIG.apiKey,
        'x-rapidapi-host': RAPIDAPI_CONFIG.host,
        'Content-Type': 'application/json'
      },
      data: filters,
      timeout: 15000
    };
    
    console.log('Request options:', JSON.stringify(options, null, 2));
    
    const response = await axios.request(options);
    
    console.log('✅ API Response received');
    console.log('Response structure:', JSON.stringify(response.data, null, 2).substring(0, 500));
    
    // Parse the response structure: finance.result[0].documents[0].rows
    const financeData = response.data?.finance?.result?.[0];
    
    if (!financeData) {
      console.error('❌ No finance data in response');
      console.error('Full response:', JSON.stringify(response.data, null, 2));
      return res.status(500).json({ 
        error: 'Invalid API response structure',
        details: 'No finance data found',
        responseStructure: response.data
      });
    }
    
    const documents = financeData?.documents?.[0];
    
    if (!documents) {
      console.error('❌ No documents in response');
      return res.status(500).json({ 
        error: 'Invalid API response structure',
        details: 'No documents found'
      });
    }
    
    const columns = documents?.columns || [];
    const rows = documents?.rows || [];
    
    console.log(`Found ${columns.length} columns and ${rows.length} rows`);
    
    // Map rows to objects with column names
    const events = rows.map(row => {
      const event = {};
      columns.forEach((col, index) => {
        event[col.id] = row[index];
      });
      return event;
    });
    
    console.log(`✅ Fetched ${events.length} earnings events`);
    
    res.json({
      events: {
        events,
        total: financeData?.total || 0
      }
    });
  } catch (error) {
    console.error('❌ Economic calendar error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
    res.status(500).json({ 
      error: 'Failed to fetch economic calendar events',
      details: error.response?.data?.message || error.message,
      status: error.response?.status
    });
  }
});

// 2. Get Market Movers
router.get('/movers', async (req, res) => {
  try {
    const { region = 'US', count = 10 } = req.query;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/market/v2/get-movers`,
      {
        params: { region, lang: 'en-US', start: 0, count },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Market movers error:', error.message);
    res.status(500).json({ error: 'Failed to fetch market movers' });
  }
});

// 3. Get Trending Tickers
router.get('/trending', async (req, res) => {
  try {
    const { region = 'US' } = req.query;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/market/get-trending-tickers`,
      {
        params: { region },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Trending tickers error:', error.message);
    res.status(500).json({ error: 'Failed to fetch trending tickers' });
  }
});

// 4. Get Quotes
router.get('/quotes', async (req, res) => {
  try {
    const { symbols, region = 'US' } = req.query;
    if (!symbols) {
      return res.status(400).json({ error: 'Symbols parameter is required' });
    }
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/market/v2/get-quotes`,
      {
        params: { region, symbols },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Quotes error:', error.message);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

// 5. Get Spark Data
router.get('/spark', async (req, res) => {
  try {
    const { symbols, interval = '1m', range = '1d' } = req.query;
    if (!symbols) {
      return res.status(400).json({ error: 'Symbols parameter is required' });
    }
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/market/get-spark`,
      {
        params: { symbols, interval, range },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Spark data error:', error.message);
    res.status(500).json({ error: 'Failed to fetch spark data' });
  }
});

// 6. Get Recommendations
router.get('/recommendations/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/stock/v2/get-recommendations`,
      {
        params: { symbol },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Recommendations error:', error.message);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

// 7. Get Upgrades/Downgrades
router.get('/upgrades-downgrades/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { region = 'US' } = req.query;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/stock/v3/get-upgrades-downgrades`,
      {
        params: { symbol, region, lang: 'en-US' },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Upgrades/Downgrades error:', error.message);
    res.status(500).json({ error: 'Failed to fetch upgrades/downgrades' });
  }
});

// 8. Get Screener Stocks
router.get('/screener', async (req, res) => {
  try {
    const { scrIds = 'MOST_ACTIVES', count = 25 } = req.query;
    const response = await axios.get(
      `${RAPIDAPI_CONFIG.baseUrl}/screeners/get-symbols-by-predefined`,
      {
        params: { scrIds, start: 0, count },
        headers: getHeaders(),
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Screener error:', error.message);
    res.status(500).json({ error: 'Failed to fetch screener stocks' });
  }
});

export default router;
