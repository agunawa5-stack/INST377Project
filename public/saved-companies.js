const saveButton = document.getElementById('save-btn');

saveButton.addEventListener('click', async () => {
  const symbol = document
    .getElementById('metric-symbol')
    .textContent
    .trim();

  const message = document.getElementById('saved-message');
saveButton.disabled = true;
message.textContent = 'Saving…';

try {
  const response = await fetch('/api/saved-companies', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ symbol })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'Unable to save company.');
  }
  
  await loadSavedCompanies();
  message.textContent = `${symbol} saved successfully.`;
} catch (error) {
  message.textContent = error.message;
} finally {
  saveButton.disabled = false;
}
});

async function loadSavedCompanies() {
  const list = document.getElementById('saved-list');
  const message = document.getElementById('saved-message');

  message.textContent = 'Loading saved companies…';

  try {
    const response = await fetch('/api/saved-companies');
    const companies = await response.json();

    if (!response.ok) {
      throw new Error(companies.error || 'Unable to load saved companies.');
    }

    list.replaceChildren();

    for (const company of companies) {
      const ticker = document.createElement('span');
      ticker.textContent = company.symbol;
      list.appendChild(ticker);
    }

    message.textContent = companies.length === 0
      ? 'No companies saved yet.'
      : '';
  } catch (error) {
    message.textContent = error.message;
  }
}

loadSavedCompanies();