import express from "express";
import multer from "multer";

import {
  saveUploadedFiles,
  runForecastPipeline
}
from "../services/pipelineService.js";

import {
  generateChartInsights
}
from "../services/chartInsightService.js";

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


const router = express.Router();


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
   GENERATED OUTPUT PATHS
============================================================ */

/* ============================================================
   GENERATED GRAPH OUTPUT PATHS
============================================================ */

const XGBOOST_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "xgboost",
    "store_forecast.csv"
  );

const LSTM_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "lstm",
    "store_forecast.csv"
  );

const PROPHET_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "prophet",
    "prophet_store_forecast.csv"
  );

const CLUSTER_SCATTER_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "hierarchical",
    "hierarchical_scatter_data.csv"
  );

const CLUSTER_DENDROGRAM_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "hierarchical",
    "hierarchical_dendrogram.json"
  );

const PO_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "purchase_orders",
    "weekly_po.json"
  );


/* ============================================================
   MULTER
============================================================ */

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 100 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {

    if (
      file.mimetype === "text/csv" ||
      file.originalname
        .toLowerCase()
        .endsWith(".csv")
    ) {

      cb(null, true);

    } else {

      cb(
        new Error(
          "Only CSV files are allowed."
        )
      );

    }

  }

});


/* ============================================================
   READ JSON
============================================================ */

function readJSON(filePath) {

  if (
    !fs.existsSync(filePath)
  ) {

    return [];

  }


  try {

    return JSON.parse(
      fs.readFileSync(
        filePath,
        "utf8"
      )
    );

  } catch (error) {

    console.error(
      "Failed to read JSON:",
      error
    );

    return [];

  }

}


/* ============================================================
   CSV PARSER
============================================================ */

function parseCSV(text) {

  const lines =
    text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter(
        line =>
          line.trim() !== ""
      );


  if (
    lines.length < 2
  ) {

    return [];

  }


  const headers =
    lines[0]
      .split(",")
      .map(
        header =>
          header
            .trim()
            .replace(
              /^"|"$/g,
              ""
            )
      );


  return lines
    .slice(1)
    .map(line => {

      const values = [];

      let current = "";

      let insideQuotes =
        false;


      for (
        const char of line
      ) {

        if (
          char === '"'
        ) {

          insideQuotes =
            !insideQuotes;

        } else if (
          char === "," &&
          !insideQuotes
        ) {

          values.push(
            current
          );

          current = "";

        } else {

          current += char;

        }

      }


      values.push(
        current
      );


      const row = {};


      headers.forEach(
        (
          header,
          index
        ) => {

          row[header] =
            (
              values[index] ||
              ""
            )
              .trim()
              .replace(
                /^"|"$/g,
                ""
              );

        }
      );


      return row;

    });

}


/* ============================================================
   READ CSV
============================================================ */

function readCSV(filePath) {

  if (
    !fs.existsSync(filePath)
  ) {

    return [];

  }


  try {

    const text =
      fs.readFileSync(
        filePath,
        "utf8"
      );


    return parseCSV(
      text
    );

  } catch (error) {

    console.error(
      "Failed to read CSV:",
      error
    );

    return [];

  }

}


/* ============================================================
   BUILD CHART DATA FOR AI INSIGHTS
============================================================ */

function buildChartData() {

  console.log(
    "Reading generated graph data..."
  );


  const xgboost =
    readCSV(
      XGBOOST_PATH
    );


  const lstm =
    readCSV(
      LSTM_PATH
    );


  const prophet =
    readCSV(
      PROPHET_PATH
    );


  const clusteringScatter =
    readCSV(
      CLUSTER_SCATTER_PATH
    );


  const clusteringDendrogram =
    readJSON(
      CLUSTER_DENDROGRAM_PATH
    );


  const purchaseOrders =
    readJSON(
      PO_PATH
    );


  console.log(
    "XGBoost records:",
    xgboost.length
  );


  console.log(
    "LSTM records:",
    lstm.length
  );


  console.log(
    "Prophet records:",
    prophet.length
  );


  console.log(
    "Clustering scatter records:",
    clusteringScatter.length
  );


  console.log(
    "Dendrogram loaded:",
    clusteringDendrogram
      ? "yes"
      : "no"
  );


  console.log(
    "Purchase order records:",
    Array.isArray(purchaseOrders)
      ? purchaseOrders.length
      : "object"
  );


  return {

    xgboost,

    lstm,

    prophet,

    clusteringScatter,

    clusteringDendrogram,

    purchaseOrders

  };

}



