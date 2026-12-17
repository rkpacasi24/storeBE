const { timezone } = require("../config/config");

// en-CA formats as YYYY-MM-DD.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: timezone });

// The store's day (YYYY-MM-DD) of an instant.
const storeDay = (date) => new Date(date).toLocaleDateString("en-CA", { timeZone: timezone });

// Minutes the store's zone is ahead of UTC at `date` (negative in America).
const offsetMinutes = (date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return Math.round((asUtc - date.getTime()) / 60000);
};

// The instant the store's day `ymd` (YYYY-MM-DD) starts.
const startOfDay = (ymd) => {
  const midnightUtc = new Date(`${ymd}T00:00:00Z`);
  return new Date(midnightUtc.getTime() - offsetMinutes(midnightUtc) * 60000);
};

// The instant the store's day `ymd` ends (the next day's start, exclusive).
const endOfDay = (ymd) => {
  const next = new Date(`${ymd}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return startOfDay(next.toISOString().slice(0, 10));
};

module.exports = { today, storeDay, startOfDay, endOfDay };
