import React, { useEffect, useRef, useState } from "react";
import { Menu, Upload } from "lucide-react";
import Sidebar, { links } from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import AIInsights from "./pages/AIInsights";
import Clustering from "./pages/Clustering";
import DemandForecasting from "./pages/DemandForecasting";
import DataInput from "./pages/DataInput";
import PORecommendations from "./pages/PORecommendations";
import EmailSettings from "./pages/EmailSettings";

const pages = {
  dashboard: Dashboard, forecasting: DemandForecasting, clustering: Clustering,
  "ai-insights": AIInsights, orders: PORecommendations, upload: DataInput,
  "email-settings": EmailSettings,
};

export default function App() {
  const [active, setActive] = useState("dashboard");
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const Page = pages[active];
  const label = links.find(item => item.id === active)?.label || "New analysis";

  function closeMenu() {
    setOpen(false);
    toggle.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const escape = event => { if (event.key === "Escape") closeMenu(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  function navigate(id) {
    setActive(id);
    setOpen(false);
    window.scrollTo(0, 0);
  }

  return (
    <div className="nexus">
      {open && <button className="nx-shade" aria-label="Close navigation" onClick={closeMenu} />}
      <Sidebar {...{ active, open, navigate, closeMenu }} />
      <div className="nx-body">
        <header className="nx-top">
          <button ref={toggle} className="nx-menu" onClick={() => setOpen(true)}
            aria-expanded={open} aria-controls="nav" aria-label="Open navigation"><Menu /></button>
          <span className="nx-crumb">Workspace</span>
          <strong>{label}</strong>
          {active !== "upload" && <button className="nx-cta" onClick={() => navigate("upload")}>
            <Upload size={16} /> New analysis
          </button>}
        </header>
        <div className="nx-content">
          <Page navigate={navigate} />
        </div>
      </div>
    </div>
  );
}
