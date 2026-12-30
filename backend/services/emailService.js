import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import {
  getEmailSettings
} from "./emailSettingsService.js";


/* ============================================================
   PATHS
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

const PROJECT_ROOT =
  path.resolve(
    SERVER_DIR,
    ".."
  );


const PO_JSON_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "purchase_orders",
    "weekly_po.json"
  );


const PO_PDF_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "purchase_orders",
    "purchase_orders_report.pdf"
  );


/* ============================================================
   READ PURCHASE ORDERS
============================================================ */

function readPurchaseOrders() {

  if (
    !fs.existsSync(
      PO_JSON_PATH
    )
  ) {

    throw new Error(
      "Purchase order data not found."
    );

  }


  const data =
    JSON.parse(
      fs.readFileSync(
        PO_JSON_PATH,
        "utf8"
      )
    );


  if (
    Array.isArray(data)
  ) {

    return data;

  }


  if (
    Array.isArray(
      data.purchase_orders
    )
  ) {

    return data.purchase_orders;

  }


  if (
    Array.isArray(
      data.purchaseOrders
    )
  ) {

    return data.purchaseOrders;

  }


  if (
    Array.isArray(
      data.data
    )
  ) {

    return data.data;

  }


  throw new Error(
    "Invalid purchase order data."
  );

}


/* ============================================================
   NUMBER FORMAT
============================================================ */

function formatNumber(
  value
) {

  const number =
    Number(value);


  if (
    !Number.isFinite(
      number
    )
  ) {

    return "0";

  }


  return number.toLocaleString(
    "en-US",
    {
      maximumFractionDigits: 2
    }
  );

}


/* ============================================================
   CREATE ONE MANAGER SUMMARY
============================================================ */

export function generateManagerSummary() {

  const rows =
    readPurchaseOrders();


  let totalPO =
    0;

  let totalForecast =
    0;

  let storesRequiringPO =
    0;

  let storesBelowSafetyStock =
    0;


  rows.forEach(
    row => {

      const forecast =
        Number(
          row.Forecast_Demand || 0
        );


      const inventory =
        Number(
          row.Available_Stock || 0
        );


      const safetyStock =
        Number(
          row.Safety_Stock || 0
        );


      const po =
        Number(
          row.Recommended_PO || 0
        );


      if (
        Number.isFinite(
          forecast
        )
      ) {

        totalForecast +=
          forecast;

      }


      if (
        Number.isFinite(
          po
        )
      ) {

        totalPO +=
          po;

      }


      if (
        po > 0
      ) {

        storesRequiringPO++;

      }


      if (
        inventory <
        safetyStock
      ) {

        storesBelowSafetyStock++;

      }

    }
  );


  let summary = "";


  /* ----------------------------------------------------------
     DEMAND
  ---------------------------------------------------------- */

  if (
    totalForecast > 0
  ) {

    summary +=
      `The forecast period indicates approximately ${formatNumber(totalForecast)} units of demand. `;

  } else {

    summary +=
      "The forecast period currently shows no forecasted demand. ";

  }


  /* ----------------------------------------------------------
     PURCHASE ORDERS
  ---------------------------------------------------------- */

  summary +=
    `${formatNumber(storesRequiringPO)} stores have recommended replenishment, with a total recommended purchase quantity of ${formatNumber(totalPO)} units. `;


  /* ----------------------------------------------------------
     INVENTORY RISK
  ---------------------------------------------------------- */

  if (
    storesBelowSafetyStock > 0
  ) {

    summary +=
      `${formatNumber(storesBelowSafetyStock)} stores have available inventory below their safety stock level, requiring attention from the procurement team.`;

  } else {

    summary +=
      "No stores currently have available inventory below their safety stock level.";

  }


  return summary;

}


/* ============================================================
   SEND MANAGER EMAIL
============================================================ */

export async function sendManagerEmail({

  pdfPath =
    PO_PDF_PATH

}) {

  /* ==========================================================
     GET EMAIL SETTINGS SAVED FROM UI
  ========================================================== */

  const settings =
    getEmailSettings();


  if (
    !settings
  ) {

    throw new Error(
      "Email settings are not configured. Please configure them from Email Settings."
    );

  }


  const {

    smtpHost,

    smtpPort,

    smtpUsername,

    smtpPassword,

    managerEmail

  } =
    settings;


  /* ==========================================================
     VALIDATION
  ========================================================== */

  if (
    !smtpHost
  ) {

    throw new Error(
      "SMTP host is not configured. Please check Email Settings."
    );

  }


  if (
    !smtpPort
  ) {

    throw new Error(
      "SMTP port is not configured. Please check Email Settings."
    );

  }


  if (
    !smtpUsername
  ) {

    throw new Error(
      "Sender email is not configured. Please check Email Settings."
    );

  }


  if (
    !smtpPassword
  ) {

    throw new Error(
      "SMTP password is not configured. Please check Email Settings."
    );

  }


  if (
    !managerEmail
  ) {

    throw new Error(
      "Manager email is not configured. Please check Email Settings."
    );

  }


  /* ==========================================================
     CREATE SMTP TRANSPORTER
  ========================================================== */

  const transporter =
    nodemailer.createTransport({

      host:
        smtpHost,

      port:
        Number(
          smtpPort
        ),

      secure:
        Number(
          smtpPort
        ) === 465,

      auth: {

        user:
          smtpUsername,

        pass:
          smtpPassword

      }

    });


  /* ==========================================================
     CHECK PDF
  ========================================================== */

  if (
    !fs.existsSync(
      pdfPath
    )
  ) {

    throw new Error(
      "Purchase order PDF not found."
    );

  }


  /* ==========================================================
     GENERATE ONE SUMMARY
  ========================================================== */

  const summary =
    generateManagerSummary();


  /* ==========================================================
     EMAIL
  ========================================================== */

  const mailOptions = {

    from:
      smtpUsername,

    to:
      managerEmail,

    subject:
      "Weekly Supply Chain Summary & Purchase Orders",


    text:
`Weekly Supply Chain Summary

${summary}

Recommended Action:

Review the attached purchase-order report and prioritize stores with the highest replenishment requirements.

The detailed purchase-order report is attached to this email.
`,


    html:
`
<!DOCTYPE html>

<html>

<body
  style="
    font-family: Arial, sans-serif;
    line-height: 1.6;
    color: #222;
  "
>

<h2>
  Weekly Supply Chain Summary
</h2>

<p>
  ${summary}
</p>

<h3>
  Recommended Action
</h3>

<p>
  Review the attached purchase-order report and prioritize
  stores with the highest replenishment requirements.
</p>

<p>
  The detailed purchase-order report is attached to this email.
</p>

<hr>

<p
  style="
    color: #777;
    font-size: 12px;
  "
>
  Supply Chain Demand Forecasting Platform
</p>

</body>

</html>
`,


    /* ========================================================
       PO PDF ATTACHMENT
    ======================================================== */

    attachments: [

      {

        filename:
          "purchase_orders_report.pdf",

        path:
          pdfPath,

        contentType:
          "application/pdf"

      }

    ]

  };


  /* ==========================================================
     SEND
  ========================================================== */

  const info =
    await transporter.sendMail(
      mailOptions
    );


  console.log(
    "Manager email sent:",
    info.messageId
  );


  return {

    success: true,

    messageId:
      info.messageId,

    recipient:
      managerEmail

  };

}


/* ============================================================
   DEFAULT EXPORT
============================================================ */

export default {

  sendManagerEmail,

  generateManagerSummary

};