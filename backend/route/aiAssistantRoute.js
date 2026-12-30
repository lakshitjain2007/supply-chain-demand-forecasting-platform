import express from "express";

import {
  askGemini
} from "../services/aiAssistantService.js";


const router =
  express.Router();


/* ============================================================
   POST /api/ai-assistant/ask
============================================================ */

router.post(
  "/ask",
  async (req, res) => {

    try {

      const {
        question,
        context
      } = req.body;


      /* --------------------------------------------------------
         VALIDATION
      -------------------------------------------------------- */

      if (
        !question ||
        !question.trim()
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Question is required."

        });

      }


      /* --------------------------------------------------------
         ASK GEMINI
      -------------------------------------------------------- */

      const answer =
        await askGemini(
          question,
          context || {}
        );


      /* --------------------------------------------------------
         RESPONSE
      -------------------------------------------------------- */

      return res.status(200).json({

        success: true,

        answer

      });

    } catch (error) {

      console.error(
        "Gemini error:",
        error
      );


      return res.status(500).json({

        success: false,

        message:
          "AI assistant failed to generate a response.",

        error:
          error.message

      });

    }

  }
);


/* ============================================================
   EXPORT
============================================================ */

export default router;