export const statusClass = (s) => s.toLowerCase();
export const parkingFee = (entered, exited = Date.now()) => {
  const seconds = Math.max(0, Math.floor((new Date(exited) - new Date(entered)) / 1000));
  return Math.max(1, Math.floor((seconds + 900) / 1800)) * 500;
};
export const fmtKyats = (amount) => `${Number(amount).toLocaleString("en-US")} kyats`;
export const displayStatus = (slot) =>
  slot.sensor_state &&
  slot.sensor_state !== "live" &&
  slot.status !== "Reserved"
    ? "Unverified"
    : slot.status;
export const fmtTime = (value) =>
  new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
export const fmtDate = (value) =>
  new Date(value).toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const relative = (value) => {
  const m = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 60000),
  );
  return m < 1
    ? "Just now"
    : m < 60
      ? `${m} min ago`
      : m < 1440
        ? `${Math.floor(m / 60)} hr ago`
        : fmtDate(value);
};
