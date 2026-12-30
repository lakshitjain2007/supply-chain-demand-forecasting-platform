import express from "express";

import {
  generateChartInsights,
  readChartInsights
} from "../services/chartInsightService.js";


const router =
  express.Router();


/* ============================================================
   GET SAVED INSIGHTS
============================================================ */

router.get("/", (req, res) => {

  try {

    const data =
      readChartInsights();

    if (!data) {

      return res.json({

        success: true,

        generated: false,

        insights: null

      });

    }


    return res.json({

      success: true,

      generated: true,

      ...data

    });

  } catch (error) {

    console.error(
      "Chart insight GET error:",
      error
    );

    return res.status(500).json({

      success: false,

      message:
        "Failed to load chart insights."

    });

  }

});


/* ============================================================
   GENERATE INSIGHTS
============================================================ */

router.post(
  "/generate",
  async (req, res) => {

    try {

      const {
        chartData
      } = req.body;


      if (!chartData) {

        return res.status(400).json({

          success: false,

          message:
            "chartData is required."

        });

      }


      const result =
        await generateChartInsights(
          chartData
        );


      return res.json({

        success: true,

        generated: true,

        ...result

      });

    } catch (error) {

      console.error(
        "Chart insight generation error:",
        error
      );


      return res.status(500).json({

        success: false,

        message:
          "Failed to generate chart insights.",

        error:
          error.message

      });

    }

  }
);


export default router;