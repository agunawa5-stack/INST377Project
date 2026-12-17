const searchForm = document.getElementById('search-form');
const statusMessage = document.getElementById('status');

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const symbol = document
    .getElementById('ticker')
    .value
    .trim()
    .toUpperCase();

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

        document.getElementById('metric-sector').textContent =
        company.sector || 'Not available';

        document.getElementById('metric-industry').textContent =
        company.industry || 'Not available';

        document.getElementById('results').classList.remove('hidden');
        statusMessage.textContent = `Showing results for ${symbol}.`;

        } catch (error) {
            console.error('Search failed:', error.message);
            statusMessage.textContent =
            'Could not load company information. Check the ticker and try again.';
        }
});