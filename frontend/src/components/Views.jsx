import React, { useEffect, useState } from "react";
import {
  Search,
  X,
  Plus,
  Pencil,
  ListFilter,
} from "lucide-react";
import { Badge, Brand } from "./WorkspaceChrome";
import { displayStatus, fmtTime, fmtDate, parkingFee, fmtKyats } from "../lib/format";
export function DataView({ page, data, onSelect, onEdit, onMarkPaid }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  useEffect(() => {
    setSearch("");
    setFilter("All");
  }, [page]);
  const config = {
    "Parking slots": {
      key: "slots",
      resource: "parking-slots",
      cols: [
        ["number", "Slot number"],
        ["status", "Status"],
        ["vehicle_id", "Vehicle ID"],
        ["last_updated", "Last updated"],
      ],
    },
    Vehicles: {
      key: "vehicles",
      resource: "vehicles",
      cols: [
        ["plate", "Plate number"],
        ["make", "Make"],
        ["user_id", "Owner ID"],
      ],
    },
    Users: {
      key: "users",
      resource: "users",
      cols: [
        ["name", "Name"],
        ["email", "Email"],
        ["role", "Role"],
      ],
    },
    "Parking history": {
      key: "sessions",
      cols: [
        ["slot_id", "Slot"],
        ["vehicle_id", "Vehicle"],
        ["entered_at", "Entry time"],
        ["exited_at", "Exit time"],
        ["fee_kyats", "Parking fee"],
        ["paid_at", "Payment"],
      ],
    },
    "Activity log": {
      key: "events",
      cols: [
        ["type", "Event"],
        ["description", "Details"],
        ["created_at", "Time"],
      ],
    },
  };
  const c = config[page];
  if (!c) return null;
  const rows = (data[c.key] || []).filter(
    (r) =>
      (filter === "All" || displayStatus(r) === filter) &&
      Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
  );
  return (
    <section className="panel table-panel">
      {page === "Parking history" && (
        <p className="muted">Rate: 500 kyats per half hour, rounded to the nearest 30 minutes. Minimum 500 kyats. Active sessions show an estimate.</p>
      )}
      <div className="table-tools">
        <label className="search-field">
          <Search size={18} />
          <input
            placeholder={`Search ${page.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {page === "Parking slots" && (
          <div className="select-wrap">
            <ListFilter size={15} />
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {["All", "Available", "Occupied", "Reserved"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
        {c.resource && data.user?.role === "admin" && (
          <button
            className="primary-btn"
            onClick={() => onEdit(c.resource, null)}
          >
            <Plus size={17} /> Add{" "}
            {page === "Parking slots"
              ? "slot"
              : page === "Vehicles"
                ? "vehicle"
                : "user"}
          </button>
        )}
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {c.cols.map(([k, l]) => (
                <th key={k}>{l}</th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {c.cols.map(([k], i) => (
                  <td key={k}>
                    {k === "fee_kyats" ? (
                      <>{fmtKyats(r.fee_kyats ?? parkingFee(r.entered_at, r.exited_at || Date.now()))}{!r.exited_at && " (est.)"}</>
                    ) : k === "paid_at" ? (
                      r.exited_at ? (r.paid_at ? "Paid" : "Unpaid") : "In progress"
                    ) : k === "status" ? (
                      <Badge status={displayStatus(r)} />
                    ) : k === "slot_id" ? (
                      data.slots?.find((s) => s.id === r[k])?.number || r[k]
                    ) : k === "vehicle_id" ? (
                      data.vehicles?.find((v) => v.id === r[k])?.plate ||
                      r[k] ||
                      "—"
                    ) : k.includes("at") || k === "last_updated" ? (
                      r[k] ? (
                        fmtDate(r[k]) + " " + fmtTime(r[k])
                      ) : (
                        "—"
                      )
                    ) : (
                      (r[k] ?? "—")
                    )}
                  </td>
                ))}
                <td>
                  <div className="row-actions">
                    {page === "Parking history" && data.user?.role === "admin" && r.exited_at && !r.paid_at && (
                      <button className="text-link" onClick={() => onMarkPaid(r.id)}>Mark paid</button>
                    )}
                    {page === "Parking slots" && (
                      <button className="text-link" onClick={() => onSelect(r)}>
                        Details
                      </button>
                    )}
                    {c.resource && data.user?.role === "admin" && (
                      <button
                        className="icon-btn"
                        aria-label="Edit"
                        onClick={() => onEdit(c.resource, r)}
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No matching records.</p>}
      </div>
    </section>
  );
}
export function Modal({ title, children, onClose }) {
  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
const fields = {
  "parking-slots": [
    ["number", "Slot number", "text"],
    ["status", "Status", "status"],
    ["vehicle_id", "Vehicle ID (optional)", "optionalNumber"],
    ["device_id", "Device ID (optional)", "optionalNumber"],
    ["sensor_channel", "Sensor channel (optional)", "optionalNumber"],
  ],
  vehicles: [
    ["plate", "Plate number", "text"],
    ["make", "Make", "text"],
    ["user_id", "Owner ID", "number"],
  ],
  users: [
    ["name", "Name", "text"],
    ["email", "Email", "email"],
    ["role", "Role", "role"],
    ["password", "Password", "password"],
  ],
  profile: [
    ["name", "Name", "text"],
    ["email", "Email", "email"],
  ],
  settings: [["facility_name", "Facility name", "text"]],
};
export function Editor({ resource, item, onClose, onSave }) {
  const [form, setForm] = useState(
    item ? { ...item } : { role: "user", status: "Available" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {};
      for (const [k, , type] of fields[resource]) {
        if (k === "status" && item?.status === "Occupied") continue;
        if (type === "optionalNumber") {
          payload[k] =
            form[k] === "" || form[k] == null ? null : Number(form[k]);
          continue;
        }
        if (form[k] !== undefined && form[k] !== "")
          payload[k] = type === "number" ? Number(form[k]) : form[k];
      }
      await onSave(resource, item, payload);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={
        resource === "profile"
          ? "My profile"
          : resource === "settings"
            ? "Facility settings"
            : `${item ? "Edit" : "Add"} ${resource === "parking-slots" ? "slot" : resource === "vehicles" ? "vehicle" : "user"}`
      }
      onClose={onClose}
    >
      <form onSubmit={submit} className="form">
        {fields[resource]
          .filter(([k]) => !(k === "status" && item?.status === "Occupied"))
          .map(([k, label, type]) => (
            <label key={k}>
              {label}
              {type === "status" ? (
                <select
                  value={form[k] || "Available"}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                >
                  <option>Available</option>
                  <option>Reserved</option>
                </select>
              ) : type === "role" ? (
                <select
                  value={form[k] || "user"}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              ) : (
                <input
                  type={type === "optionalNumber" ? "number" : type}
                  min={type === "optionalNumber" ? 0 : undefined}
                  minLength={type === "password" ? 12 : undefined}
                  required={
                    type === "optionalNumber"
                      ? false
                      : type !== "password" || !item
                  }
                  value={form[k] ?? ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              )}
            </label>
          ))}
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-btn" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="login-screen">
      <div className="login-card">
        <Brand />
        <h1>Sign in to ParkSight</h1>
        <p>Access your parking operations workspace.</p>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await onLogin(email, password);
            } catch (e) {
              setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary-btn" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
