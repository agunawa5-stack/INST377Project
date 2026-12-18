// This is for the backend. The page calls these routes, and they talk to StockFit or Supabase.
const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
// Load the keys from .env file locally, but Vercel will provide them through environment settings.
dotenv.config();

// Read JSON sent by the Save button and serve the HTML, CSS, images, and browser scripts from public.
app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase, keys are in .env so frontend doesnt see the keys.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);


// Opens the site starts on Home.
app.get('/', (req, res) => {
  res.sendFile('public/index.html', { root: __dirname });
});

// Gets the company profile for the ticker passed in the URL, like ?symbol=AAPL.
app.get('/api/company', async (req, res) => {
  const symbol = req.query.symbol;

// Stop if the ticker is missing or blank instead of sending a request to StockFit.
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

    // The server adds the API token, so the frontend never has to send the key.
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
  
// Gets price history separately so the chart can load after the company profile.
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
    // Asks StockFit for its monthly resolution and keep the returned timestamps for the chart.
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


// The Save button sends a ticker in the request body to add it to our shared database list.
app.post('/api/saved-companies', async (req, res) => {
  const symbol = req.body?.symbol;

    if (typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({
      error: 'A company symbol is required.'
    });
  }

  const normalizedSymbol = symbol.trim().toUpperCase();

  // Returns the inserted row  and lets the page know the save actually worked.
  const { data, error } = await supabase
  .from('saved_companies')
  .insert([{ symbol: normalizedSymbol }])
  .select();

  if (error) {
    // The ticker is the primary key, so trying to save it again gives this duplicate error.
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

// Reads the saved tickers from Supabase, newest first. 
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


// Get filings for the company and report type selected on the Research page.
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
  // We fetch up to 25 filings, the table page buttons only look at these loaded records.
  url.searchParams.set('pageSize', '25');
 
  const filingType = req.query.type ?? '10-K';
  const allowedTypes = ['', '10-K', '10-Q', '8-K'];

  // Only accept the report types our dropdown supports.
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

// Searchs StockFit for five stocks that matches the user's input as they type a name or ticker.
app.get('/api/company-suggestions', async (req, res) => {
  const query = req.query.q;

  // The browser to have five default suggestions.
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

// The remove button puts its ticker in the path, like /api/saved-companies/AAPL.
app.delete('/api/saved-companies/:symbol', async (req, res) => {
  const symbol = req.params.symbol.trim().toUpperCase();

  // Matches the ticker format before trying to remove anything.
  if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) {
    return res.status(400).json({ error: 'A valid company symbol is required.' });
  }

  try {
    // Filter by this one symbol so removing a company doesn't delete the whole list.
    const { data, error } = await supabase
      .from('saved_companies')
      .delete()
      .eq('symbol', symbol)
      .select('symbol');

    if (error) {
      console.error('Remove company failed:', error.message);
      return res.status(500).json({ error: 'Unable to remove company.' });
    }

    // No deleted row means this ticker was already absent from the shared list.
    if (data.length === 0) {
      return res.status(404).json({ error: 'Company is not saved.' });
    }

    return res.json({ symbol: data[0].symbol });
  } catch (error) {
    console.error('Remove company failed:', error.message);
    return res.status(500).json({ error: 'Unable to remove company.' });
  }
});


// Starts the local Node server so we can open the app on localhost:3000.
app.listen(port, () => {
  console.log(`App is available on port: ${port}`);

});