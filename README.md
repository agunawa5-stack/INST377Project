# FinSight

FinSight is an INST377 group project for researching public companies. It uses the Week 13 Node.js template, StockFit for company information and SEC filing data, and Supabase for a shared saved-company list.

## Pages

- **Home:** introduction and a link to start researching.
- **Research:** company search and autocomplete, profile cards, a Chart.js price-history chart, a Tabulator SEC-filings table, and saving or removing ticker symbols.
- **About:** purpose, intended audience, data sources, and limitations.
- **Help:** instructions for using the app.

## Current limitations

- The saved-company list is shared by all visitors; there are no personal accounts.
- The chart shows historical adjusted closing prices, not revenue, net income, or real-time quotes. Any delay notice is displayed with the chart.
- The filings table fetches up to 25 records per selected company and report type; table pagination only browses those loaded records.
- Available data depends on StockFit coverage and subscription limits. Some original SEC documents use XML formatting.
- FinSight is an educational research tool and does not provide investment advice.

The final README still needs the supported-browser list and developer manual, including setup, server startup, testing, endpoint documentation, and the development roadmap.
