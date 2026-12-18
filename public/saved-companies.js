// Handles adding and removing companies from the shared saved list.
const saveButton = document.getElementById('save-btn');
const savedMessage = document.getElementById('saved-message');
const savedList = document.getElementById('saved-list');
let savedSymbols = new Set();
let savingCompany = false;

// Checks if the displayed company is saved and updates the star and button text.
function updateSaveButton() {
  const symbol = document.getElementById('metric-symbol').textContent.trim();
  const saved = savedSymbols.has(symbol);
  const star = document.createElement('span');
  star.className = 'save-star';
  star.textContent = saved ? '★' : '☆';
  star.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.textContent = saved ? 'Saved company' : 'Save company';
  saveButton.replaceChildren(star, label);
  saveButton.classList.toggle('is-saved', saved);
  saveButton.setAttribute('aria-pressed', String(saved));
  saveButton.disabled = savingCompany || saved || !symbol || symbol === '—';
}

// Sends the ticker to our save route, then reloads the saved list.
saveButton.addEventListener('click', async () => {
  const symbol = document.getElementById('metric-symbol').textContent.trim();
  if (!symbol || symbol === '—' || savedSymbols.has(symbol) || savingCompany) return;

  savingCompany = true;
  updateSaveButton();
  savedMessage.textContent = 'Saving…';

  try {
    const response = await fetch('/api/saved-companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol })
    });
    const result = await response.json();
    // A 409 means the company is already saved, so we can still refresh the list.
    if (!response.ok && response.status !== 409) {
      throw new Error(result.error || 'Unable to save company.');
    }

    savedSymbols.add(symbol);
    updateSaveButton();
    if (await loadSavedCompanies()) {
      savedMessage.textContent = response.status === 409
        ? `${symbol} is already saved.`
        : `${symbol} saved successfully.`;
    }
  } catch (error) {
    savedMessage.textContent = error.message;
  } finally {
    savingCompany = false;
    updateSaveButton();
  }
});

// Sends a DELETE request for one ticker and removes it from the page after it succeeds.
async function removeSavedCompany(symbol, button, item) {
  button.disabled = true;
  savedMessage.textContent = `Removing ${symbol}…`;

  try {
    const response = await fetch(
      `/api/saved-companies/${encodeURIComponent(symbol)}`,
      { method: 'DELETE' }
    );
    const result = await response.json();
    // A 404 means it is already gone from the database, so remove it from this page too.
    if (!response.ok && response.status !== 404) {
      throw new Error(result.error || 'Unable to remove company.');
    }

    savedSymbols.delete(symbol);
    item.remove();
    updateSaveButton();
    savedMessage.textContent = savedSymbols.size === 0
      ? 'No companies saved yet.'
      : `${symbol} removed from saved companies.`;
  } catch (error) {
    savedMessage.textContent = error.message;
    button.disabled = false;
  }
}

// Gets the saved tickers from Supabase through our backend and displays their remove buttons.
async function loadSavedCompanies() {
  savedMessage.textContent = 'Loading saved companies…';

  try {
    const response = await fetch('/api/saved-companies');
    const companies = await response.json();
    if (!response.ok) {
      throw new Error(companies.error || 'Unable to load saved companies.');
    }

    savedSymbols = new Set(companies.map(company => company.symbol));
    savedList.replaceChildren();

    for (const company of companies) {
      const item = document.createElement('span');
      item.className = 'saved-company';
      const ticker = document.createElement('span');
      ticker.className = 'saved-ticker';
      ticker.textContent = company.symbol;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-company';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${company.symbol} from saved companies`);
      remove.addEventListener('click', () => {
        removeSavedCompany(company.symbol, remove, item);
      });
      item.append(ticker, remove);
      savedList.appendChild(item);
    }

    updateSaveButton();
    savedMessage.textContent = companies.length === 0 ? 'No companies saved yet.' : '';
    return true;
  } catch (error) {
    savedMessage.textContent = error.message;
    return false;
  }
}

updateSaveButton();
loadSavedCompanies();
