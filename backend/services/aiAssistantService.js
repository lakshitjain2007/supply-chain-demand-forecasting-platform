import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


/* ============================================================
   PATH SETUP
============================================================ */

const geminiModel =
  process.env.GEMINI_MODEL ||
  "gemini-2.5-flash-lite";

console.log(
  "Gemini model:",
  geminiModel
);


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
   PO OUTPUT
============================================================ */

const PO_JSON_PATH =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "purchase_orders",
    "weekly_po.json"
  );


/* ============================================================
   GEMINI CLIENT
============================================================ */

const apiKey =
  process.env.GEMINI_API_KEY;


if (!apiKey) {

  console.error(
    "ERROR: GEMINI_API_KEY is missing."
  );

}


const ai =
  new GoogleGenAI({
    apiKey
  });


/* ============================================================
   READ PURCHASE ORDER JSON
============================================================ */

function loadPurchaseOrders() {

  if (
    !fs.existsSync(
      PO_JSON_PATH
    )
  ) {

    throw new Error(
      `Purchase order output was not found at: ${PO_JSON_PATH}`
    );

  }


  try {

    const data =
      JSON.parse(
        fs.readFileSync(
          PO_JSON_PATH,
          "utf8"
        )
      );


    if (
      !Array.isArray(data)
    ) {

      throw new Error(
        "weekly_po.json must contain an array."
      );

    }


    return data;

  } catch (error) {

    console.error(
      "Failed to read weekly_po.json:",
      error
    );

    throw new Error(
      "Unable to read purchase-order output."
    );

  }

}


/* ============================================================
   NORMALIZE NUMBER
============================================================ */

function toNumber(
  value
) {

  const number =
    Number(value);


  if (
    Number.isFinite(number)
  ) {

    return number;

  }


  return 0;

}


/* ============================================================
   NORMALIZE PO RECORD
============================================================ */

function normalizeOrder(
  order
) {

  return {

    Store_ID:
      String(
        order.Store_ID ?? ""
      ),

    Week_Start:
      String(
        order.Week_Start ?? ""
      ),

    Week_End:
      String(
        order.Week_End ?? ""
      ),

    Forecast_Demand:
      toNumber(
        order.Forecast_Demand
      ),

    Safety_Stock:
      toNumber(
        order.Safety_Stock
      ),

    Available_Stock:
      toNumber(
        order.Available_Stock
      ),

    Recommended_PO:
      toNumber(
        order.Recommended_PO
      )

  };

}


/* ============================================================
   SORT HELPERS
============================================================ */

function sortBy(
  orders,
  field,
  descending = true
) {

  return [
    ...orders
  ].sort(
    (
      a,
      b
    ) => {

      const difference =
        toNumber(
          b[field]
        ) -
        toNumber(
          a[field]
        );


      return descending
        ? difference
        : -difference;

    }
  );

}


/* ============================================================
   TOP N
============================================================ */

function getTop(
  orders,
  field,
  count
) {

  return sortBy(
    orders,
    field,
    true
  ).slice(
    0,
    count
  );

}


/* ============================================================
   BOTTOM N
============================================================ */

function getBottom(
  orders,
  field,
  count
) {

  return sortBy(
    orders,
    field,
    false
  ).slice(
    0,
    count
  );

}


/* ============================================================
   STORE ID EXTRACTION
============================================================ */

function extractStoreIds(
  question
) {

  const matches =
    [
      ...question.matchAll(
        /\bstore\s*(?:id\s*)?(\d+)\b/gi
      )
    ];


  return [
    ...new Set(
      matches.map(
        match =>
          String(
            match[1]
          )
      )
    )
  ];

}


/* ============================================================
   NUMBER EXTRACTION
============================================================ */

function extractRequestedCount(
  question,
  defaultCount = 5
) {

  const match =
    question.match(
      /\b(?:top|bottom|first|last)\s+(\d+)\b/i
    );


  if (match) {

    const count =
      Number(
        match[1]
      );


    if (
      Number.isInteger(count) &&
      count > 0
    ) {

      return Math.min(
        count,
        20
      );

    }

  }


  return defaultCount;

}


/* ============================================================
   FORECAST PERIOD
============================================================ */

function getForecastPeriod(
  orders
) {

  if (
    orders.length === 0
  ) {

    return {

      Week_Start: "",
      Week_End: ""

    };

  }


  /*
    The PO generator is expected to create
    one 7-day forecast record per store.

    Therefore the first record represents
    the common forecast period.
  */

  return {

    Week_Start:
      orders[0].Week_Start,

    Week_End:
      orders[0].Week_End

  };

}


/* ============================================================
   TOTALS
============================================================ */

