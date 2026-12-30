import express from "express";

import {
  saveEmailSettings,
  getEmailSettings,
  deleteEmailSettings
} from "../services/emailSettingsService.js";


const router =
  express.Router();


/* ============================================================
   GET EMAIL SETTINGS
============================================================ */

router.get(
  "/",
  (req, res) => {

    try {

      const settings =
        getEmailSettings();


      if (!settings) {

        return res.json({

          success: true,

          configured: false,

          settings: null

        });

      }


      /*
       * Never send the SMTP password
       * back to the frontend.
       */

      return res.json({

        success: true,

        configured: true,

        settings: {

          smtpHost:
            settings.smtpHost,

          smtpPort:
            settings.smtpPort,

          smtpUsername:
            settings.smtpUsername,

          managerEmail:
            settings.managerEmail

        }

      });

    } catch (error) {

      return res.status(500).json({

        success: false,

        message:
          error.message

      });

    }

  }
);


/* ============================================================
   SAVE EMAIL SETTINGS
============================================================ */

router.post(
  "/",
  (req, res) => {

    try {

      const {

        smtpHost,

        smtpPort,

        smtpUsername,

        smtpPassword,

        managerEmail

      } = req.body;


      /* ------------------------------------------------------
         VALIDATION
      ------------------------------------------------------ */

      if (!smtpHost) {

        return res.status(400).json({

          success: false,

          message:
            "SMTP host is required."

        });

      }


      if (!smtpPort) {

        return res.status(400).json({

          success: false,

          message:
            "SMTP port is required."

        });

      }


      if (!smtpUsername) {

        return res.status(400).json({

          success: false,

          message:
            "SMTP username is required."

        });

      }


      if (!smtpPassword) {

        return res.status(400).json({

          success: false,

          message:
            "SMTP password is required."

        });

      }


      if (!managerEmail) {

        return res.status(400).json({

          success: false,

          message:
            "Manager email is required."

        });

      }


      /* ------------------------------------------------------
         SAVE
      ------------------------------------------------------ */

      saveEmailSettings({

        smtpHost,

        smtpPort,

        smtpUsername,

        smtpPassword,

        managerEmail

      });


      return res.status(200).json({

        success: true,

        message:
          "Email settings saved successfully."

      });

    } catch (error) {

      console.error(
        "Email settings error:",
        error
      );


      return res.status(500).json({

        success: false,

        message:
          "Failed to save email settings.",

        error:
          error.message

      });

    }

  }
);


/* ============================================================
   DELETE EMAIL SETTINGS
============================================================ */

router.delete(
  "/",
  (req, res) => {

    try {

      deleteEmailSettings();


      return res.json({

        success: true,

        message:
          "Email settings removed successfully."

      });

    } catch (error) {

      return res.status(500).json({

        success: false,

        message:
          "Failed to remove email settings.",

        error:
          error.message

      });

    }

  }
);


export default router;