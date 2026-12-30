import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { fileURLToPath } from "url";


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


/* ============================================================
   READ PURCHASE ORDER DATA
============================================================ */

function readPurchaseOrders() {

  if (
    !fs.existsSync(
      PO_JSON_PATH
    )
  ) {

    throw new Error(
      "Purchase order data not found. Run the forecasting pipeline first."
    );

  }


  const raw =
    fs.readFileSync(
      PO_JSON_PATH,
      "utf8"
    );


  const data =
    JSON.parse(raw);


  /*
    Support either:

    [
      {...},
      {...}
    ]

    OR

    {
      purchase_orders: [...]
    }

    OR

    {
      data: [...]
    }
  */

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
    "Invalid purchase order JSON format."
  );

}


/* ============================================================
   FIND FIELD
============================================================ */

function getField(
  row,
  names,
  defaultValue = 0
) {

  for (
    const name of names
  ) {

    if (
      row[name] !== undefined &&
      row[name] !== null
    ) {

      return row[name];

    }

  }


  return defaultValue;

}


/* ============================================================
   FORMAT NUMBER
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
   GENERATE PDF
============================================================ */

export function generatePurchaseOrderPDF(
  res
) {

  const rows =
    readPurchaseOrders();


  if (
    !rows.length
  ) {

    throw new Error(
      "No purchase order records available."
    );

  }


  const doc =
    new PDFDocument({
      size: "A4",
      margin: 40,
      bufferPages: true
    });


  /*
    HTTP response headers
  */

  res.setHeader(
    "Content-Type",
    "application/pdf"
  );

  res.setHeader(
    "Content-Disposition",
    'attachment; filename="purchase_orders_report.pdf"'
  );


  doc.pipe(res);


  /* ==========================================================
     TITLE
  ========================================================== */

  doc
    .fontSize(20)
    .font("Helvetica-Bold")
    .text(
      "Supply Chain Demand Forecasting Platform",
      {
        align: "center"
      }
    );


  doc
    .moveDown(0.4)
    .fontSize(16)
    .text(
      "Purchase Order Report",
      {
        align: "center"
      }
    );


  doc
    .moveDown(0.4)
    .fontSize(9)
    .font("Helvetica")
    .text(
      `Generated: ${new Date().toLocaleString()}`,
      {
        align: "center"
      }
    );


  doc.moveDown(1);


  /* ==========================================================
     SUMMARY
  ========================================================== */

  let totalPO = 0;

  let storesRequiringPO = 0;


  rows.forEach(
    row => {

      const po =
        Number(
          getField(
            row,
            [
              "Recommended_PO",
              "recommended_po",
              "Recommended_PO_Quantity",
              "recommended_po_quantity",
              "PO_Quantity",
              "po_quantity",
              "Purchase_Order",
              "purchase_order"
            ],
            0
          )
        );


      if (
        Number.isFinite(po)
      ) {

        totalPO += po;

      }


      if (
        po > 0
      ) {

        storesRequiringPO++;

      }

    }
  );


  doc
    .fontSize(12)
    .font("Helvetica-Bold")
    .text(
      "Report Summary"
    );


  doc.moveDown(0.4);


  doc
    .fontSize(10)
    .font("Helvetica")
    .text(
      `Total Stores: ${formatNumber(rows.length)}`
    );


  doc
    .text(
      `Stores Requiring Replenishment: ${formatNumber(storesRequiringPO)}`
    );


  doc
    .text(
      `Total Recommended PO Quantity: ${formatNumber(totalPO)} units`
    );


  doc.moveDown(1);


  /* ==========================================================
     TABLE SETTINGS
  ========================================================== */

  const tableTop =
    doc.y;


  const pageWidth =
    doc.page.width;


  const usableWidth =
    pageWidth -
    80;


  const columns = [

    {
      title: "Store",
      width: 55
    },

    {
      title: "Inventory",
      width: 85
    },

    {
      title: "Forecast Demand",
      width: 105
    },

    {
      title: "Safety Stock",
      width: 85
    },

    {
      title: "Recommended PO",
      width: 105
    }

  ];


  const rowHeight =
    22;


  let y =
    tableTop;


  /* ==========================================================
     DRAW HEADER
  ========================================================== */

  function drawTableHeader() {

    let x = 40;


    doc
      .font("Helvetica-Bold")
      .fontSize(8);


    columns.forEach(
      column => {

        doc
          .rect(
            x,
            y,
            column.width,
            rowHeight
          )
          .stroke();


        doc.text(
          column.title,
          x + 4,
          y + 7,
          {
            width:
              column.width -
              8,
            align:
              "center"
          }
        );


        x +=
          column.width;

      }
    );


    y +=
      rowHeight;

  }


  drawTableHeader();


  /* ==========================================================
     TABLE ROWS
  ========================================================== */

  doc
    .font("Helvetica")
    .fontSize(8);


  rows.forEach(
    (row, index) => {

      /*
        New page if required
      */

      if (
        y >
        doc.page.height -
          65
      ) {

        doc.addPage();

        y = 40;

        drawTableHeader();

        doc
          .font("Helvetica")
          .fontSize(8);

      }


      const store =
        getField(
          row,
          [
            "Store_ID",
            "store_id",
            "Store",
            "store"
          ],
          "-"
        );


      const inventory =
        getField(
          row,
          [ 
            "Available_Stock",
            "available_stock",
            "Available_Inventory",
            "available_inventory",
            "Current_Inventory",
            "current_inventory",
            "Inventory",
            "inventory"
          ],
          0
        );


      const forecastDemand =
        getField(
          row,
          [
            "Forecast_Demand",
            "forecast_demand",
            "Forecast",
            "forecast"
          ],
          0
        );


      const safetyStock =
        getField(
          row,
          [
            "Safety_Stock",
            "safety_stock"
          ],
          0
        );


      const recommendedPO =
        getField(
          row,
          [
            "Recommended_PO",
            "recommended_po",
            "Recommended_PO_Quantity",
            "recommended_po_quantity",
            "PO_Quantity",
            "po_quantity",
            "Purchase_Order",
            "purchase_order"
          ],
          0
        );


      const values = [

        String(store),

        formatNumber(
          inventory
        ),

        formatNumber(
          forecastDemand
        ),

        formatNumber(
          safetyStock
        ),

        formatNumber(
          recommendedPO
        )

      ];


      let x = 40;


      values.forEach(
        (
          value,
          columnIndex
        ) => {

          const column =
            columns[
              columnIndex
            ];


          doc
            .rect(
              x,
              y,
              column.width,
              rowHeight
            )
            .stroke();


          doc.text(
            value,
            x + 4,
            y + 7,
            {
              width:
                column.width -
                8,
              align:
                columnIndex === 0
                  ? "center"
                  : "right"
            }
          );


          x +=
            column.width;

        }
      );


      y +=
        rowHeight;

    }
  );


  /* ==========================================================
     FOOTER
  ========================================================== */

  const pageCount =
    doc.bufferedPageRange();


  for (
    let i = 0;
    i <
    pageCount.count;
    i++
  ) {

    doc.switchToPage(i);


    doc
      .fontSize(8)
      .font("Helvetica")
      .text(
        `Page ${i + 1} of ${pageCount.count}`,
        40,
        doc.page.height - 30,
        {
          align: "center",
          width:
            doc.page.width - 80
        }
      );

  }


  /* ==========================================================
     FINALIZE
  ========================================================== */

  doc.end();

}

