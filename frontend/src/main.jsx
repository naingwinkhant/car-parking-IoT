import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  CircleAlert,
  CalendarDays,
  Pencil,
  Radio,
} from "lucide-react";
import { createRoot } from "react-dom/client";
import { api, simulationEnabled } from "./service";
import { Sidebar, Topbar, Badge } from "./components/WorkspaceChrome";
import {
  Stats,
  ParkingMap,
  ActivityPanel,
  Chart,
} from "./components/Dashboard";
import { DataView, Modal, Editor, Login } from "./components/Views";
import { displayStatus, fmtTime, fmtDate } from "./lib/format";
import "./style.css";
function App() {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [page, setPage] = useState("Overview"),
    [open, setOpen] = useState(false),
    [dark, setDark] = useState(
      () => localStorage.getItem("parksight.theme") === "dark",
    ),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [loading, setLoading] = useState(true);
  const notify = (message) => setToast(message);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("parksight.theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const refresh = async () => {
    try {
      const d = await api.dashboard();
      setData(d);
      setError("");
    } catch (e) {
      setError(e.message);
      if (!simulationEnabled && !sessionStorage.getItem("parksight.token"))
        setData(null);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
    if (!simulationEnabled) {
      const t = setInterval(refresh, 10000);
      return () => clearInterval(t);
    }
  }, []);
  const save = async (resource, item, payload) => {
    const result = await api.mutate(
      resource,
      item
        ? "PATCH"
        : resource === "profile" || resource === "settings"
          ? "PATCH"
          : "POST",
      item?.id,
      payload,
    );
    if (simulationEnabled) setData(result);
    else await refresh();
    notify("Changes saved");
  };
  const markPaid = async (id) => {
    try {
      const result = await api.markPaid(id);
      if (simulationEnabled) setData(result);
      else await refresh();
      notify("Payment recorded");
    } catch (e) {
      notify(e.message);
    }
  };
  const exportCsv = () => {
    const rows = [
      ["Type", "Description", "Time"],
      ...(data?.events || []).map((e) => [e.type, e.description, e.created_at]),
    ];
    const csv = rows
      .map((r) =>
        r
          .map((v) => {
            let s = String(v ?? "");
            if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "parking-activity.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Activity report exported");
  };
  if (loading)
    return (
      <div className="loading">
        <RefreshCw className="spin" size={22} /> Loading workspace…
      </div>
    );
  if (!data)
    return (
      <Login
        onLogin={async (email, password) => {
          await api.login(email, password);
          await refresh();
        }}
      />
    );
  const titles = {
    Overview: "Parking overview",
    "Parking slots": "Parking slots",
    Vehicles: "Vehicle management",
    Users: "User management",
    "Parking history": "Parking history",
    "Activity log": "Activity log",
    Reports: "Parking reports",
    Settings: "System settings",
  };
  const subtitles = {
    Overview: "Monitor your facility and parking operations in real time.",
    "Parking slots": "Inspect and manage parking spaces across the facility.",
    Vehicles: "Manage registered vehicles and their owners.",
    Users: "Manage workspace accounts and permissions.",
    "Parking history": "Review completed and active parking sessions.",
    "Activity log": "Review parking entries, exits and reservations.",
    Reports: "Explore parking movement trends and export activity.",
    Settings: "Configure your parking facility.",
  };
  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        setPage={setPage}
        open={open}
        setOpen={setOpen}
        user={data.user}
        facility={data.settings?.facility_name || "North Garage"}
      />
      <div className="workspace">
        <Topbar
          page={page}
          user={data.user}
          onMenu={() => setOpen(true)}
          dark={dark}
          setDark={setDark}
          events={data.events || []}
          onProfile={() => setModal({ resource: "profile", item: data.user })}
          onLogout={async () => {
            if (simulationEnabled) {
              setModal({ resource: "demo" });
            } else {
              try {
                await api.logout();
              } finally {
                setData(null);
                setPage("Overview");
              }
            }
          }}
        />
        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="page-kicker">
                <span /> FACILITY WORKSPACE
              </div>
              <h1>{titles[page]}</h1>
              <p>{subtitles[page]}</p>
            </div>
            <div className="heading-actions">
              <span className="date-pill">
                <CalendarDays size={16} />
                {fmtDate(new Date())}
              </span>
              {data.user?.role === "admin" &&
                ["Overview", "Reports", "Activity log"].includes(page) && (
                  <button className="primary-btn" onClick={exportCsv}>
                    <Download size={16} /> Export report
                  </button>
                )}
            </div>
          </div>
          {error && (
            <div className="error-banner">
              <CircleAlert size={18} /> {error}
              <button onClick={refresh}>Retry</button>
            </div>
          )}
          {page === "Overview" && (
            <>
              <Stats
                slots={data.slots || []}
                sessions={data.sessions || []}
                activeCount={data.active_session_count}
              />
              <div className="section-title">
                <div>
                  <h2>Facility monitoring</h2>
                  <p>Live view of parking operations</p>
                </div>
                <span
                  className={`connection ${simulationEnabled ? "simulation" : ""}`}
                >
                  <Radio size={14} />
                  {simulationEnabled
                    ? "Simulation mode"
                    : error
                      ? "Connection interrupted"
                      : "API connected"}
                </span>
              </div>
              <div className="monitor-grid">
                <ParkingMap
                  facility={data.settings?.facility_name || "North Garage"}
                  slots={data.slots || []}
                  onSelect={(slot) => setModal({ slot })}
                  onViewAll={() => setPage("Parking slots")}
                />
                <ActivityPanel
                  events={data.events || []}
                  onViewAll={() => setPage("Activity log")}
                />
              </div>
              <Chart events={data.events || []} />
            </>
          )}
          {[
            "Parking slots",
            "Vehicles",
            "Users",
            "Parking history",
            "Activity log",
          ].includes(page) && (
            <DataView
              page={page}
              data={data}
              onSelect={(slot) => setModal({ slot })}
              onEdit={(resource, item) => setModal({ resource, item })}
              onMarkPaid={markPaid}
              notify={notify}
            />
          )}
          {page === "Reports" && <Chart events={data.events || []} />}
          {page === "Settings" && (
            <section className="panel settings-panel">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">CONFIGURATION</div>
                  <h2>Facility settings</h2>
                  <p>{data.settings?.facility_name || "North Garage"}</p>
                </div>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    setModal({
                      resource: "settings",
                      item: data.settings || {},
                    })
                  }
                >
                  <Pencil size={16} /> Edit
                </button>
              </div>
              {simulationEnabled && (
                <button
                  className="secondary-btn"
                  onClick={() => setModal({ resource: "demo" })}
                >
                  Switch simulation role
                </button>
              )}
              {!simulationEnabled && (
                <div className="device-list">
                  <h3>Registered devices</h3>
                  {(data.devices || []).map((d) => (
                    <div key={d.id}>
                      <strong>
                        {d.name} · ID {d.id}
                      </strong>
                      <small>
                        {d.enabled ? "Enabled" : "Disabled"} ·{" "}
                        {d.last_seen_at
                          ? "Last seen " +
                            fmtDate(d.last_seen_at) +
                            " " +
                            fmtTime(d.last_seen_at)
                          : "Awaiting first reading"}
                      </small>
                    </div>
                  ))}
                  {!data.devices?.length && (
                    <p className="muted">
                      Register a gateway with the parking:device command.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
          <footer className="workspace-footer">
            <span>ParkSight Operations</span>
            <span>
              {simulationEnabled
                ? "Development simulation · Local data"
                : "Connected workspace"}
            </span>
          </footer>
        </main>
      </div>
      {modal?.slot && (
        <Modal
          title={`Slot ${modal.slot.number}`}
          onClose={() => setModal(null)}
        >
          <div className="detail-list">
            <div>
              <span>Status</span>
              <Badge status={displayStatus(modal.slot)} />
            </div>
            {modal.slot.sensor_state && (
              <div>
                <span>Sensor</span>
                <strong>{modal.slot.sensor_state}</strong>
              </div>
            )}
            <div>
              <span>Slot ID</span>
              <strong>{modal.slot.id}</strong>
            </div>
            <div>
              <span>Vehicle</span>
              <strong>
                {data.vehicles?.find((v) => v.id === modal.slot.vehicle_id)
                  ?.plate || "—"}
              </strong>
            </div>
            <div>
              <span>Last updated</span>
              <strong>
                {fmtDate(modal.slot.last_updated)}{" "}
                {fmtTime(modal.slot.last_updated)}
              </strong>
            </div>
          </div>
          {simulationEnabled && data.user?.role === "admin" && (
            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={async () => {
                  setData(await api.simulateSlot(modal.slot.id));
                  setModal(null);
                  notify("Simulation updated");
                }}
              >
                Simulate {modal.slot.status === "Occupied" ? "exit" : "entry"}
              </button>
            </div>
          )}
        </Modal>
      )}
      {modal?.resource && modal.resource !== "demo" && (
        <Editor
          key={modal.resource + (modal.item?.id || "new")}
          resource={modal.resource}
          item={modal.item}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
      {modal?.resource === "demo" && (
        <Modal title="Simulation role" onClose={() => setModal(null)}>
          <p className="muted">Choose a local development role.</p>
          <div className="modal-actions">
            {["admin", "user"].map((role) => (
              <button
                className="secondary-btn"
                key={role}
                onClick={async () => {
                  setData(await api.setDemoRole(role));
                  setPage("Overview");
                  setModal(null);
                  notify("Simulation role switched");
                }}
              >
                {role === "admin" ? "Administrator" : "Member"}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