function calculateTotals(
  orders
) {

  return {

    total_forecast_demand:
      orders.reduce(
        (
          total,
          order
        ) =>
          total +
          order.Forecast_Demand,
        0
      ),

    total_available_stock:
      orders.reduce(
        (
          total,
          order
        ) =>
          total +
          order.Available_Stock,
        0
      ),

    total_safety_stock:
      orders.reduce(
        (
          total,
          order
        ) =>
          total +
          order.Safety_Stock,
        0
      ),

    total_recommended_PO:
      orders.reduce(
        (
          total,
          order
        ) =>
          total +
          order.Recommended_PO,
        0
      )

  };

}


/* ============================================================
   INVENTORY HEALTH
============================================================ */

/*
   HEALTHY:
   Available Stock >= Forecast Demand + Safety Stock

   This means current stock can cover:
   - forecast demand
   - safety stock requirement

   Therefore no additional PO is required.
*/

function getHealthyStores(
  orders
) {

  return orders
    .filter(
      order =>
        order.Available_Stock >=
        (
          order.Forecast_Demand +
          order.Safety_Stock
        )
    )
    .sort(
      (
        a,
        b
      ) => {

        const surplusA =
          a.Available_Stock -
          (
            a.Forecast_Demand +
            a.Safety_Stock
          );

        const surplusB =
          b.Available_Stock -
          (
            b.Forecast_Demand +
            b.Safety_Stock
          );

        return (
          surplusB -
          surplusA
        );

      }
    );

}


/* ============================================================
   INVENTORY RISK
============================================================ */

/*
   RISK:
   Forecast demand is greater than available stock.

   Procurement priority is then sorted by
   Recommended_PO because that represents
   the actual recommended order quantity.
*/

function getRiskyStores(
  orders
) {

  return orders
    .filter(
      order =>
        order.Forecast_Demand >
        order.Available_Stock
    )
    .sort(
      (
        a,
        b
      ) =>
        b.Recommended_PO -
        a.Recommended_PO
    );

}


/* ============================================================
   STOCK SURPLUS
============================================================ */

function getOverstockedStores(
  orders
) {

  return orders
    .filter(
      order =>
        order.Available_Stock >
        (
          order.Forecast_Demand +
          order.Safety_Stock
        )
    )
    .sort(
      (
        a,
        b
      ) => {

        const surplusA =
          a.Available_Stock -
          (
            a.Forecast_Demand +
            a.Safety_Stock
          );

        const surplusB =
          b.Available_Stock -
          (
            b.Forecast_Demand +
            b.Safety_Stock
          );

        return (
          surplusB -
          surplusA
        );

      }
    );

}


/* ============================================================
   LOW SAFETY STOCK
============================================================ */

function getLowSafetyStock(
  orders,
  count
) {

  return getBottom(
    orders,
    "Safety_Stock",
    count
  );

}


/* ============================================================
   HIGH AVAILABLE STOCK
============================================================ */

function getHighestStock(
  orders,
  count
) {

  return getTop(
    orders,
    "Available_Stock",
    count
  );

}


/* ============================================================
   LOW AVAILABLE STOCK
============================================================ */

function getLowestStock(
  orders,
  count
) {

  return getBottom(
    orders,
    "Available_Stock",
    count
  );

}


/* ============================================================
   PROCUREMENT SUMMARY
============================================================ */

function prepareProcurementSummary(
  orders
) {

  const totals =
    calculateTotals(
      orders
    );


  const healthyStores =
    getHealthyStores(
      orders
    );


  const riskyStores =
    getRiskyStores(
      orders
    );


  const highestPO =
    getTop(
      orders,
      "Recommended_PO",
      1
    )[0] || null;


  const highestDemand =
    getTop(
      orders,
      "Forecast_Demand",
      1
    )[0] || null;


  const lowestDemand =
    getBottom(
      orders,
      "Forecast_Demand",
      1
    )[0] || null;


  return {

    forecast_period:
      getForecastPeriod(
        orders
      ),

    total_stores:
      orders.length,

    ...totals,

    stores_requiring_PO:
      orders.filter(
        order =>
          order.Recommended_PO > 0
      ).length,

    healthy_inventory_stores:
      healthyStores.length,

    inventory_risk_stores:
      riskyStores.length,

    highest_PO_store:
      highestPO,

    highest_demand_store:
      highestDemand,

    lowest_demand_store:
      lowestDemand

  };

}


/* ============================================================
   COMPARE STORES
============================================================ */

