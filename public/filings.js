let filingsTable;

// Gets filings for the displayed company and the report type selected in the dropdown.
async function loadFilings(symbol) {
  const message = document.getElementById('filings-message');
  message.textContent = 'Loading SEC filings…';

  const filingType = document.getElementById('filing-type').value;

  try {
    const response = await fetch(
    `/api/filings?symbol=${encodeURIComponent(symbol)}&type=${encodeURIComponent(filingType)}`
    );

    if (!response.ok) {
      throw new Error('Unable to load SEC filings.');
    }

    const result = await response.json();

    // Removes the old table before showing another set of filings.
    if (filingsTable) {
        filingsTable.destroy();
    }

// Tabulator handles sorting and shows 10 rows per page from the filings we already loaded.
    filingsTable = new Tabulator('#filings-table', {
    data: result.data,
    layout: 'fitColumns',
    pagination: 'local',
    paginationSize: 10,
    placeholder: 'No filings available.',
    initialSort: [
        { column: 'dateFiled', dir: 'desc' }
    ],
    columns: [
        {
        title: 'Date filed',
        field: 'dateFiled',
        sorter: 'string'
        },
        {
        title: 'Form',
        field: 'type'
        },
        {
        title: 'Accession number',
        field: 'accessionNumber',
        widthGrow: 2
        },
        {
        title: 'Document',
        field: 'url',
        formatter: 'link',
        formatterParams: {
            label: 'View filing',
            target: '_blank'
        },
        headerSort: false
        }
    ]
    });
    message.textContent = '';
  } catch (error) {
    console.error('Filings failed:', error.message);
    message.textContent = 'SEC filings are unavailable. Please try again.';
  }
}

// Reloads the current company filings when the report type changes.
document.getElementById('filing-type').addEventListener('change', () => {
  const symbol = document.getElementById('metric-symbol').textContent.trim();

  if (symbol && symbol !== '—') {
    loadFilings(symbol);
  }
});