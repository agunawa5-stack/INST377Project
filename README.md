# FinSight

Hello! This is FinSight, a INST377 group project. FinSight allows users can search up a company, see its basic info and stock price history, look at SEC filings, and save or remove companies from a shared list. We started with the Week 13 template and used StockFit for company data and Supabase for the saved list.

Live website: https://inst-377-project-pi.vercel.app/

## Target browsers

This site is mainly designed for desktop web browsers, including Chrome, Edge, Firefox, and Safari. Mobile use has not been tested.

[Developer Manual](#developer-manual)

## Developer Manual

This is for developers who want to set up the app and keep working on it. The backend is in `index.js`. The frontend pages, scripts, CSS, and images are in `public`.

### Installation

Install Git and a current Node.js LTS version with npm. You also need a StockFit token and a Supabase project.

Clone the repo and install the dependencies:

```bash
git clone https://github.com/agunawa5-stack/INST377Project.git
cd INST377Project
npm ci
```

Chart.js and Tabulator load from links in `research.html` when the page opens.

In Supabase, you need to enable the Data API and run `supabase.sql` in the SQL Editor and it will create the saved company table and gives the backend permission to read, add, and remove rows.

Create a file called `.env` in the project file and add your keys:

```dotenv
STOCK_FIT_API_KEY=your_stockfit_token
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_private_supabase_server_key
```

Use a Supabase secret/service-role key for the backend. Do not put real keys in GitHub or the frontend by using gitignore.

### Running the app

From the main project folder, run:

```bash
npm start
```

Open http://localhost:3000 and go to Research. The server uses port 3000. Nodemon restarts it when watched server files change. Refresh the browser for frontend changes. Press Ctrl+C to stop the server.

For Vercel, import the GitHub repo with the root directory set to `./`, keep `vercel.json`, and add the same three environment variables in the project settings before deploying.

### Testing

We have not written any automated tests. `npm test` is still the template placeholder and will return an error.

To test manually, run the app and check navigation, search suggestions, company results, the chart, filing filters and links, and saving/removing companies. Refresh after saving or removing to check that the change stayed in the database. Use a ticker that was not already saved for the test. Try an invalid ticker and a smaller screen too. Repeat these checks on the live site.

### API endpoints

These routes are in `index.js`. Our API routes return JSON.

- **GET `/`**: opens the Home page.
- **GET `/api/company?symbol=AAPL`**: gets the company profile from StockFit.
- **GET `/api/prices?symbol=AAPL`**: gets stock price history at monthly resolution for the chart.
- **GET `/api/filings?symbol=AAPL&type=10-K`**: gets up to 25 filings for the selected company and report type.
- **GET `/api/company-suggestions?q=aa`**: gets up to five matching stocks for the search dropdown.
- **GET `/api/saved-companies`**: gets saved tickers and their save times from Supabase, newest first.
- **POST `/api/saved-companies`**: saves a ticker sent as JSON, like `{"symbol":"AAPL"}`, with `Content-Type: application/json`. Returns the saved row with status `201`. A duplicate returns `409`.
- **DELETE `/api/saved-companies/:symbol`**: removes that ticker from Supabase, for example `/api/saved-companies/AAPL`. Returns the removed symbol. A ticker that is not saved returns `404`.

The company, price, and filing routes need a `symbol`. For filings, `type` can be `10-K`, `10-Q`, `8-K`, or empty for all filings. If left out, it defaults to `10-K`. An empty suggestions query returns an empty array.

The server also serves the other pages and files from `public`. There are no PUT or PATCH routes.

### Known bugs and limitations

- Quickly changing searches or filters can show older results if an earlier request finishes later. Suggestions can also reopen after Escape while a request is loading.
- Saving an invalid ticker format can return a general database error instead of a specific validation message.
- The About page has two sections with the same `project-team` ID.
- The saved list is shared by all visitors. There are no personal accounts.
- The table only loads the first 25 filings for each selection. Available data depends on our StockFit plan and company coverage. Prices may be delayed.

### Future development

- Fix the request timing, dropdown closing, ticker validation, and duplicate HTML ID.
- Add automated tests and finish testing the target browsers.
- Let users load more filings and click a saved ticker to search for it again.
