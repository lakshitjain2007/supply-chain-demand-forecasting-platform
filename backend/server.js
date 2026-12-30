import "dotenv/config";

import express from "express";
import cors from "cors";
// import dotenv from "dotenv";
import path from "path";
import fs from "fs";

import forecastRoute from "./route/forecastRoute.js";
import clusteringRoute from "./route/clusteringRoute.js";
import uploadRoute from "./route/uploadRoute.js";
import purchaseOrderRoute from "./route/purchaseOrderRoute.js";
import aiAssistantRoute from "./route/aiAssistantRoute.js";
import chartInsightRoute from "./route/chartInsightRoute.js";
import emailSettingsRoute from "./route/emailSettingsRoute.js";
// dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;



console.log(
  "Gemini API key loaded:",
  Boolean(process.env.GEMINI_API_KEY)
);

/* ============================================================
   MIDDLEWARE
============================================================ */

app.use(
  cors({
    origin: [
    "http://localhost:5173",
    "https://scdfp-frontend.vercel.app"
    ],
    credentials: true
  })
);

app.use(express.json());
app.use(
  express.urlencoded({
    extended: true
  })
);

app.use(
  "/api/ai-assistant/chart-insights",
  chartInsightRoute
);

app.use(
  "/api/email-settings",
  emailSettingsRoute
);

/* ============================================================
   UPLOAD DIRECTORY
============================================================ */

const uploadDir = path.resolve(
  process.cwd(),
  process.env.UPLOAD_DIR || "./uploads"
);

if (!fs.existsSync(uploadDir)) {

  fs.mkdirSync(uploadDir, {
    recursive: true
  });

}


/* ============================================================
   UPLOAD API
============================================================ */

app.use(
  "/api/upload",
  uploadRoute
);


/* ============================================================
   HEALTH CHECK
============================================================ */

app.get(
  "/api/health",
  (req, res) => {

    res.json({

      success: true,

      message:
        "Supply Chain Forecasting API is running",

      server:
        "online",

      mongodb:
        "not_required"

    });

  }
);


/* ============================================================
   FORECAST API
============================================================ */

app.use(
  "/api/forecast",
  forecastRoute
);


/* ============================================================
   CLUSTERING API
============================================================ */

app.use(
  "/api/clustering",
  clusteringRoute
);


/* ============================================================
   PURCHASE ORDER API
============================================================ */

app.use(
  "/api/purchase-orders",
  purchaseOrderRoute
);


/* ============================================================
   AI FORECAST ASSISTANT API
============================================================ */

app.use(
  "/api/ai-assistant",
  aiAssistantRoute
);


/* ============================================================
   ROOT
============================================================ */

app.get(
  "/",
  (req, res) => {

    res.json({

      message:
        "Supply Chain Demand Forecasting API",

      status:
        "running"

    });

  }
);


/* ============================================================
   404 HANDLER
============================================================ */

app.use(
  (req, res) => {

    res.status(404).json({

      success: false,

      message:
        `Route not found: ${req.method} ${req.originalUrl}`

    });

  }
);


/* ============================================================
   ERROR HANDLER
============================================================ */

app.use(
  (err, req, res, next) => {

    console.error(
      "Backend error:",
      err
    );

    res.status(500).json({

      success: false,

      message:
        err.message ||
        "Internal server error"

    });

  }
);


/* ============================================================
   START SERVER
============================================================ */

app.listen(
  PORT,
  () => {

    console.log("");

    console.log(
      "======================================"
    );

    console.log(
      " Supply Chain Forecasting Backend"
    );

    console.log(
      "======================================"
    );

    console.log(
      ` Server:  http://localhost:${PORT}`
    );

    console.log(
      ` Health:  http://localhost:${PORT}/api/health`
    );

    console.log(
      ` Forecast: http://localhost:${PORT}/api/forecast`
    );

    console.log(
      ` Clustering: http://localhost:${PORT}/api/clustering`
    );

    console.log(
      ` Purchase Orders: http://localhost:${PORT}/api/purchase-orders`
    );

    console.log(
      ` AI Assistant: http://localhost:${PORT}/api/ai-assistant`
    );

    console.log(
      " MongoDB: Not required"
    );

    console.log(
      "======================================"
    );

    console.log("");

  }
);