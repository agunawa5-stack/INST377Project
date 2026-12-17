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

    const company = await stockfitResponse.json();

    if (!stockfitResponse.ok) {
      return res.status(stockfitResponse.status).json({
        error: company.error || 'Company lookup failed.'
      });
    }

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

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);

});
