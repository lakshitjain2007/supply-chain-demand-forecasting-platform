import React from "react";
import { LayoutGrid, ChartSpline, Network, ShoppingCart, MessagesSquare, Mail, X } from "lucide-react";

export const links = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "forecasting", label: "Demand forecasting", icon: ChartSpline },
  { id: "clustering", label: "Store clustering", icon: Network },
  { id: "orders", label: "PO recommendations", icon: ShoppingCart },
  { id: "ai-insights", label: "AI forecast assistant", icon: MessagesSquare },
  { id: "email-settings", label: "Email settings", icon: Mail },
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
        {links.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={active === id ? "page" : undefined}
            onClick={() => navigate(id)}>
            <Icon size={19} strokeWidth={1.8} /> {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
