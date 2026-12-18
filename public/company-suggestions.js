// Shows these five companies when the search input is empty.
const suggestedCompanies = [
  { name: 'Apple', symbol: 'AAPL' },
  { name: 'Microsoft', symbol: 'MSFT' },
  { name: 'Nvidia', symbol: 'NVDA' },
  { name: 'Amazon', symbol: 'AMZN' },
  { name: 'Alphabet / Google', symbol: 'GOOGL' }
];

const companyInput = document.getElementById('ticker');
const suggestionsPanel = document.getElementById('company-suggestions');

let suggestionsTimer;

// Creates the dropdown rows. Clicking a company fills its ticker and runs the search.
function showCompanySuggestions(companies) {
  suggestionsPanel.replaceChildren();

  for (const company of companies) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'company-option';

    const name = document.createElement('strong');
    name.textContent = company.name;

    const symbol = document.createElement('span');
    symbol.textContent = company.symbol;

    button.append(name, symbol);

    button.addEventListener('click', () => {
      companyInput.value = company.symbol;
      suggestionsPanel.classList.add('hidden');

      document.getElementById('search-form').requestSubmit();
    });

    suggestionsPanel.appendChild(button);
  }

  suggestionsPanel.classList.toggle('hidden', companies.length === 0);
}

// Gets matching companies from StockFit through our backend as the user types.
async function updateCompanySuggestions() {
  const query = companyInput.value.trim();

  if (!query) {
    showCompanySuggestions(suggestedCompanies);
    return;
  }

  try {
    const response = await fetch(
      `/api/company-suggestions?q=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error('Unable to load suggestions.');
    }

    const companies = await response.json();

    // Ignores older results if the input changed or if the user leaves the search box.
    if (
      companyInput.value.trim() !== query ||
      document.activeElement !== companyInput
    ) {
      return;
    }

    showCompanySuggestions(companies);
  } catch (error) {
    console.error('Suggestions failed:', error.message);
    suggestionsPanel.classList.add('hidden');
  }
}

companyInput.addEventListener('focus', updateCompanySuggestions);

// Waits 100 ms after typing before asking for matches, instead of sending every keystroke.
companyInput.addEventListener('input', () => {
  clearTimeout(suggestionsTimer);

  suggestionsPanel.classList.add('hidden');

  suggestionsTimer = setTimeout(() => {
    updateCompanySuggestions();
  }, 100);
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.company-search')) {
    suggestionsPanel.classList.add('hidden');
  }
});

companyInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    suggestionsPanel.classList.add('hidden');
  }
});

document.getElementById('search-form').addEventListener('submit', () => {
  suggestionsPanel.classList.add('hidden');
});