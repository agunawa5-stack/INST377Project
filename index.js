const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);


app.get('/', (req, res) => {
  res.sendFile('public/index.html', { root: __dirname });
});

app.get('/api/company', async (req, res) => {
  const symbol = req.query.symbol;

  if (typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({
      error: 'A company symbol is required.'
    });
  }

  try {
    const url = new URL(
      'https://api.stockfit.io/v1/api/company/details'
    );

    url.searchParams.set('symbol', symbol.trim().toUpperCase());

    const stockfitResponse = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.STOCK_FIT_API_KEY}`
      }
    });

    console.log(
      'StockFit response:',
      stockfitResponse.status,
      stockfitResponse.headers.get('content-type')
    );

    if (!stockfitResponse.ok) {
      return res.status(stockfitResponse.status).json({
        error: `StockFit returned HTTP ${stockfitResponse.status}.`
      });
    }

    const company = await stockfitResponse.json();
    return res.json(company);
    } catch (error) {
      console.error(
        'StockFit failure:',
        error.name,
        error.cause?.code || error.code || 'no error code'
      );

      return res.status(502).json({
        error: 'Unable to retrieve company information from StockFit.'
      });
    }
    });
  
app.get('/api/prices', async (req, res) => {
  const symbol = req.query.symbol;

  if (typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({
      error: 'A company symbol is required.'
    });
  }

  try {
    const url = new URL(
      'https://api.stockfit.io/v1/api/price/history'
    );

    url.searchParams.set('symbol', symbol.trim().toUpperCase());
    url.searchParams.set('resolution', '1mo');
    
    const stockfitResponse = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.STOCK_FIT_API_KEY}`
      }
    });

    console.log(
      'StockFit response:',
      stockfitResponse.status,
      stockfitResponse.headers.get('content-type')
    );

    if (!stockfitResponse.ok) {
    return res.status(stockfitResponse.status).json({
      error: `StockFit returned HTTP ${stockfitResponse.status}.`
    });
    }

    const prices = await stockfitResponse.json();
    return res.json(prices);

    } catch (error) {
      console.error(
        'StockFit failure:',
        error.name,
        error.cause?.code || error.code || 'no error code'
      );

      return res.status(502).json({
        error: 'Unable to retrieve historical prices from StockFit.'
      });
    }
    });


app.post('/api/saved-companies', async (req, res) => {
  const symbol = req.body?.symbol;

    if (typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({
      error: 'A company symbol is required.'
    });
  }

  const normalizedSymbol = symbol.trim().toUpperCase();

  const { data, error } = await supabase
  .from('saved_companies')
  .insert([{ symbol: normalizedSymbol }])
  .select();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: `${normalizedSymbol} is already saved.`
      });
    }

    console.error('Save company failed:', error.message);

    return res.status(500).json({
      error: 'Unable to save company.'
    });
  }

  return res.status(201).json(data);

});

app.get('/api/saved-companies', async (req, res) => {
  const { data, error } = await supabase
    .from('saved_companies')
    .select('symbol, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Load saved companies failed:', error.message);

    return res.status(500).json({
      error: 'Unable to load saved companies.'
    });
  }

  return res.json(data);
});


app.get('/api/filings', async (req, res) => {
  const symbol = req.query.symbol;

  if (typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({
      error: 'A company symbol is required.'
    });
  }

  try {
  const url = new URL(
    'https://api.stockfit.io/v1/api/filings'
  );

  url.searchParams.set('symbol', symbol.trim().toUpperCase());
  url.searchParams.set('page', '1');
  url.searchParams.set('pageSize', '25');
 
  const filingType = req.query.type ?? '10-K';
  const allowedTypes = ['', '10-K', '10-Q', '8-K'];

  if (!allowedTypes.includes(filingType)) {
    return res.status(400).json({
      error: 'Invalid filing type.'
    });
  }

  if (filingType !== '') {
    url.searchParams.set('type', filingType);
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${process.env.STOCK_FIT_API_KEY}`
    }
  });

  if (!response.ok) {
    return res.status(response.status).json({
      error: 'Unable to load SEC filings.'
    });
  }

  const filings = await response.json();
  return res.json(filings);
  } catch (error) {
    console.error('Filings lookup failed:', error.message);

    return res.status(502).json({
      error: 'Unable to retrieve filings from StockFit.'
    });
  }
});

app.get('/api/company-suggestions', async (req, res) => {
  const query = req.query.q;

  if (typeof query !== 'string' || !query.trim()) {
    return res.json([]);
  }

  const url = new URL(
    'https://api.stockfit.io/v1/api/lookup/search'
  );

  url.searchParams.set('searchString', query.trim());
  url.searchParams.set('type', 'stock');
  url.searchParams.set('limit', '5');

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.STOCK_FIT_API_KEY}`
      }
    });

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Company suggestions are unavailable.'
      });
    }

    const companies = await response.json();
    return res.json(companies);
  } catch (error) {
    console.error('Company suggestions failed:', error.message);

    return res.status(502).json({
      error: 'Unable to retrieve company suggestions.'
    });
  }
});

app.delete('/api/saved-companies/:symbol', async (req, res) => {
  const symbol = req.params.symbol.trim().toUpperCase();

  if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) {
    return res.status(400).json({ error: 'A valid company symbol is required.' });
  }

  try {
    const { data, error } = await supabase
      .from('saved_companies')
      .delete()
      .eq('symbol', symbol)
      .select('symbol');

    if (error) {
      console.error('Remove company failed:', error.message);
      return res.status(500).json({ error: 'Unable to remove company.' });
    }

    if (data.length === 0) {
      return res.status(404).json({ error: 'Company is not saved.' });
    }

    return res.json({ symbol: data[0].symbol });
  } catch (error) {
    console.error('Remove company failed:', error.message);
    return res.status(500).json({ error: 'Unable to remove company.' });
  }
});


app.listen(port, () => {
  console.log(`App is available on port: ${port}`);

});