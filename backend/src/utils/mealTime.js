const HOSTEL_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30"; 
const MEAL_TYPES = ["breakfast", "lunch", "dinner"];

const getTodayInfo = (now = new Date(), timeZone = HOSTEL_TIMEZONE) => {
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);

  const partMap = Object.fromEntries(dateParts.map((p) => [p.type, p.value]));
  const dateKey = `${partMap.year}-${partMap.month}-${partMap.day}`;

  const dayName = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long"
  }).format(now);

  return { dateKey, dayName, now };
};

const parseTimeToDate = (dateKey, hhmm) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new Error(`Invalid dateKey format: ${dateKey}`);
  }

  if (typeof hhmm !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) {
    throw new Error(`Invalid HH:mm time format: ${hhmm}`);
  }

  return new Date(`${dateKey}T${hhmm}:00${IST_OFFSET}`);
};

const getActiveMealSlot = (menu, dateKey, now = new Date()) => {
  if (!menu) return null;

  for (const type of MEAL_TYPES) {
    const slot = menu[type];
    if (!slot?.startTime || !slot?.endTime) continue;

    const startsAt = parseTimeToDate(dateKey, slot.startTime);
    const expiresAt = parseTimeToDate(dateKey, slot.endTime);

    if (now >= startsAt && now <= expiresAt) {
      return { type, startsAt, expiresAt };
    }
  }

  return null;
};

export {
  HOSTEL_TIMEZONE,
  getTodayInfo,
  parseTimeToDate,
  getActiveMealSlot
};
