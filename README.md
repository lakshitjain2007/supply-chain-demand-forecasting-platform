# Nexus AI · Supply chain demand forecasting

**How much should each store order for next week?** Nexus compares seven days of sales predictions from XGBoost, LSTM and Prophet. It groups stores with similar sales patterns and uses the XGBoost forecast, safety stock and available stock to suggest order quantities.

[Open the live demo](https://nexus-forecast-lakshit.vercel.app/) · [Sample CSVs](examples/) · [Local setup](#run-locally) · [Data and API guide](docs/guide.md)

![Eight synthetic stores, 24 February to 2 March 2025. Friday has the highest forecast sales. Five stores need stock, with Store 6 requiring the largest order.](docs/sample-forecast.svg)

## Try a forecast

The demo uses a shared workspace. **Use synthetic data only.** Each upload replaces the previous results. Run locally for a separate workspace.

1. Download [sales history](examples/sales.csv), [holidays](examples/holidays.csv) and [inventory](examples/inventory.csv). On GitHub, open each file and choose **Download raw file**.
2. Select **New forecast**, choose all three files, then select **Upload and forecast**. The models run in sequence, so the first run can take several minutes.
3. Compare the models in **Demand forecasting**. Check **Store clustering** for similar stores, then review **Purchase orders** and download the PDF.

### How to read the results

In the sample run, Store 6 had **15,859.91** in forecast demand, **1,170** in safety stock and **10,000** in available stock. Rounding the shortfall up gives a suggested order of **7,030**. Store 3 already had enough stock, so its order was **0**.

Use the same units for sales and inventory. If sales are recorded as revenue, convert them to quantities before using the suggestions for purchasing. The app does not send orders to suppliers.

## Run locally

Use Node.js 22 and Docker for the steps below. The backend image includes Python and the model dependencies. [Native Windows setup](docs/guide.md#windows-without-docker) is also available.

```sh
git clone https://github.com/lakshitjain2007/supply-chain-demand-forecasting-platform.git
cd supply-chain-demand-forecasting-platform
docker build -t nexus-api ./backend
docker run --rm -p 127.0.0.1:5000:5000 nexus-api
```

Keep the API running. Open a second terminal in the repository root.

```sh
cd frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Open [localhost:5173](http://localhost:5173) and check [API health](http://localhost:5000/api/health). Start with **New forecast** on a fresh install. Stopping the container removes its uploads and results.

**Optional Gemini features** · The forecast assistant and chart commentary require a server-side key. The three forecast models, clustering and order calculation run independently of Gemini. See [configuration](docs/guide.md#configuration).

## Inside the project

| Area | Implementation |
| --- | --- |
| [Web app](frontend/src/) | React, Vite and Chart.js for uploads, comparisons and order review |
| [API](backend/route/) | Express handles multipart uploads, results and PDF downloads |
| [Forecast pipeline](backend/services/pipelineService.js) | Node.js starts the Python runners and coordinates output files |
| [Models](backend/python_ml/) | XGBoost and Keras LSTM inference, per-store Prophet fitting and hierarchical clustering |
| [Replenishment](backend/services/poService.js) | Matches inventory to store forecasts and calculates suggested orders |

The [data and API guide](docs/guide.md) covers CSV columns, local configuration, deployment and the limits of the shared demo.