/* ============================================================
   POST /api/upload
============================================================ */

router.post(
  "/",

  upload.fields([
    {
      name: "sales",
      maxCount: 1
    },

    {
      name: "holidays",
      maxCount: 1
    },

    {
      name: "inventory",
      maxCount: 1
    }
  ]),

  async (req, res) => {

    try {

      console.log("");

      console.log(
        "======================================"
      );

      console.log(
        " DATA UPLOAD STARTED"
      );

      console.log(
        "======================================"
      );


      const salesFile =
        req.files?.sales?.[0];


      const holidayFile =
        req.files?.holidays?.[0];


      const inventoryFile =
        req.files?.inventory?.[0];


      /* ------------------------------------------------------
         VALIDATION
      ------------------------------------------------------ */

      if (!salesFile) {

        return res.status(400).json({

          success: false,

          message:
            "Sales history CSV is required."

        });

      }


      if (!holidayFile) {

        return res.status(400).json({

          success: false,

          message:
            "Holiday CSV is required."

        });

      }


      if (!inventoryFile) {

        return res.status(400).json({

          success: false,

          message:
            "Current inventory status CSV is required."

        });

      }


      console.log(
        "Sales file:",
        salesFile.originalname
      );


      console.log(
        "Holiday file:",
        holidayFile.originalname
      );


      console.log(
        "Inventory file:",
        inventoryFile.originalname
      );


      /* ------------------------------------------------------
         SAVE FILES
      ------------------------------------------------------ */

      const savedFiles =
        saveUploadedFiles(
          salesFile,
          holidayFile,
          inventoryFile
        );


      console.log(
        "✓ Input files saved"
      );


      /* ------------------------------------------------------
         RUN PIPELINE
      ------------------------------------------------------ */

      const pipelineResult =
        await runForecastPipeline();


      console.log("");

      console.log(
        "✓ Forecasting pipeline completed."
      );


      /* ======================================================
         GENERATE AI CHART INSIGHTS
         
         IMPORTANT:
         This runs AFTER the forecast pipeline.
         
         It runs only for this fresh upload.
         
         AI failure does NOT break the forecast pipeline.
      ====================================================== */

      let chartInsights = null;


      try {

        console.log("");

        console.log(
          "======================================"
        );

        console.log(
          " GENERATING AI CHART INSIGHTS"
        );

        console.log(
          "======================================"
        );


        const chartData =
          buildChartData();
        
        console.log(
  "AI CHART DATA KEYS:",
  Object.keys(chartData)
);


        chartInsights =
          await generateChartInsights(
            chartData
          );


        console.log(
          "✓ AI chart insights generated successfully."
        );

      } catch (aiError) {

        console.error(
          "AI chart insight generation failed:",
          aiError.message
        );

        /*
          Do NOT throw this error.

          Forecasting has already succeeded.
        */

      }


      /* ------------------------------------------------------
         RESPONSE
      ------------------------------------------------------ */

      return res.status(200).json({

        success: true,

        message:
          "Files uploaded and forecasting pipeline completed successfully.",


        files: {

          sales:
            salesFile.originalname,

          holidays:
            holidayFile.originalname,

          inventory:
            inventoryFile.originalname

        },


        pipeline:
          pipelineResult,


        chartInsights: {

          generated:
            Boolean(
              chartInsights
            )

        }

      });

    }


    catch (error) {

      console.error("");

      console.error(
        "======================================"
      );

      console.error(
        " UPLOAD / PIPELINE ERROR"
      );

      console.error(
        "======================================"
      );


      console.error(
        error
      );


      return res.status(500).json({

        success: false,

        message:
          "Upload or forecast generation failed.",

        error:
          error.message

      });

    }

  }

);


/* ============================================================
   ERROR HANDLER
============================================================ */

router.use(
  (error, req, res, next) => {

    console.error(
      "Upload error:",
      error
    );


    return res.status(400).json({

      success: false,

      message:
        error.message ||
        "File upload failed."

    });

  }
);


export default router;