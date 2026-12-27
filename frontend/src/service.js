import { parkingFee } from "./lib/format";

const now = Date.now();
const at = (minutes) => new Date(now - minutes * 60000).toISOString();
const occupied = new Set([2, 5, 8, 13, 16, 18, 21, 24]);
const reserved = new Set([7, 20]);
const slots = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  number: `A${String(i + 1).padStart(2, "0")}`,
  status: occupied.has(i + 1)
    ? "Occupied"
    : reserved.has(i + 1)
      ? "Reserved"
      : "Available",
  vehicle_id: occupied.has(i + 1) ? i + 1 : null,
  last_updated: at(5 + i * 2),
}));
const vehicles = slots
  .filter((s) => s.status === "Occupied")
  .map((s, i) => ({
    id: s.id,
    plate: `PS ${2180 + i * 137}`,
    make: ["Toyota", "Honda", "Tesla", "Hyundai"][i % 4],
    user_id: 2,
  }));
const sessions = slots
  .filter((s) => s.status === "Occupied")
  .map((s) => ({
    id: s.id,
    slot_id: s.id,
    vehicle_id: s.vehicle_id,
    entered_at: s.last_updated,
    exited_at: null,
  }));
const events = [
  { type: "entry", description: "PS 2317 · Slot A05", created_at: at(2) },
  { type: "exit", description: "PS 1842 · Slot A11", created_at: at(8) },
  { type: "reserve", description: "Slot A20 reserved", created_at: at(15) },
  { type: "entry", description: "PS 2454 · Slot A08", created_at: at(23) },
  { type: "exit", description: "PS 1905 · Slot A03", created_at: at(41) },
  ...Array.from({ length: 13 }, (_, d) =>
    Array.from({ length: 4 + ((d * 7) % 9) }, (_, i) => ({
      type: i % 3 === 0 ? "exit" : "entry",
      description: `PS ${1800 + d * 31 + i * 17} · Slot A${String(i + 1).padStart(2, "0")}`,
      created_at: at((d + 1) * 1440 + i * 28),
    })),
  ).flat(),
].map((e, i) => ({
  ...e,
  id: i + 1,
  vehicle_id: vehicles.find((v) => e.description.includes(v.plate))?.id ?? null,
}));
export const demoData = {
  slots,
  vehicles,
  sessions,
  events,
  users: [
    {
      id: 1,
      name: "Alex Morgan",
      email: "alex@parksight.local",
      role: "admin",
    },
    {
      id: 2,
      name: "Jordan Lee",
      email: "jordan@parksight.local",
      role: "user",
    },
  ],
  settings: { facility_name: "North Garage" },
  user: {
    id: 1,
    name: "Alex Morgan",
    email: "alex@parksight.local",
    role: "admin",
  },
};
export const simulationEnabled =
  import.meta.env.DEV && import.meta.env.VITE_SIMULATION_MODE !== "false";