function compareStores(
  orders,
  storeIds
) {

  return storeIds.map(
    storeId => {

      const records =
        orders.filter(
          order =>
            String(
              order.Store_ID
            ) === String(storeId)
        );


      return {

        Store_ID:
          storeId,

        records

      };

    }
  );

}


/* ============================================================
   BUILD CONTEXT
============================================================ */

function buildContext(
  question,
  orders
) {

  const lower =
    question
      .toLowerCase()
      .trim();


  const count =
    extractRequestedCount(
      question,
      5
    );


  const storeIds =
    extractStoreIds(
      question
    );


  /* ==========================================================
     SPECIFIC STORE
  ========================================================== */

  if (
    storeIds.length === 1
  ) {

    const storeId =
      storeIds[0];


    const storeData =
      orders.filter(
        order =>
          String(
            order.Store_ID
          ) === String(storeId)
      );


    return {

      type:
        "store_specific",

      data:
        storeData

    };

  }


  /* ==========================================================
     COMPARE STORES
  ========================================================== */

  if (
    storeIds.length > 1
  ) {

    return {

      type:
        "store_comparison",

      data:
        compareStores(
          orders,
          storeIds
        )

    };

  }


  /* ==========================================================
     TOP / HIGHEST PO
  ========================================================== */

  const asksPO =
    lower.includes("po") ||
    lower.includes("purchase order") ||
    lower.includes("purchase orders") ||
    lower.includes("order quantity") ||
    lower.includes("order requirement");


  const asksHighest =
    lower.includes("highest") ||
    lower.includes("largest") ||
    lower.includes("most") ||
    lower.includes("maximum") ||
    lower.includes("max");


  const asksLowest =
    lower.includes("lowest") ||
    lower.includes("smallest") ||
    lower.includes("least") ||
    lower.includes("minimum") ||
    lower.includes("min");


  if (
    asksPO &&
    asksHighest
  ) {

    return {

      type:
        "highest_po",

      data:
        getTop(
          orders,
          "Recommended_PO",
          count
        )

    };

  }


  if (
    asksPO &&
    asksLowest
  ) {

    return {

      type:
        "lowest_po",

      data:
        getBottom(
          orders,
          "Recommended_PO",
          count
        )

    };

  }


  /* ==========================================================
     TOP / LOW DEMAND
  ========================================================== */

  const asksDemand =
    lower.includes("demand") ||
    lower.includes("forecast");


  if (
    asksDemand &&
    asksHighest
  ) {

    return {

      type:
        "highest_demand",

      data:
        getTop(
          orders,
          "Forecast_Demand",
          count
        )

    };

  }


  if (
    asksDemand &&
    asksLowest
  ) {

    return {

      type:
        "lowest_demand",

      data:
        getBottom(
          orders,
          "Forecast_Demand",
          count
        )

    };

  }


  /* ==========================================================
     GOOD / HEALTHY INVENTORY
  ========================================================== */

  const asksGoodHealth =
    lower.includes("good health") ||
    lower.includes("healthy") ||
    lower.includes("good stock") ||
    lower.includes("healthy stock") ||
    lower.includes("healthy inventory") ||
    lower.includes("good inventory") ||
    lower.includes("well stocked") ||
    lower.includes("well-stocked") ||
    lower.includes("sufficient stock") ||
    lower.includes("sufficient inventory") ||
    lower.includes("adequate stock") ||
    lower.includes("adequate inventory");


  if (
    asksGoodHealth
  ) {

    const healthyStores =
      getHealthyStores(
        orders
      );


    return {

      type:
        "good_inventory_health",

      data:
        healthyStores.slice(
          0,
          20
        ),

      totalHealthyStores:
        healthyStores.length,

      totalStores:
        orders.length

    };

  }


  /* ==========================================================
     OVERSTOCK
  ========================================================== */

  const asksOverstock =
    lower.includes("overstock") ||
    lower.includes("excess stock") ||
    lower.includes("excess inventory") ||
    lower.includes("too much stock") ||
    lower.includes("surplus stock") ||
    lower.includes("surplus inventory");


  if (
    asksOverstock
  ) {

    return {

      type:
        "overstock",

      data:
        getOverstockedStores(
          orders
        ).slice(
          0,
          20
        )

    };

  }


  /* ==========================================================
     INVENTORY RISK
  ========================================================== */

  const asksRisk =
    lower.includes("inventory risk") ||
    lower.includes("inventory risks") ||
    lower.includes("stock risk") ||
    lower.includes("stock risks") ||
    lower.includes("at risk") ||
    lower.includes("shortage") ||
    lower.includes("shortages") ||
    lower.includes("stockout") ||
    lower.includes("stock-out") ||
    lower.includes("need more inventory") ||
    lower.includes("need inventory") ||
    lower.includes("replenish") ||
    lower.includes("replenishment");


  if (
    asksRisk
  ) {

    const riskyStores =
      getRiskyStores(
        orders
      );


    return {

      type:
        "inventory_risk",

      data:
        riskyStores.slice(
          0,
          10
        ),

      totalRiskStores:
        riskyStores.length,

      totalStores:
        orders.length

    };

  }


  /* ==========================================================
     STOCK QUESTIONS
  ========================================================== */

  const asksStock =
    lower.includes("available stock") ||
    lower.includes("current stock") ||
    lower.includes("stock level") ||
    lower.includes("inventory level");


  if (
    asksStock &&
    asksHighest
  ) {

    return {

      type:
        "highest_stock",

      data:
        getHighestStock(
          orders,
          count
        )

    };

  }


  if (
    asksStock &&
    asksLowest
  ) {

    return {

      type:
        "lowest_stock",

      data:
        getLowestStock(
          orders,
          count
        )

    };

  }


  /* ==========================================================
     SAFETY STOCK
  ========================================================== */

  const asksSafety =
    lower.includes("safety stock") ||
    lower.includes("safety inventory");


  if (
    asksSafety &&
    asksHighest
  ) {

    return {

      type:
        "highest_safety_stock",

      data:
        getTop(
          orders,
          "Safety_Stock",
          count
        )

    };

  }


  if (
    asksSafety &&
    asksLowest
  ) {

    return {

      type:
        "lowest_safety_stock",

      data:
        getBottom(
          orders,
          "Safety_Stock",
          count
        )

    };

  }


  /* ==========================================================
     PROCUREMENT SUMMARY
  ========================================================== */

  const asksSummary =
    lower.includes("summary") ||
    lower.includes("overview") ||
    lower.includes("overall") ||
    lower.includes("procurement status") ||
    lower.includes("procurement situation") ||
    lower.includes("supply situation");


  if (
    asksSummary
  ) {

    return {

      type:
        "procurement_summary",

      data:
        prepareProcurementSummary(
          orders
        )

    };

  }


  /* ==========================================================
     TOTAL / HOW MUCH
  ========================================================== */

  const asksTotal =
    lower.includes("total") ||
    lower.includes("overall demand") ||
    lower.includes("overall po") ||
    lower.includes("how much demand") ||
    lower.includes("how much inventory") ||
    lower.includes("how many stores");


  if (
    asksTotal
  ) {

    return {

      type:
        "totals",

      data: {

        forecast_period:
          getForecastPeriod(
            orders
          ),

        total_stores:
          orders.length,

        ...calculateTotals(
          orders
        ),

        stores_requiring_PO:
          orders.filter(
            order =>
              order.Recommended_PO > 0
          ).length

      }

    };

  }


  /* ==========================================================
     GENERAL FORECAST
  ========================================================== */

  if (
    lower.includes("forecast") ||
    lower.includes("demand") ||
    lower.includes("next 7 days") ||
    lower.includes("next seven days")
  ) {

    return {

      type:
        "forecast_summary",

      data:
        prepareProcurementSummary(
          orders
        )

    };

  }


  /* ==========================================================
     DEFAULT
  ========================================================== */

  return {

    type:
      "general",

    data:
      orders.slice(
        0,
        100
      ),

    totalStores:
      orders.length

  };

}


