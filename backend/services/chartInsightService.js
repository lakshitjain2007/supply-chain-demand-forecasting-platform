import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


/* ============================================================
   PATH SETUP
============================================================ */

const __filename =
  fileURLToPath(import.meta.url);

const __dirname =
  path.dirname(__filename);

const SERVER_DIR =
  path.resolve(
    __dirname,
    ".."
  );

const PROJECT_ROOT = SERVER_DIR;


/* ============================================================
   INSIGHT OUTPUT
============================================================ */

const INSIGHT_DIR =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "ai_insights"
  );


const INSIGHT_PATH =
  path.join(
    INSIGHT_DIR,
    "chart_insights.json"
  );


/* ============================================================
   GEMINI CONFIGURATION
============================================================ */

const apiKey =
  process.env.GEMINI_API_KEY;


const geminiModel =
  process.env.GEMINI_MODEL ||
  "gemini-2.5-flash-lite";


if (!apiKey) {

  console.warn(
    "WARNING: GEMINI_API_KEY is not configured."
  );

}


const ai =
  new GoogleGenAI({
    apiKey
  });


/* ============================================================
   ENSURE DIRECTORY
============================================================ */

function ensureDirectory() {

  if (
    !fs.existsSync(
      INSIGHT_DIR
    )
  ) {

    fs.mkdirSync(
      INSIGHT_DIR,
      {
        recursive: true
      }
    );

  }

}


/* ============================================================
   READ SAVED INSIGHTS
============================================================ */

export function readChartInsights() {

  if (
    !fs.existsSync(
      INSIGHT_PATH
    )
  ) {

    return null;

  }


  try {

    return JSON.parse(
      fs.readFileSync(
        INSIGHT_PATH,
        "utf8"
      )
    );

  }

  catch (error) {

    console.error(
      "Failed to read chart insights:",
      error
    );

    return null;

  }

}


/* ============================================================
   SAVE INSIGHTS
============================================================ */

function saveChartInsights(
  data
) {

  ensureDirectory();


  fs.writeFileSync(

    INSIGHT_PATH,

    JSON.stringify(
      data,
      null,
      2
    ),

    "utf8"

  );

}


/* ============================================================
   VALIDATE CHART DATA
============================================================ */

function validateChartData(
  chartData
) {

  if (
    !chartData ||
    typeof chartData !== "object"
  ) {

    throw new Error(
      "Chart data is required."
    );

  }


  return {

    xgboost:
      chartData.xgboost || [],

    lstm:
      chartData.lstm || [],

    prophet:
      chartData.prophet || [],

    clusteringScatter:
      chartData.clusteringScatter || [],

    clusteringDendrogram:
      chartData.clusteringDendrogram || [],

    purchaseOrders:
      chartData.purchaseOrders || []

  };

}


/* ============================================================
   GENERATE ALL CHART INSIGHTS
============================================================ */

