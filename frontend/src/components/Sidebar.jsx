import React from "react";
import { LayoutGrid, ChartSpline, Network, ShoppingCart, MessagesSquare, X } from "lucide-react";

export const links = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "forecasting", label: "Demand forecasting", icon: ChartSpline },
  { id: "clustering", label: "Store clustering", icon: Network },
  { id: "orders", label: "Purchase orders", icon: ShoppingCart },
  { id: "ai-insights", label: "Forecast assistant", icon: MessagesSquare },
];

export default function Sidebar({ active, open, navigate, closeMenu }) {
  return (
    <aside className={open ? "nx-rail is-open" : "nx-rail"} id="nav">
      <div className="nx-brand">
        <button onClick={() => navigate("dashboard")} aria-label="Nexus AI home">
          <span className="nx-mark" aria-hidden="true"><i/><i/><i/></span>
          Nexus <small>AI</small>
        </button>
        <button className="nx-close" onClick={closeMenu} aria-label="Close menu"><X /></button>
      </div>
      <nav aria-label="Workspace">
        <span>Planning tools</span>
        {links.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={active === id ? "page" : undefined}
            onClick={() => navigate(id)}>
            <Icon size={19} strokeWidth={1.8} /> {label}
          </button>
        ))}
      </nav>
      <button className="nx-import" onClick={() => navigate("upload")}>
        <svg className="nx-route" viewBox="0 0 188 74" aria-hidden="true" fill="none">
          <path d="M0 62H188M8 57H31M62 57H108M150 57H174" stroke="#b7c9fb" strokeWidth="2"/>
          <path d="M15 51V25l29-12 30 12v26" stroke="#8eaefa" strokeWidth="3" fill="white"/>
          <path d="M25 51V32h38v19" fill="#c5d5ff"/>
          <path d="M86 52V23h51v29Z" fill="#385ce0"/>
          <path d="M137 32h13l10 11v9h-23" fill="#13937f"/>
          <path d="M141 35h7l6 8h-13M98 38h24m-9-6 9 6-9 6" stroke="white" strokeWidth="2.5" strokeLinejoin="round"/>
          <g fill="#1d3056" stroke="#edf3ff" strokeWidth="3"><circle cx="100" cy="53" r="7"/><circle cx="147" cy="53" r="7"/></g>
          <path d="M42 51V37h15v14H42Zm16 0V37h15v14H58Zm-8-15V22h15v14H50Z" fill="#ffbc58"/>
          <circle cx="163" cy="13" r="7" fill="#ffc357"/>
        </svg>
        <span>Start a new forecast</span>
        <small>Choose sales, holiday and inventory CSVs</small>

      </button>
    </aside>
  );
}
