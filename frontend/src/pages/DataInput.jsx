import { API_BASE_URL } from "../services/api";
import React, {
  useState
} from "react";

import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Loader2,
  Database
} from "lucide-react";


const API_BASE =
  API_BASE_URL.replace(/\/api$/, "");


function DataInput({ navigate }) {

  const [salesFile, setSalesFile] =
    useState(null);

  const [holidayFile, setHolidayFile] =
    useState(null);

  const [inventoryFile, setInventoryFile] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [stage, setStage] =
    useState("");


  /* ==========================================================
     FILE SELECT
  ========================================================== */

  const handleSalesChange = event => {

    const file =
      event.target.files?.[0];

    setSalesFile(file || null);
    setError("");
  };


  const handleHolidayChange = event => {

    const file =
      event.target.files?.[0];

    setHolidayFile(file || null);
    setError("");
  };


  const handleInventoryChange = event => {

    const file =
      event.target.files?.[0];

    setInventoryFile(file || null);
    setError("");
  };


  /* ==========================================================
     UPLOAD
  ========================================================== */

  const handleUpload = async () => {

    setMessage("");
    setError("");


    if (!salesFile) {

      setError(
        "Please select the sales history CSV."
      );

      return;
    }


    if (!holidayFile) {

      setError(
        "Please select the holiday CSV."
      );

      return;
    }


    if (!inventoryFile) {

      setError(
        "Please select the current inventory status CSV."
      );

      return;
    }


    setLoading(true);

    try {

      setStage(
        "Uploading data..."
      );


      const formData =
        new FormData();


      formData.append(
        "sales",
        salesFile
      );


      formData.append(
        "holidays",
        holidayFile
      );


      formData.append(
        "inventory",
        inventoryFile
      );


      setStage(
        "Running forecasting models..."
      );


      const response =
        await fetch(
          `${API_BASE}/api/upload`,
          {
            method: "POST",
            body: formData
          }
        );


      const result =
        await response.json();


      if (
        !response.ok ||
        !result.success
      ) {

        throw new Error(
          result.message ||
          "Pipeline failed."
        );

      }


      setStage(
        "Updating dashboard..."
      );


      /*
       * Tell all frontend pages that
       * fresh model outputs are available.
       */

      window.dispatchEvent(
        new Event(
          "forecast-data-updated"
        )
      );


      setMessage(
        "Data uploaded successfully. All forecasting and clustering results have been regenerated."
      );


      setStage(
        "Generation complete"
      );


    } catch (err) {

      console.error(err);

      setError(
        err.message ||
        "Upload failed."
      );

      setStage("");

    } finally {

      setLoading(false);

    }

  };


  const fields = [
    ["Sales history", salesFile, handleSalesChange],
    ["Holidays", holidayFile, handleHolidayChange],
    ["Current inventory", inventoryFile, handleInventoryChange],
  ];
  const ready = fields.filter(([,file]) => file).length;

  return (
    <section className="data-input-page">
      <header className="page-title">
        <h1>New forecast</h1>
        <p>Use your latest sales and stock data to plan the next seven days.</p>
      </header>
      <div className="upload-main-card">
        <div className="upload-card-header">
          <div>
            <h2>Choose three CSV files</h2>
            <p>Select a file again to replace it before running the forecast.</p>
          </div>
          <strong aria-live="polite">{ready} of 3 selected</strong>
        </div>
        <div className="upload-files">
          {fields.map(([title, file, onChange]) => (
            <label key={title} className={"upload-file-card" + (file ? " chosen" : "")}>
              <input type="file" accept=".csv,text/csv" disabled={loading}
                aria-label={title} onChange={e => { setMessage(""); onChange(e); }} />
              {file ? <CheckCircle /> : <FileText />}
              <strong>{title}</strong>
              <span>{file?.name || "Choose CSV"}</span>
            </label>
          ))}
        </div>
        <div className="po-toolbar">
          <button className="generate-button" onClick={handleUpload} disabled={loading || ready !== 3}>
            {loading ? <Loader2 className="spin" size={17} /> : <Upload size={17} />}
            {loading ? stage : "Upload and forecast"}
          </button>
          {message && <button className="download-po-button" onClick={() => navigate("dashboard")}>View dashboard</button>}
        </div>
        {message && <p className="upload-success" role="status">{message}</p>}
        {error && <p className="upload-error" role="alert"><AlertCircle size={18} /> {error}</p>}
      </div>
      <div className="pipeline-info-card">
        <h2><Database size={18} /> What happens after upload?</h2>
        <p>The new results replace the previous forecast. Compare XGBoost, LSTM and Prophet predictions, explore stores with similar sales and review suggested purchase orders.</p>
      </div>
    </section>
  );
}

export default DataInput;
