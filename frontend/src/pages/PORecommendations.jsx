import { API_BASE_URL } from "../services/api";
import React, { useEffect, useState } from "react";
import {
  ShoppingCart,
  RefreshCw,
  FileText,
  AlertCircle,
  Download,
} from "lucide-react";


const API_BASE = API_BASE_URL.replace(/\/api$/, "");

function PORecommendations() {

  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] =
  useState(1);

  const ITEMS_PER_PAGE = 25;

  /* ============================================================
     LOAD PURCHASE ORDERS
  ============================================================ */

  const loadPurchaseOrders = async () => {

    try {

      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE}/api/purchase-orders`
      );

      const result =
        await response.json();

      if (
        !response.ok ||
        !result.success
      ) {

        throw new Error(
          result.message ||
          "Failed to load purchase orders."
        );

      }

      const orders =
        result.purchaseOrders ||
        result.orders ||
        result.data ||
        [];

      setPurchaseOrders(orders);
      setCurrentPage(1);

    } catch (err) {

      console.error(
        "PO loading error:",
        err
      );

      setError(
        err.message ||
        "Failed to load purchase orders."
      );

    } finally {

      setLoading(false);

    }
  };


  /* ============================================================
     INITIAL LOAD + REFRESH AFTER UPLOAD
  ============================================================ */

  useEffect(() => {

    loadPurchaseOrders();

    const handleUpdate = () => {
      loadPurchaseOrders();
    };

    window.addEventListener(
      "forecast-data-updated",
      handleUpdate
    );

    return () => {

      window.removeEventListener(
        "forecast-data-updated",
        handleUpdate
      );

    };

  }, []);


  /* ============================================================
     FORMAT DATE / NUMBER
  ============================================================ */

  const formatDate = (date) => {

    if (!date) {
      return "-";
    }

    return date;

  };

  const formatNumber = (value, maximumFractionDigits = 0) => {
    const safeValue = Number(value ?? 0);

    return safeValue.toLocaleString(undefined, {
      maximumFractionDigits,
    });
  };

  const totalRecommendations = purchaseOrders.length;
  const totalPOQuantity = purchaseOrders.reduce(
    (sum, order) => sum + Number(order.Recommended_PO ?? 0),
    0
  );
  const averagePOQuantity =
    totalRecommendations > 0
      ? totalPOQuantity / totalRecommendations
      : 0;

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        purchaseOrders.length /
          ITEMS_PER_PAGE
      )
    );

  const paginatedPurchaseOrders =
    purchaseOrders.slice(
      (currentPage - 1) * ITEMS_PER_PAGE,
      currentPage * ITEMS_PER_PAGE
    );

const downloadPurchaseOrderPDF = async () => {
  try {

    const response = await fetch(
      `${API_BASE_URL}/purchase-orders/pdf`
    );

    if (!response.ok) {
      throw new Error(
        "Failed to generate purchase order PDF."
      );
    }

    const blob =
      await response.blob();

    const url =
      window.URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    link.download =
      "purchase_orders_report.pdf";

    document.body.appendChild(link);

    link.click();

    link.remove();

    window.URL.revokeObjectURL(url);

  } catch (error) {

    console.error(
      "PDF download failed:",
      error
    );

    alert(
      "Unable to download purchase order PDF."
    );

  }
};

  /* ============================================================
     PAGE
  ============================================================ */

  return (

    <div className="data-input-page">

      {/* ======================================================
          PAGE TITLE
      ====================================================== */}

      <div className="page-title">

        <h1>
          Purchase orders
        </h1>

        <p>
          Weekly purchase order recommendations
          based on forecasted demand and current
          inventory.
        </p>

      </div>


      {/* ======================================================
          MAIN CARD
      ====================================================== */}

      <div className="upload-main-card">

        {/* ====================================================
            HEADER
        ==================================================== */}

        <div className="upload-card-header">

          <div>

            <span className="section-eyebrow">
              PROCUREMENT
            </span>

            <h2>
              Weekly recommendations
            </h2>

            <p>
              Review the quantities by store before you download the PDF.
            </p>

          </div>


          <div className="upload-header-icon">

            <ShoppingCart size={24} />

          </div>

        </div>


        {/* ====================================================
            REFRESH BUTTON
        ==================================================== */}

        <div className="po-toolbar">

          <button
            className="generate-button"
            onClick={loadPurchaseOrders}
            disabled={loading}
          >

            <RefreshCw size={17} />

            {loading
              ? "Loading..."
              : "Refresh"}

          </button>

          <button
            type="button"
            onClick={downloadPurchaseOrderPDF}
            className="download-po-button"
          disabled={loading || !purchaseOrders.length}
          >
            <Download size={16} />
            Download PDF
          </button>

        </div>

        {/* ====================================================
            ERROR
        ==================================================== */}

        {error && (

          <div className="upload-error">

            <AlertCircle size={19} />

            <span>
              {error}
            </span>

          </div>

        )}


        {/* ====================================================
            EMPTY
        ==================================================== */}

        {!loading &&
         !error &&
         purchaseOrders.length === 0 && (

          <div className="placeholder-card">

            <div className="placeholder-icon">

              <FileText size={24} />

            </div>

            <h2>
              No purchase orders available
            </h2>

            <p>
              Upload sales, holiday and inventory
              data to generate purchase order
              recommendations.
            </p>

          </div>

        )}


        {/* ====================================================
            TABLE
        ==================================================== */}

        {!loading &&
         !error &&
         purchaseOrders.length > 0 && (

          <>

            <div className="po-summary-grid">

              <div className="po-summary-card">

                <span className="po-summary-label">
                  Total recommendations
                </span>

                <strong>
                  {totalRecommendations}
                </strong>

              </div>

              <div className="po-summary-card">

                <span className="po-summary-label">
                  Total PO units
                </span>

                <strong>
                  {formatNumber(totalPOQuantity)}
                </strong>

              </div>

              <div className="po-summary-card">

                <span className="po-summary-label">
                  Avg. order qty
                </span>

                <strong>
                  {formatNumber(averagePOQuantity, 2)}
                </strong>

              </div>

            </div>

            <div className="po-table-wrapper">

              <table className="po-table">

                <thead>

                  <tr>

                    <th>
                      Store
                    </th>

                    <th>
                      Week
                    </th>

                    <th>
                      Forecast Demand
                    </th>

                    <th>
                      Available Stock
                    </th>

                    <th>
                      Safety Stock
                    </th>

                    <th>
                      PO Quantity
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {paginatedPurchaseOrders.map(
                    (order, index) => (

                      <tr
                        key={
                          `${order.Store_ID}-${order.Week_Start}-${index}`
                        }
                      >

                        <td>
                          <span className="po-store-pill">
                            {order.Store_ID ?? "-"}
                          </span>
                        </td>

                        <td>

                          <div className="po-week-cell">

                            <strong>
                              {formatDate(
                                order.Week_Start
                              )}
                            </strong>

                            <span>
                              to {formatDate(order.Week_End)}
                            </span>

                          </div>

                        </td>

                        <td>
                          {formatNumber(
                            order.Forecast_Demand,
                            2
                          )}
                        </td>

                        <td>
                          {formatNumber(
                            order.Available_Stock
                          )}
                        </td>

                        <td>
                          {formatNumber(
                            order.Safety_Stock
                          )}
                        </td>

                        <td>
                          <strong className="po-qty-value">
                            {formatNumber(
                              order.Recommended_PO
                            )}
                          </strong>
                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

            <div className="demand-pagination">

              <div className="demand-pagination-meta">

                Showing {purchaseOrders.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, purchaseOrders.length)} of {purchaseOrders.length}

              </div>

              <div className="demand-pagination-controls">

                <button
                  type="button"
                  className="demand-page-button"
                  onClick={() => setCurrentPage(page => page - 1)}
                  disabled={currentPage === 1}
                >
                  ←
                </button>

                <div className="demand-page-indicator">
                  {currentPage} / {totalPages}
                </div>

                <button
                  type="button"
                  className="demand-page-button"
                  onClick={() => setCurrentPage(page => page + 1)}
                  disabled={currentPage >= totalPages}
                >
                  →
                </button>

              </div>

            </div>

          </>

        )}

      </div>

    </div>

  );
}

export default PORecommendations;


