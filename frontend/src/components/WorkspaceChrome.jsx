import React, { useState } from "react";
import {
  LayoutDashboard,
  ParkingSquare,
  CarFront,
  Users,
  History,
  ChartNoAxesCombined,
  Settings2,
  ChevronDown,
  ChevronRight,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  MapPin,
  Clock3,
  UserRound,
  LogOut,
} from "lucide-react";
import { statusClass } from "../lib/format";
const navigation = [
  { label: "Overview", icon: LayoutDashboard, group: "Workspace" },
  { label: "Parking slots", icon: ParkingSquare, group: "Workspace" },
  { label: "Vehicles", icon: CarFront, group: "Workspace", admin: true },
  { label: "Users", icon: Users, group: "Workspace", admin: true },
  { label: "Parking history", icon: Clock3, group: "Insights" },
  { label: "Activity log", icon: History, group: "Insights" },
  {
    label: "Reports",
    icon: ChartNoAxesCombined,
    group: "Insights",
    admin: true,
  },
  { label: "Settings", icon: Settings2, group: "System", admin: true },
];
export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <span>P</span>
        <i />
      </div>
      <div>
        <strong>ParkSight</strong>
        <small>Parking operations</small>
      </div>
    </div>
  );
}
export function Badge({ status }) {
  return (
    <span className={`badge ${statusClass(status)}`}>
      <i />
      {status}
    </span>
  );
}
export function Sidebar({ page, setPage, open, setOpen, user, facility }) {
  return (
    <>
      <div
        className={`sidebar-scrim ${open ? "visible" : ""}`}
        onClick={() => setOpen(false)}
      />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Brand />
        <button
          className="close-side"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X size={20} />
        </button>
        <nav>
          {["Workspace", "Insights", "System"].map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-label">{group}</div>
              {navigation
                .filter(
                  (n) =>
                    n.group === group && (!n.admin || user?.role === "admin"),
                )
                .map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    className={`nav-link ${page === label ? "active" : ""}`}
                    onClick={() => {
                      setPage(label);
                      setOpen(false);
                    }}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{label}</span>
                    {page === label && (
                      <ChevronRight size={15} className="nav-arrow" />
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="facility-icon">
            <MapPin size={19} />
          </div>
          <div>
            <small>Active facility</small>
            <strong>{facility}</strong>
          </div>
          <ChevronDown size={15} />
        </div>
      </aside>
    </>
  );
}
export function Topbar({
  page,
  user,
  onMenu,
  dark,
  setDark,
  onProfile,
  onLogout,
  events,
}) {
  const [menu, setMenu] = useState("");
  return (
    <header className="topbar">
      <div className="crumb">
        <button
          className="mobile-menu icon-btn"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <span>Workspace</span>
        <ChevronRight size={15} />
        <strong>{page}</strong>
      </div>
      <div className="top-actions">
        <button
          className="icon-btn"
          onClick={() => setDark(!dark)}
          aria-label="Toggle color theme"
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <div className="popover-wrap">
          <button
            className="icon-btn notification"
            aria-label="Notifications"
            onClick={() =>
              setMenu(menu === "notifications" ? "" : "notifications")
            }
          >
            <Bell size={19} />
            <i />
          </button>
          {menu === "notifications" && (
            <div className="popover">
              <strong>Recent notifications</strong>
              {events.slice(0, 3).map((e) => (
                <p key={e.id}>{e.description}</p>
              ))}
              {!events.length && <p>No notifications yet.</p>}
            </div>
          )}
        </div>
        <div className="top-divider" />
        <div className="popover-wrap">
          <button
            className="user-button"
            onClick={() => setMenu(menu === "user" ? "" : "user")}
          >
            <span className="avatar">
              {(user?.name || "User")
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </span>
            <span className="user-name">
              <strong>{user?.name || "User"}</strong>
              <small>
                {user?.role === "admin" ? "Administrator" : "Member"}
              </small>
            </span>
            <ChevronDown size={15} />
          </button>
          {menu === "user" && (
            <div className="popover">
              <button
                onClick={() => {
                  onProfile();
                  setMenu("");
                }}
              >
                <UserRound size={16} /> My profile
              </button>
              <button onClick={onLogout}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