const key = "parksight.simulation.v1";
const base = import.meta.env.VITE_API_URL || "/api";
function readDemo() {
  try {
    return JSON.parse(localStorage.getItem(key)) || structuredClone(demoData);
  } catch {
    return structuredClone(demoData);
  }
}
function saveDemo(data) {
  localStorage.setItem(key, JSON.stringify(data));
  return viewDemo(data);
}
function viewDemo(data) {
  const view = structuredClone(data);
  view.active_session_count = view.sessions.filter((s) => !s.exited_at).length;
  if (view.user.role !== "admin") {
    view.vehicles = view.vehicles.filter((v) => v.user_id === view.user.id);
    const ids = new Set(view.vehicles.map((v) => v.id));
    view.sessions = view.sessions.filter((s) => ids.has(s.vehicle_id));
    view.events = view.events.filter((e) => ids.has(e.vehicle_id));
    view.slots.forEach((s) => {
      if (!ids.has(s.vehicle_id)) s.vehicle_id = null;
    });
    view.users = [];
  }
  return view;
}
async function request(path, options = {}) {
  const token = sessionStorage.getItem("parksight.token");
  const response = await fetch(base + path, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response
    .json()
    .catch(() => ({ message: "Invalid server response" }));
  if (!response.ok) {
    if (response.status === 401) sessionStorage.removeItem("parksight.token");
    throw new Error(data.message || "Request failed");
  }
  return data;
}
export const api = {
  async dashboard() {
    return simulationEnabled ? viewDemo(readDemo()) : request("/dashboard");
  },
  async login(email, password) {
    if (simulationEnabled) {
      const d = readDemo();
      return viewDemo(d);
    }
    const r = await request("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    sessionStorage.setItem("parksight.token", r.token);
    return r;
  },
  async logout() {
    if (!simulationEnabled) {
      try {
        await request("/logout", { method: "POST" });
      } finally {
        sessionStorage.removeItem("parksight.token");
      }
    }
  },
  async mutate(resource, method, id, payload) {
    if (!simulationEnabled)
      return request(
        "/" +
          resource +
          (id && !["profile", "settings"].includes(resource) ? "/" + id : ""),
        { method, body: JSON.stringify(payload) },
      );
    const d = readDemo();
    // Simulation never needs or stores account passwords.
    const safePayload = { ...payload };
    delete safePayload.password;
    payload = safePayload;
    const keyName = resource === "parking-slots" ? "slots" : resource;
    if (resource === "profile") {
      Object.assign(d.user, payload);
      const u = d.users.find((u) => u.id === d.user.id);
      if (u) Object.assign(u, payload);
    } else if (resource === "settings") Object.assign(d.settings, payload);
    else if (Array.isArray(d[keyName])) {
      if (method === "POST") {
        d[keyName].push({
          ...payload,
          id: Math.max(0, ...d[keyName].map((x) => x.id)) + 1,
          ...(keyName === "slots"
            ? { status: payload.status || "Available", last_updated: new Date().toISOString() }
            : {}),
        });
      } else {
        const item = d[keyName].find((x) => x.id === id);
        if (item)
          Object.assign(
            item,
            payload,
            keyName === "slots"
              ? { last_updated: new Date().toISOString() }
              : {},
          );
      }
    }
    return saveDemo(d);
  },
  async simulateSlot(id) {
    if (!simulationEnabled) throw new Error("Simulation is disabled");
    const d = readDemo();
    const slot = d.slots.find((s) => s.id === id);
    if (!slot) throw new Error("Slot not found");
    const time = new Date().toISOString();
    const exiting = slot.status === "Occupied";
    const vehicleId = slot.vehicle_id ?? null;
    if (exiting) {
      const session = d.sessions.find((s) => s.slot_id === id && !s.exited_at);
      if (session) {
        session.exited_at = time;
        session.fee_kyats = parkingFee(session.entered_at, time);
        session.paid_at = null;
      }
      slot.vehicle_id = null;
      slot.status = "Available";
    } else {
      slot.status = "Occupied";
      d.sessions.push({
        id: Math.max(0, ...d.sessions.map((s) => s.id)) + 1,
        slot_id: id,
        vehicle_id: slot.vehicle_id || null,
        entered_at: time,
        exited_at: null,
      });
    }
    slot.last_updated = time;
    d.events.unshift({
      id: Math.max(0, ...d.events.map((e) => e.id)) + 1,
      type: exiting ? "exit" : "entry",
      vehicle_id: vehicleId,
      description: `Vehicle ${exiting ? "exited" : "entered"} slot ${slot.number}`,
      created_at: time,
    });
    return saveDemo(d);
  },
  async setDemoRole(role) {
    const d = readDemo();
    d.user = d.users.find((u) => u.role === role) || d.user;
    return saveDemo(d);
  },
  async markPaid(id) {
    if (!simulationEnabled) return request(`/parking-sessions/${id}/paid`, { method: "PATCH" });
    const d = readDemo();
    const session = d.sessions.find((s) => s.id === id);
    if (!session?.exited_at) throw new Error("Only completed sessions can be marked paid.");
    session.fee_kyats ??= parkingFee(session.entered_at, session.exited_at);
    session.paid_at ||= new Date().toISOString();
    return saveDemo(d);
  },
};