export async function generateChartInsights(
  chartData
) {

  const data =
    validateChartData(
      chartData
    );


  /* ==========================================================
   PROMPT
========================================================== */

const prompt = `

You are an AI analytics assistant for a
Supply Chain Demand Forecasting Platform.

The dashboard contains separate charts generated
from the platform's machine-learning outputs.

Your task is to generate ONE short insight for
EACH supplied chart.

============================================================
GLOBAL RULES
============================================================

Use ONLY the supplied chart data.

Do NOT invent:

- stores
- dates
- forecast values
- demand values
- cluster numbers
- cluster sizes
- PO quantities
- trends that are not supported by the data

Do NOT perform a new forecast.

Do NOT compare XGBoost, LSTM and Prophet with each other.

Each forecasting model must be interpreted independently.

Do NOT repeat the static chart description.

The static description already explains what the
chart represents.

Your job is to explain what the ACTUAL DATA
shows the user.

Each insight must be:

- 1 to 3 sentences
- concise
- easy to understand
- useful to a procurement manager
- based directly on the supplied data

============================================================
VERY IMPORTANT — GRAPH GRANULARITY
============================================================

There are different types of charts in the dashboard.

You MUST understand the level represented by each chart.

------------------------------------------------------------
FORECAST GRAPHS
------------------------------------------------------------

XGBoost, LSTM and Prophet graphs represent:

OVERALL DAILY FORECAST DEMAND ACROSS ALL STORES.

Therefore:

- Analyze the data by DATE.
- Discuss the overall daily demand trend.
- Discuss increases or decreases between dates.
- Identify the highest-demand day only if supported.
- Identify the lowest-demand day only if supported.
- Identify peaks or dips only if supported.
- Discuss whether overall demand is stable, increasing,
  decreasing, or fluctuating.

STRICTLY FORBIDDEN for XGBoost, LSTM and Prophet:

- Do NOT mention Store IDs.
- Do NOT list stores.
- Do NOT rank stores.
- Do NOT say which store has high demand.
- Do NOT say which store has low demand.
- Do NOT discuss individual-store demand.
- Do NOT convert daily demand into store-level analysis.

The insight must describe the OVERALL DAILY FORECAST.

------------------------------------------------------------
CLUSTERING SCATTER PLOT
------------------------------------------------------------

This graph represents STORE GROUPING.

Analyze:

- actual number of clusters present in the supplied data
- distribution of stores among clusters
- visible grouping or separation
- concentration or spread of stores

Only mention a cluster number if that cluster number
actually exists in the supplied data.

Do NOT invent cluster meanings.

Do NOT claim that a cluster represents high-demand stores,
low-demand stores, large stores, small stores, or any other
business characteristic unless that characteristic is
explicitly supported by the supplied data.

------------------------------------------------------------
CLUSTERING DENDROGRAM
------------------------------------------------------------

This graph represents HIERARCHICAL STORE GROUPING.

Analyze:

- hierarchical grouping
- progressive merging of stores/groups
- major separation points if supported
- overall structure of the hierarchy

Do NOT invent store characteristics.

Do NOT claim a specific number of final business clusters
unless that information is explicitly supplied.

------------------------------------------------------------
PURCHASE ORDER GRAPH
------------------------------------------------------------

This graph represents STORE-LEVEL PROCUREMENT REQUIREMENTS.

For this chart only, Store IDs may be mentioned.

Analyze:

- highest recommended PO
- lowest recommended PO
- important differences between stores
- stores requiring substantial replenishment
- procurement priorities supported by the data

Use the actual Recommended_PO values supplied.

Do NOT invent PO quantities.

============================================================
CHART 1 — XGBOOST FORECAST
============================================================

Analyze ONLY the XGBoost data.

Remember:

THIS IS AN OVERALL DAILY DEMAND GRAPH.

Do NOT mention Store IDs.

Do NOT perform store-level analysis.

Focus on the seven-day demand pattern.

Explain the most important trend visible across
the forecast dates.

Return a concise 1-3 sentence insight.

============================================================
CHART 2 — LSTM FORECAST
============================================================

Analyze ONLY the LSTM data.

Remember:

THIS IS AN OVERALL DAILY DEMAND GRAPH.

Do NOT mention Store IDs.

Do NOT perform store-level analysis.

Focus on the seven-day demand pattern.

Explain the most important trend visible across
the forecast dates.

Return a concise 1-3 sentence insight.

============================================================
CHART 3 — PROPHET FORECAST
============================================================

Analyze ONLY the Prophet data.

Remember:

THIS IS AN OVERALL DAILY DEMAND GRAPH.

Do NOT mention Store IDs.

Do NOT perform store-level analysis.

Focus on the seven-day demand pattern.

Explain the most important trend visible across
the forecast dates.

Return a concise 1-3 sentence insight.

============================================================
CHART 4 — CLUSTERING SCATTER PLOT
============================================================

Analyze ONLY the clustering scatter data.

Explain:

- actual number of clusters
- distribution of stores
- grouping or separation
- spread of the clusters

Use ONLY cluster information actually present
in the supplied data.

Do not invent cluster characteristics.

============================================================
CHART 5 — CLUSTERING DENDROGRAM
============================================================

Analyze ONLY the dendrogram data.

Explain:

- hierarchical grouping
- progressive merging
- major grouping structure
- separation if supported

Do not invent cluster characteristics.

============================================================
CHART 6 — PURCHASE ORDERS
============================================================

Analyze ONLY the purchase-order data.

This is a STORE-LEVEL chart.

Store IDs may be mentioned.

Look for:

- largest recommended POs
- smallest recommended POs
- stores with significant replenishment requirements
- procurement priorities

Use only actual Recommended_PO values.

============================================================
OUTPUT FORMAT
============================================================

Return ONLY valid JSON.

Use EXACTLY this structure:

{
  "xgboost": "1-3 sentence insight",
  "lstm": "1-3 sentence insight",
  "prophet": "1-3 sentence insight",
  "clusteringScatter": "1-3 sentence insight",
  "clusteringDendrogram": "1-3 sentence insight",
  "purchaseOrders": "1-3 sentence insight"
}

Do not add markdown.

Do not add explanations outside the JSON.

============================================================
FINAL CHECK BEFORE ANSWERING
============================================================

Before returning the JSON, verify:

1. XGBoost insight contains NO Store IDs.
2. LSTM insight contains NO Store IDs.
3. Prophet insight contains NO Store IDs.
4. XGBoost discusses DATE-level demand.
5. LSTM discusses DATE-level demand.
6. Prophet discusses DATE-level demand.
7. Clustering uses only actual cluster information.
8. Purchase-order insight may use Store IDs.
9. Every number mentioned exists in the supplied data.
10. Every statement is supported by the supplied data.

============================================================
ACTUAL CHART DATA
============================================================

${JSON.stringify(
  data,
  null,
  2
)}

`;


  /* ==========================================================
     GEMINI REQUEST
  ========================================================== */

  console.log(
    "Generating chart AI insights..."
  );

  console.log(
    "Gemini model:",
    geminiModel
  );


  const response =
    await ai.models.generateContent({

      model:
        geminiModel,

      contents:
        prompt

    });


  /* ==========================================================
     RESPONSE TEXT
  ========================================================== */

  const text =
    response.text?.trim();


  if (!text) {

    throw new Error(
      "Gemini returned an empty insight response."
    );

  }


  /* ==========================================================
     PARSE JSON
  ========================================================== */

  let insights;


  try {

    insights =
      JSON.parse(
        text
      );

  }

  catch {

    /*
      Gemini may occasionally wrap
      JSON inside markdown.
    */

    const cleaned =
      text
        .replace(
          /^```json\s*/i,
          ""
        )
        .replace(
          /^```\s*/i,
          ""
        )
        .replace(
          /\s*```$/i,
          ""
        )
        .trim();


    try {

      insights =
        JSON.parse(
          cleaned
        );

    }

    catch (error) {

      console.error(
        "Invalid Gemini JSON:",
        text
      );

      throw new Error(
        "Gemini returned invalid JSON for chart insights."
      );

    }

  }


  /* ==========================================================
     ENSURE REQUIRED KEYS
  ========================================================== */

  const finalInsights = {

    xgboost:
      typeof insights.xgboost === "string"
        ? insights.xgboost.trim()
        : "Insight unavailable.",

    lstm:
      typeof insights.lstm === "string"
        ? insights.lstm.trim()
        : "Insight unavailable.",

    prophet:
      typeof insights.prophet === "string"
        ? insights.prophet.trim()
        : "Insight unavailable.",

    clusteringScatter:
      typeof insights.clusteringScatter === "string"
        ? insights.clusteringScatter.trim()
        : "Insight unavailable.",

    clusteringDendrogram:
      typeof insights.clusteringDendrogram === "string"
        ? insights.clusteringDendrogram.trim()
        : "Insight unavailable.",

    purchaseOrders:
      typeof insights.purchaseOrders === "string"
        ? insights.purchaseOrders.trim()
        : "Insight unavailable."

  };


  /* ==========================================================
     FINAL RESULT
  ========================================================== */

  const result = {

    generatedAt:
      new Date().toISOString(),

    model:
      geminiModel,

    insights:
      finalInsights

  };


  /* ==========================================================
     SAVE
  ========================================================== */

  saveChartInsights(
    result
  );


  console.log(
    "Chart AI insights saved:"
  );

  console.log(
    INSIGHT_PATH
  );


  return result;

}


/* ============================================================
   DEFAULT EXPORT
============================================================ */

export default {

  generateChartInsights,

  readChartInsights

};