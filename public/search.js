// Gets company info from our backend and shows it on the Research page.
const searchForm = document.getElementById('search-form');
const statusMessage = document.getElementById('status');

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const symbol = document
    .getElementById('ticker')
    .value
    .trim()
    .toUpperCase();

  // Hides the old results while the new company is loading.
  statusMessage.textContent = 'Searching…';
  document.getElementById('results').classList.add('hidden');
    try {
        const response = await fetch(
            `/api/company?symbol=${encodeURIComponent(symbol)}`
        );

        const company = await response.json();

        if (!response.ok) {
            throw new Error(company.error || 'Company lookup failed.');
        }

        document.getElementById('company-name').textContent =
        company.name || symbol;

        document.getElementById('metric-symbol').textContent =
        symbol;

        updateSaveButton();

        document.getElementById('metric-sector').textContent =
        company.sector || 'Not available';

        document.getElementById('metric-industry').textContent =
        company.industry || 'Not available';

        document.getElementById('results').classList.remove('hidden');
        statusMessage.textContent = `Showing results for ${symbol}.`;
        // Loads the chart and filings separately so each can show its own error if needed.
        loadPriceChart(symbol);
        loadFilings(symbol);

        } catch (error) {
            console.error('Search failed:', error.message);
            statusMessage.textContent =
            'Could not load company information. Check the ticker and try again.';
        }
});

// Gets price history and turns the dates and prices into a Chart.js line chart.
async function loadPriceChart(symbol) {
  const chartMessage = document.getElementById('financial-message');

  chartMessage.textContent = 'Loading price history…';

  try {
    const response = await fetch(
      `/api/prices?symbol=${encodeURIComponent(symbol)}`
    );

    if (!response.ok) {
      throw new Error('Price lookup failed.');
    }

    const priceHistory = await response.json();

    const canvas = document.getElementById('financial-chart');

    // Removes the old chart before drawing the next company.
    Chart.getChart(canvas)?.destroy();

    if (!Array.isArray(priceHistory.data) || priceHistory.data.length === 0) {
        chartMessage.textContent = 'No price history is available.';
    return;
    }

    const dates = priceHistory.data.map(([timestamp, price]) => {
        return new Date(timestamp).toISOString().slice(0, 10);
    });

    const prices = priceHistory.data.map(([timestamp, price]) => {
    return price;
    });

    new Chart(canvas, {
    type: 'line',

    data: {
        labels: dates,
        datasets: [
        {
            label: `${symbol} adjusted closing price (USD)`,
            data: prices,
            borderColor: '#267a58',
            pointRadius: 2
        }
        ]
    },

    options: {
        responsive: true,
        maintainAspectRatio: false
    }
    });

    chartMessage.textContent = priceHistory.delayNotice || '';
  } catch (error) {
    console.error('Price lookup failed:', error.message);

    chartMessage.textContent =
      'Price history is unavailable. Please try again later.';
  }
}