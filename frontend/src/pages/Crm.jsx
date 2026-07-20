import { useState } from "react";
import "./Crm.css";
import Leads from "./crm/Leads";
import Campaigns from "./crm/Campaigns";
import Scraper from "./crm/Scraper";
import Verification from "./crm/Verification";
import Settings from "./crm/Settings";

const NAV = [
  { key: "leads", label: "Leads", View: Leads },
  { key: "campaigns", label: "Campaigns", View: Campaigns },
  { key: "scraper", label: "Scraper", View: Scraper },
  { key: "verification", label: "Verification", View: Verification },
  { key: "settings", label: "Settings", View: Settings },
];

export default function Crm({ user, onSignOut }) {
  const [active, setActive] = useState("leads");
  const ActiveView = NAV.find((n) => n.key === active).View;

  return (
    <div className="crm">
      <aside className="crm__sidebar">
        <div className="crm__brand">
          <img className="crm__logo" src="/logo.png" alt="Scrapper" />
          <span className="crm__brand-name">Scrapper</span>
        </div>

        <nav className="crm__nav">
          {NAV.map((item) => (
            <button
              key={item.key}
              className={
                "crm__nav-item" +
                (active === item.key ? " crm__nav-item--active" : "")
              }
              onClick={() => setActive(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="crm__user">
          {user && (
            <div className="crm__user-info">
              <div className="crm__user-name">{user.name}</div>
              <div className="crm__user-email">{user.email}</div>
            </div>
          )}
          <button className="crm__signout" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="crm__main">
        <ActiveView />
      </main>
    </div>
  );
}