/* ============================================================
   ASK GEMINI
============================================================ */

export async function askGemini(
  question
) {

  if (
    !question ||
    !question.trim()
  ) {

    throw new Error(
      "Question is required."
    );

  }


  /* ==========================================================
     LOAD DATA
  ========================================================== */

  const rawOrders =
    loadPurchaseOrders();


  const orders =
    rawOrders.map(
      normalizeOrder
    );


  if (
    orders.length === 0
  ) {

    throw new Error(
      "No purchase-order data is available."
    );

  }


  /* ==========================================================
     BUILD RELEVANT CONTEXT
  ========================================================== */

  const context =
    buildContext(
      question,
      orders
    );


  console.log(
    "======================================"
  );

  console.log(
    "AI QUESTION:",
    question
  );

  console.log(
    "AI CONTEXT:",
    context.type
  );

  console.log(
    "AI RECORDS:",
    Array.isArray(context.data)
      ? context.data.length
      : 1
  );

  console.log(
    "======================================"
  );


  /* ==========================================================
     GEMINI PROMPT
  ========================================================== */

  const prompt = `

You are the AI Forecast Assistant for a
Supply Chain Demand Forecasting Platform.

You answer questions using ONLY the actual
purchase-order data supplied below.

The data comes directly from:

weekly_po.json

============================================================
BUSINESS DEFINITIONS
============================================================

Forecast_Demand
= the platform's generated demand forecast
for the 7-day forecast period.

Available_Stock
= current available inventory.

Safety_Stock
= required inventory buffer.

Recommended_PO
= recommended purchase quantity generated
by the platform.

The PO calculation is:

Forecast_Demand
+ Safety_Stock
- Available_Stock

with a minimum value of zero.

============================================================
CRITICAL RULES
============================================================

1. NEVER invent numbers.

2. NEVER invent stores.

3. NEVER invent dates.

4. NEVER invent forecast values.

5. NEVER invent inventory values.

6. NEVER invent PO quantities.

7. NEVER create a different forecast period.

8. Use Week_Start and Week_End exactly as supplied.

9. Do not perform a new forecast.

10. Do not modify ML-generated values.

11. Do not use generic supply-chain advice when
    the supplied data directly answers the question.

12. Answer the user's question directly.

13. If the requested information is unavailable,
    clearly say that it is unavailable.

14. If the supplied context contains a filtered
    subset of stores, NEVER describe it as all stores.

15. Format numbers with commas where appropriate.

16. Keep answers concise unless the user asks
    for a detailed explanation.

============================================================
INVENTORY HEALTH DEFINITION
============================================================

A store has HEALTHY inventory when:

Available_Stock >=
Forecast_Demand + Safety_Stock

A store has INVENTORY RISK when:

Forecast_Demand > Available_Stock

For procurement priority, Recommended_PO is
the primary indicator.

============================================================
SUPPLIED DATA
============================================================

${JSON.stringify(
  context,
  null,
  2
)}

============================================================
USER QUESTION
============================================================

${question}

============================================================
RESPONSE FORMAT
============================================================

For a single store:

### Store X

| Metric | Value |
|---|---:|
| Forecast Period | Week_Start to Week_End |
| Forecast Demand | value |
| Available Stock | value |
| Safety Stock | value |
| Recommended PO | value |

Then give one short explanation.

------------------------------------------------------------

For TOP / BOTTOM questions:

Use a Markdown table.

Example:

| Store | Forecast Demand | Available Stock | Safety Stock | Recommended PO |
|---|---:|---:|---:|---:|

Do not repeat the table in a second list.

------------------------------------------------------------

For "highest PO":

Clearly state the store with the highest
Recommended_PO and the exact value.

------------------------------------------------------------

For "top 5 PO":

Return exactly 5 stores.

------------------------------------------------------------

For "highest demand":

Clearly identify the store(s) with the
highest Forecast_Demand.

------------------------------------------------------------

For "good / healthy inventory":

Explain that healthy means:

Available Stock >= Forecast Demand + Safety Stock

Show the healthy stores in a table.

If none qualify, say:

"No stores in the available data currently
meet the healthy inventory condition."

Do not call healthy stores risky.

------------------------------------------------------------

For "inventory risk":

Show the highest-risk stores in a table.

Use:

| Store | Forecast Demand | Available Stock | Safety Stock | Recommended PO |
|---|---:|---:|---:|---:|

Then provide only a short procurement priority explanation.

------------------------------------------------------------

For "overstock":

Identify stores where:

Available Stock >
Forecast Demand + Safety Stock

Explain that these stores have stock above
forecast demand plus the safety buffer.

------------------------------------------------------------

For "forecast explanation":

State the EXACT forecast period from
Week_Start to Week_End.

Then explain:

- number of stores
- total forecast demand
- highest-demand store
- lowest-demand store

Do not create another date range.

------------------------------------------------------------

For "summary":

Give:

- forecast period
- number of stores
- total forecast demand
- stores requiring PO
- total recommended PO
- highest PO store
- highest demand store
- healthy inventory count
- inventory-risk count

------------------------------------------------------------

For comparisons:

Compare only the supplied stores.

Do not invent missing stores.

------------------------------------------------------------

IMPORTANT:

The context type tells you what data has already
been selected for the user's question.

Trust the supplied data.

Do not say you need to calculate the answer
when the answer is already contained in the data.

============================================================

Answer the user's question now.

`;


  /* ==========================================================
     GEMINI REQUEST
  ========================================================== */

  const response =
    await ai.models.generateContent({

      model:
        geminiModel,

      contents:
        prompt

    });


  /* ==========================================================
     RESPONSE
  ========================================================== */

  const answer =
    response.text;


  if (
    !answer ||
    !answer.trim()
  ) {

    throw new Error(
      "Gemini returned an empty response."
    );

  }


  return answer.trim();

}


/* ============================================================
   DEFAULT EXPORT
============================================================ */

export default {

  askGemini

};