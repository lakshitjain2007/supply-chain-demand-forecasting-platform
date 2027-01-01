# Data and API guide

[Back to Nexus AI](../README.md)

## Input files

Use UTF-8 CSVs with a header row and dates in `YYYY-MM-DD` format. The [example files](../examples/) contain eight fictional stores, 56 days of sales and a calendar that extends through the forecast week. Keep the column names and capitalisation shown in those files.

| Upload | Columns | What to check |
| --- | --- | --- |
| [Sales history](../examples/sales.csv) | `Store`, `Date`, `DayOfWeek`, `Sales`, `Customers`, `Open`, `Promo`, `StateHoliday`, `SchoolHoliday`, `StoreType`, `Assortment`, `CompetitionDistance`, `CompetitionOpenSinceMonth`, `CompetitionOpenSinceYear`, `Promo2`, `Promo2SinceWeek`, `Promo2SinceYear`, `PromoInterval`, `IsPromo2Active` | Use one row per store per day. Monday is 1 and Sunday is 7. The LSTM uses a 30-day window. |
| [Holidays](../examples/holidays.csv) | `Date`, `StateHoliday`, `SchoolHoliday` | Use one row per date. Include the seven days after the last sales date. |
| [Inventory](../examples/inventory.csv) | `Store_ID`, `Safety_Stock`, `Available_Stock` | Include each store once. Match `Store_ID` to `Store` in the sales file. Missing inventory defaults to zero and can inflate orders. |

Use several stores with the same date range so the clustering step has enough observations. In the sample, history ends on 23 February 2025. The forecast runs from 24 February through 2 March 2025, regardless of the date you run it.

### What the pipeline computes

The API saves the three inputs under `backend/uploads/`. XGBoost and LSTM use the bundled models. Prophet fits a model for each store. Hierarchical clustering groups the stores using features such as sales variability and promotion activity. Results go to `backend/model_outputs/`.

For each store, the order quantity is `ceil(max(0, sum of seven XGBoost predictions + safety stock − available stock))`. The other models are available for comparison. The sample demonstrates the calculation and does not measure model accuracy.

## Configuration

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Frontend | API base including `/api`. Defaults to `http://localhost:5000/api`. |
| `PORT` | Backend | HTTP port, normally 5000 locally. |
| `FRONTEND_URL` | Backend | Additional browser origin allowed by CORS, without a trailing slash. |
| `PYTHON_EXECUTABLE` | Backend | Python interpreter for native installs. Leave unset in Docker. |
| `GEMINI_API_KEY` | Backend | Optional credential for the assistant and chart commentary. |
| `GEMINI_MODEL` | Backend | Optional model identifier available to your Google project. |

Use [backend/.env.example](../backend/.env.example) and [frontend/.env.example](../frontend/.env.example) as templates. Save local values in the corresponding `.env` files. Keep keys out of browser variables and Git. Restart the relevant server after editing its environment.

To enable Gemini in Docker, create `backend/.env` with just the Gemini settings and use this command in place of the default run command.

```sh
docker run --rm --env-file backend/.env -p 127.0.0.1:5000:5000 nexus-api
```

With Gemini enabled, the app can send questions and forecast context to Google. Leave it disabled when working with sensitive data. A missing-key warning is expected when starting without Gemini.

## Windows without Docker

Run these commands in PowerShell from the repository root with Python 3.12 and Node.js installed. A short environment path helps avoid Windows path-length errors during TensorFlow installation.

```powershell
Set-Location backend
py -3.12 -m venv "$HOME\scdfp-ml"
$env:PYTHON_EXECUTABLE = "$HOME\scdfp-ml\Scripts\python.exe"
& $env:PYTHON_EXECUTABLE -m pip install -r requirements.txt
& $env:PYTHON_EXECUTABLE -m pip check
npm ci
npm start
```

The PowerShell variable lasts for this terminal session. For future sessions, put the full interpreter path in `backend/.env` or set it again before starting the backend. Follow the [frontend instructions](../README.md#run-locally) in a second terminal.

## API reference

Paths below are relative to `http://localhost:5000/api`.

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Check that the web server responds. This does not run the models. |
| `POST /upload` | Submit multipart files named `sales`, `holidays` and `inventory`. Starts a new run and replaces the previous data. |
| `GET /forecast` | Read predictions from all three models. |
| `GET /clustering` | Read assignments, cluster summaries and chart data. |
| `GET /purchase-orders` | Read suggested quantities by store. |
| `GET /purchase-orders/pdf` | Download a purchase order report. |
| `POST /ai-assistant/ask` | Ask a question with a JSON body such as `{"question":"Which store needs the largest order?"}`. Requires Gemini. |

## Deployment and privacy

The hosted frontend runs on Vercel with `frontend` as its root. The Render service builds the Dockerfile in `backend`. Configure the deployed API URL in Vercel and the frontend origin and optional Gemini settings in Render. The hosted service uses the `deployment` branch. Check changes on `main` before promoting them.

The demo has a single shared workspace. Files can disappear when the service restarts. Avoid overlapping runs. Before using real business data or offering the service to multiple users, add authentication, isolate inputs and results per user, limit requests and remove sensitive log output.

## Troubleshooting

- **Empty dashboard** — Upload all three files and wait for the pipeline to finish. An online health endpoint alone does not mean results exist.
- **Forecast fails** — Check the first error in the backend terminal. Verify the CSV headers, daily history and selected Python environment.
- **Prophet fails on Windows** — If CmdStan reports a Windows DLL error, try the [Docker setup](../README.md#run-locally). An empty Prophet result can produce a later `ForecastSales` error.
- **Assistant unavailable** — Verify the backend Gemini settings, restart the service and check the configured model's availability. Never include a key in an issue or screenshot.
