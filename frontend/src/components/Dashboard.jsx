import React, { useMemo, useState } from "react";
import {
  CarFront,
  ChevronRight,
  MapPin,
  Layers,
  CircleParking,
  Car,
  Clock3,
  ArrowUpRight,
  ArrowDownLeft,
  Activity,
  CalendarDays,
  ListFilter,
} from "lucide-react";
import {
  statusClass,
  displayStatus,
  fmtDate,
  relative,
} from "../lib/format";
const statDefs = [
  {
    label: "Total parking slots",
    icon: Layers,
    tone: "blue",
    key: "total",
    sub: "Across this facility",
  },
  {
    label: "Available slots",
    icon: CircleParking,
    tone: "green",
    key: "available",
    sub: "Ready for parking",
  },
  {
    label: "Occupied slots",
    icon: CarFront,
    tone: "red",
    key: "occupied",
    sub: "Currently in use",
  },
  {
    label: "Parked vehicles",
    icon: Car,
    tone: "purple",
    key: "parked",
    sub: "Active parking sessions",
  },
];
export function Stats({ slots, sessions, activeCount }) {
  const counts = {
    total: slots.length,
    available: slots.filter((s) => displayStatus(s) === "Available").length,
    occupied: slots.filter((s) => displayStatus(s) === "Occupied").length,
    parked: activeCount ?? sessions.filter((s) => !s.exited_at).length,
  };
  return (
    <div className="stats-grid">
      {statDefs.map(({ label, icon: Icon, tone, key, sub }) => (
        <div className="stat-card" key={key}>
          <div className="stat-top">
            <span className={`stat-icon ${tone}`}>
              <Icon size={21} strokeWidth={1.9} />
            </span>
            <ArrowUpRight size={16} className="stat-arrow" />
          </div>
          <div className="stat-value">{counts[key]}</div>
          <strong>{label}</strong>
          <small>{sub}</small>
        </div>
      ))}
    </div>
  );
}
export function ParkingMap({ slots, onSelect, onViewAll, facility }) {
  const [filter, setFilter] = useState("All");
  const shown = slots;
  const half = Math.ceil(shown.length / 2);
  return (
    <section className="panel map-panel">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">
            <span className="live-dot" /> LIVE MONITORING
          </div>
          <h2>Parking layout</h2>
          <p>
            {facility} <span className="sep">·</span> Level 1
          </p>
        </div>
        <div className="select-wrap">
          <ListFilter size={15} />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter parking status"
          >
            {["All", "Available", "Occupied", "Reserved", "Unverified"].map(
              (v) => (
                <option key={v} value={v}>
                  {v === "All" ? "All statuses" : v}
                </option>
              ),
            )}
          </select>
        </div>
      </div>
      <div className="map-area">
        <div className="map-label">
          <MapPin size={13} /> LEVEL 01 <span> / </span>{" "}
          {facility.toUpperCase()}
        </div>
        <div className="bay-row">
          {shown.slice(0, half).map((s) => (
            <Bay
              key={s.id}
              slot={s}
              onSelect={onSelect}
              dimmed={filter !== "All" && displayStatus(s) !== filter}
            />
          ))}
        </div>
        <div className="drive-lane">
          <span>←</span>
          <div />
          <span>→</span>
        </div>
        <div className="bay-row bottom-bays">
          {shown.slice(half).map((s) => (
            <Bay
              key={s.id}
              slot={s}
              onSelect={onSelect}
              dimmed={filter !== "All" && s.status !== filter}
            />
          ))}
        </div>
        <div className="map-exit">
          <span>↗</span> EXIT
        </div>
      </div>
      <div className="map-footer">
        <div className="legend">
          {[
            "Available",
            "Occupied",
            "Reserved",
            ...(slots.some((s) => displayStatus(s) === "Unverified")
              ? ["Unverified"]
              : []),
          ].map((s) => (
            <span key={s}>
              <i className={statusClass(s)} />
              {s}
            </span>
          ))}
        </div>
        <button className="text-link" onClick={onViewAll}>
          View all slots <ChevronRight size={15} />
        </button>
      </div>
    </section>
  );
}
function Bay({ slot, onSelect, dimmed }) {
  const status = displayStatus(slot);
  return (
    <button
      className={`bay ${statusClass(status)} ${dimmed ? "dimmed" : ""}`}
      onClick={() => onSelect(slot)}
      title={`${slot.number} · ${status}`}
    >
      <span>
        {status === "Unverified" ? (
          <span className="reserved-mark">?</span>
        ) : status === "Occupied" ? (
          <CarGlyph />
        ) : status === "Reserved" ? (
          <span className="reserved-mark">R</span>
        ) : (
          <span className="empty-mark">P</span>
        )}
      </span>
      <small>{slot.number}</small>
    </button>
  );
}
export function ActivityPanel({ events, onViewAll }) {
  return (
    <section className="panel activity-panel">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">OPERATIONS</div>
          <h2>Recent activity</h2>
        </div>
        <span className="heading-icon">
          <Activity size={18} />
        </span>
      </div>
      <div className="activity-list">
        {events.slice(0, 5).map((e) => (
          <div className="activity-row" key={e.id}>
            <span
              className={`activity-icon ${e.type === "entry" ? "entry" : e.type === "exit" ? "exit" : "reserve"}`}
            >
              {e.type === "entry" ? (
                <ArrowDownLeft size={17} />
              ) : e.type === "exit" ? (
                <ArrowUpRight size={17} />
              ) : (
                <Clock3 size={17} />
              )}
            </span>
            <div>
              <strong>
                {e.type === "entry"
                  ? "Vehicle entered"
                  : e.type === "exit"
                    ? "Vehicle exited"
                    : "Slot reserved"}
              </strong>
              <p>{e.description}</p>
              <small>{relative(e.created_at)}</small>
            </div>
          </div>
        ))}
        {!events.length && <p className="muted">No recent activity.</p>}
      </div>
      <button className="activity-link" onClick={onViewAll}>
        View activity log <ChevronRight size={15} />
      </button>
    </section>
  );
}
export function Chart({ events }) {
  const [range, setRange] = useState("7 days");
  const data = useMemo(() => {
    const days = range === "7 days" ? 7 : 14;
    return Array.from({ length: days }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - days + 1 + i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      return {
        label: d.toLocaleDateString([], { weekday: "short" }),
        date: d,
        entry: events.filter(
          (e) =>
            e.type === "entry" &&
            new Date(e.created_at) >= d &&
            new Date(e.created_at) < next,
        ).length,
        exit: events.filter(
          (e) =>
            e.type === "exit" &&
            new Date(e.created_at) >= d &&
            new Date(e.created_at) < next,
        ).length,
      };
    });
  }, [events, range]);
  const max = Math.max(4, ...data.flatMap((d) => [d.entry, d.exit]));
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">PERFORMANCE</div>
          <h2>Parking statistics</h2>
          <p>Vehicle movements over time</p>
        </div>
        <div className="select-wrap">
          <CalendarDays size={15} />
          <select value={range} onChange={(e) => setRange(e.target.value)}>
            <option>7 days</option>
            <option>14 days</option>
          </select>
        </div>
      </div>
      <div className="chart">
        <div className="chart-y">
          {[1, 0.75, 0.5, 0.25, 0].map((n) => (
            <span key={n}>{Math.round(n * max)}</span>
          ))}
        </div>
        <div className="chart-plot">
          <div className="gridlines">
            {[0, 1, 2, 3, 4].map((n) => (
              <i key={n} />
            ))}
          </div>
          <div className="bars">
            {data.map((d, i) => (
              <div
                className="bar-group"
                key={i}
                title={`${fmtDate(d.date)}: ${d.entry} entries, ${d.exit} exits`}
              >
                <div className="bar-pair">
                  <i style={{ height: `${(d.entry / max) * 100}%` }} />
                  <i style={{ height: `${(d.exit / max) * 100}%` }} />
                </div>
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="legend chart-legend">
        <span>
          <i className="entry-dot" />
          Entries
        </span>
        <span>
          <i className="exit-dot" />
          Exits
        </span>
      </div>
    </section>
  );
}

function CarGlyph() {
  return (
    <svg viewBox="0 0 30 52" className="car-glyph" aria-hidden="true">
      <rect x="3" y="1" width="24" height="50" rx="8" fill="currentColor" />
      <path
        d="M7 16 Q15 12 23 16 L21 23 Q15 21 9 23 Z M9 35 Q15 37 21 35 L22 40 Q15 43 8 40Z"
        fill="#fff"
        opacity=".64"
      />
      <path
        d="M7 24 L7 33 M23 24 L23 33"
        stroke="#fff"
        strokeWidth="1.5"
        opacity=".5"
      />
      <path
        d="M7 7h4 M19 7h4"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".8"
      />
    </svg>
  );
}
