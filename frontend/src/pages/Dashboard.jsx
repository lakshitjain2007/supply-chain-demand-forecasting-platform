import React, { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw, CalendarDays, Upload, RotateCcw } from "lucide-react";

const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const number = value => Math.round(value).toLocaleString("en-US");
const day = (date, options) => new Date(date).toLocaleDateString("en-US",
  { timeZone: "UTC", ...options });
const dateLabel = date => day(date, { month: "short", day: "numeric" });

function aggregate(rows) {
  const dates = new Map();
  const stores = new Map();
  for (const row of rows) {
    const value = Number(row.forecastSales);
    if (!Number.isFinite(value) || !row.date || !Number.isFinite(Date.parse(row.date)) || row.store == null) continue;
    dates.set(row.date, (dates.get(row.date) || 0) + value);
    stores.set(row.store, (stores.get(row.store) || 0) + value);
  }
  const daily = [...dates].map(([date, total]) => ({ date, total }))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const ranking = [...stores].sort((a, b) => b[1] - a[1]);
  return { daily, ranking };
}

export default function Dashboard({ navigate }) {
  const [data, setData] = useState(null);
  const [insight, setInsight] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [selected, select] = useState(null);
  const refresh = () => setVersion(v => v + 1);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    setInsight("");
    select(null);
    async function load() {
      try {
        const response = await fetch(api + "/forecast", { signal });
        const result = await response.json();
        if (!response.ok || !result.success) {
          if (result.error?.includes("Forecast file not found")) {
            setData(null);
            return;
          }
          throw new Error("Forecast unavailable");
        }
        setData(aggregate(result.data?.xgboost?.forecast || []));
        fetch(api + "/ai-assistant/chart-insights", { signal })
          .then(res => res.ok ? res.json() : null)
          .then(body => {
            const summary = body?.insights?.xgboost;
            if (!signal.aborted && typeof summary === "string") setInsight(summary.trim());
          }).catch(() => {});
      } catch {
        if (!signal.aborted) {
          setData(null);
          setError("Couldn’t load the forecast. Check that the backend is running and try again.");
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [version]);

  if (!data?.daily.length) return (
    <section className="nx-welcome" aria-live="polite">
      <div className="nx-sample" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <h1>{loading ? "Loading forecast…" : error ? "Forecast unavailable" : "Start your first forecast"}</h1>
      {!loading && <>
        <p>{error || "Upload sales history, holidays and current inventory to see demand by day and store."}</p>
        <button className="nx-cta" onClick={error ? refresh : () => navigate("upload")}>
          {error ? <><RotateCcw size={16}/> Try again</> : <><Upload size={16}/> Choose CSV files</>}
        </button>
      </>}
    </section>
  );

  const { daily, ranking } = data;
  const total = daily.reduce((sum, d) => sum + d.total, 0);
  const peak = daily.reduce((best, d) => d.total > best.total ? d : best);
  const focus = daily.find(d => d.date === selected) || peak;
  const last = daily[daily.length - 1].date;
  return (
    <section className="nx-home">
      <div className="nx-heading">
        <h1>Demand overview</h1>
        <div className="nx-period"><CalendarDays size={16}/>
          {dateLabel(daily[0].date)} – {dateLabel(last)}, {day(last, {year:"numeric"})}
          <button aria-label="Refresh forecast" title="Refresh forecast" onClick={refresh} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""}/>
          </button>
        </div>
      </div>
      <div className="nx-stats">
        <div><span>Forecast demand</span><strong>{number(total)}</strong><small>XGBoost · {daily.length} days</small></div>
        <div><span>Daily average</span><strong>{number(total / daily.length)}</strong><small>All stores combined</small></div>
        <div><span>Peak demand</span><strong>{number(peak.total)}</strong><small>{day(peak.date,{weekday:"long",month:"short",day:"numeric"})}</small></div>
        <div><span>Active stores</span><strong>{ranking.length}</strong><button onClick={() => navigate("clustering")}>View clusters <ArrowUpRight size={14}/></button></div>
      </div>
      <div className="nx-pair">
        <article className="nx-block">
          <div className="nx-row"><h2>Daily demand</h2><button onClick={() => navigate("forecasting")}>Compare models <ArrowUpRight size={15}/></button></div>
          <div className="nx-focus" aria-live="polite">
            {dateLabel(focus.date)} <strong>{number(focus.total)}</strong> {focus === peak && <span>Peak day</span>}
          </div>
          <div className="nx-bars" role="group" aria-label="Forecast by day">
            {daily.map(d => (
              <button key={d.date} onClick={() => select(d.date)}
                aria-pressed={d === focus} aria-label={dateLabel(d.date) + ", " + number(d.total)}>
                <span><i style={{height: Math.max(0, d.total) / Math.max(1, peak.total) * 100 + "%"}}/></span>
                {day(d.date,{weekday:"short"})}<small>{dateLabel(d.date)}</small>
              </button>
            ))}
          </div>
        </article>
        <article className="nx-block nx-leaders">
          <h2>Top stores</h2><p>By total forecast demand</p>
          <ol>{ranking.slice(0,5).map(([store, value]) => (
            <li key={store}>
              <div className="nx-row"><span>Store {store}</span><strong>{number(value)}</strong></div>
              <div className="nx-track"><i style={{width: Math.max(0,value) / Math.max(1,ranking[0][1]) * 100 + "%"}}/></div>
            </li>
          ))}</ol>
        </article>
      </div>
      {insight && <article className="nx-note"><h2>Forecast insight</h2><p>{insight}</p></article>}
    </section>
  );
}