/* ============================================================
   SAVE PURCHASE ORDER PDF TO FILE
   Used for email attachment
============================================================ */

export function savePurchaseOrderPDF(
  outputPath
) {

  const rows =
    readPurchaseOrders();


  if (
    !rows.length
  ) {

    throw new Error(
      "No purchase order records available."
    );

  }


  return new Promise(
    (
      resolve,
      reject
    ) => {

      const outputDir =
        path.dirname(
          outputPath
        );


      /* --------------------------------------------------------
         ENSURE OUTPUT DIRECTORY
      -------------------------------------------------------- */

      if (
        !fs.existsSync(
          outputDir
        )
      ) {

        fs.mkdirSync(
          outputDir,
          {
            recursive: true
          }
        );

      }


      /* --------------------------------------------------------
         CREATE PDF
      -------------------------------------------------------- */

      const doc =
        new PDFDocument({

          size: "A4",

          margin: 40,

          bufferPages: true

        });


      const stream =
        fs.createWriteStream(
          outputPath
        );


      stream.on(
        "finish",
        () => {

          console.log(
            "PO PDF saved:"
          );

          console.log(
            outputPath
          );


          resolve(
            outputPath
          );

        }
      );


      stream.on(
        "error",
        reject
      );


      doc.pipe(
        stream
      );


      /* ========================================================
         TITLE
      ======================================================== */

      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(
          "Supply Chain Demand Forecasting Platform",
          {
            align: "center"
          }
        );


      doc
        .moveDown(0.4)
        .fontSize(16)
        .text(
          "Purchase Order Report",
          {
            align: "center"
          }
        );


      doc
        .moveDown(0.4)
        .fontSize(9)
        .font("Helvetica")
        .text(
          `Generated: ${new Date().toLocaleString()}`,
          {
            align: "center"
          }
        );


      doc.moveDown(1);


      /* ========================================================
         SUMMARY
      ======================================================== */

      let totalPO = 0;

      let storesRequiringPO = 0;


      rows.forEach(
        row => {

          const po =
            Number(
              getField(
                row,
                [
                  "Recommended_PO",
                  "recommended_po",
                  "Recommended_PO_Quantity",
                  "recommended_po_quantity",
                  "PO_Quantity",
                  "po_quantity",
                  "Purchase_Order",
                  "purchase_order"
                ],
                0
              )
            );


          if (
            Number.isFinite(po)
          ) {

            totalPO +=
              po;

          }


          if (
            po > 0
          ) {

            storesRequiringPO++;

          }

        }
      );


      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text(
          "Report Summary"
        );


      doc.moveDown(0.4);


      doc
        .fontSize(10)
        .font("Helvetica")
        .text(
          `Total Stores: ${formatNumber(rows.length)}`
        );


      doc.text(
        `Stores Requiring Replenishment: ${formatNumber(storesRequiringPO)}`
      );


      doc.text(
        `Total Recommended PO Quantity: ${formatNumber(totalPO)} units`
      );


      doc.moveDown(1);


      /* ========================================================
         TABLE
      ======================================================== */

      const columns = [

        {
          title: "Store",
          width: 55
        },

        {
          title: "Inventory",
          width: 85
        },

        {
          title: "Forecast Demand",
          width: 105
        },

        {
          title: "Safety Stock",
          width: 85
        },

        {
          title: "Recommended PO",
          width: 105
        }

      ];


      const rowHeight =
        22;


      let y =
        doc.y;


      /* --------------------------------------------------------
         TABLE HEADER
      -------------------------------------------------------- */

      function drawTableHeader() {

        let x =
          40;


        doc
          .font("Helvetica-Bold")
          .fontSize(8);


        columns.forEach(
          column => {

            doc
              .rect(
                x,
                y,
                column.width,
                rowHeight
              )
              .stroke();


            doc.text(
              column.title,
              x + 4,
              y + 7,
              {
                width:
                  column.width - 8,

                align:
                  "center"
              }
            );


            x +=
              column.width;

          }
        );


        y +=
          rowHeight;

      }


      drawTableHeader();


      /* --------------------------------------------------------
         TABLE ROWS
      -------------------------------------------------------- */

      doc
        .font("Helvetica")
        .fontSize(8);


      rows.forEach(
        row => {

          if (
            y >
            doc.page.height -
              65
          ) {

            doc.addPage();

            y =
              40;

            drawTableHeader();

            doc
              .font("Helvetica")
              .fontSize(8);

          }


          const store =
            getField(
              row,
              [
                "Store_ID",
                "store_id",
                "Store",
                "store"
              ],
              "-"
            );


          const inventory =
            getField(
              row,
              [
                "Available_Stock",
                "available_stock",
                "Available_Inventory",
                "available_inventory",
                "Current_Inventory",
                "current_inventory",
                "Inventory",
                "inventory"
              ],
              0
            );


          const forecastDemand =
            getField(
              row,
              [
                "Forecast_Demand",
                "forecast_demand",
                "Forecast",
                "forecast"
              ],
              0
            );


          const safetyStock =
            getField(
              row,
              [
                "Safety_Stock",
                "safety_stock"
              ],
              0
            );


          const recommendedPO =
            getField(
              row,
              [
                "Recommended_PO",
                "recommended_po",
                "Recommended_PO_Quantity",
                "recommended_po_quantity",
                "PO_Quantity",
                "po_quantity",
                "Purchase_Order",
                "purchase_order"
              ],
              0
            );


          const values = [

            String(store),

            formatNumber(
              inventory
            ),

            formatNumber(
              forecastDemand
            ),

            formatNumber(
              safetyStock
            ),

            formatNumber(
              recommendedPO
            )

          ];


          let x =
            40;


          values.forEach(
            (
              value,
              columnIndex
            ) => {

              const column =
                columns[
                  columnIndex
                ];


              doc
                .rect(
                  x,
                  y,
                  column.width,
                  rowHeight
                )
                .stroke();


              doc.text(
                value,
                x + 4,
                y + 7,
                {
                  width:
                    column.width - 8,

                  align:
                    columnIndex === 0
                      ? "center"
                      : "right"
                }
              );


              x +=
                column.width;

            }
          );


          y +=
            rowHeight;

        }
      );


      /* ========================================================
         FOOTER
      ======================================================== */

      const pageRange =
        doc.bufferedPageRange();


      for (
        let i = 0;
        i < pageRange.count;
        i++
      ) {

        doc.switchToPage(i);


        doc
          .fontSize(8)
          .font("Helvetica")
          .text(
            `Page ${i + 1} of ${pageRange.count}`,
            40,
            doc.page.height - 30,
            {
              align: "center",

              width:
                doc.page.width - 80
            }
          );

      }


      /* ========================================================
         FINISH
      ======================================================== */

      doc.end();

    }
  );

}