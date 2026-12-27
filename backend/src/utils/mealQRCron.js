import cron from "node-cron";
import { MessMenu } from "../models/messmenu.model.js";
import { MealQRSession } from "../models/mealQR.model.js";
import {
  HOSTEL_TIMEZONE,
  getTodayInfo,
  getActiveMealSlot
} from "./mealTime.js";
import { getOrCreateMealQRSession } from "./qrSession.js";
import { sendMessNotification } from "./sendNotification.js";

const syncMealQRState = async () => {
  const { dateKey, dayName, now } = getTodayInfo();

  await MealQRSession.updateMany(
    { isActive: true, expiresAt: { $lte: now } },
    { $set: { isActive: false } }
  );

  const menu = await MessMenu.findOne({ day: dayName });
  if (!menu) return;

  const activeSlot = getActiveMealSlot(menu, dateKey, now);
  if (!activeSlot) return;

  const { created } = await getOrCreateMealQRSession({
    dateKey,
    type: activeSlot.type,
    startsAt: activeSlot.startsAt,
    expiresAt: activeSlot.expiresAt
  });

  if (created) {
    const label = activeSlot.type.charAt(0).toUpperCase() + activeSlot.type.slice(1);
    const endFormatted = activeSlot.expiresAt.toLocaleTimeString("en-IN", {
      timeZone: HOSTEL_TIMEZONE,
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
    const dishPreview = (menu[activeSlot.type]?.items || []).slice(0, 4).join(", ");
    const body = dishPreview
      ? `Serving until ${endFormatted} · ${dishPreview}. Scan the QR in the Mess tab.`
      : `Serving until ${endFormatted}. Scan the QR in the Mess tab to mark your meal.`;

    await sendMessNotification(
      `${label} is Live!`,
      body,
      { type: activeSlot.type, dateKey }
    );
  }
};

const startMealQRScheduler = () => {
  cron.schedule(
    "* * * * *",
    async () => {
      try {
        await syncMealQRState();
      } catch (error) {
        console.error("Meal QR scheduler error:", error.message);
      }
    },
    { timezone: HOSTEL_TIMEZONE }
  );

  console.log("Meal QR scheduler started (timezone:", HOSTEL_TIMEZONE, ")");
};

export { startMealQRScheduler, syncMealQRState };
