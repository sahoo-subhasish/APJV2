import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { MessMenu } from "../models/messmenu.model.js";
import { MealQRSession } from "../models/mealQR.model.js";
import { getTodayInfo, getActiveMealSlot } from "../utils/mealTime.js";
import {
  getOrCreateMealQRSession,
  regenerateMealQRSession
} from "../utils/qrSession.js";

const QR_REGENERATE_COOLDOWN_MS = 5 * 60 * 1000;

const getActiveSlotOrThrow = async () => {
  const { dateKey, dayName, now } = getTodayInfo();
  const menu = await MessMenu.findOne({ day: dayName });

  if (!menu) {
    throw new ApiError(404, `Mess menu not found for ${dayName}`);
  }

  const activeSlot = getActiveMealSlot(menu, dateKey, now);

  if (!activeSlot) {
    throw new ApiError(404, "No active meal window right now");
  }

  return { dateKey, now, activeSlot };
};

const getCurrentMealQR = asyncHandler(async (req, res) => {
  const { dateKey, activeSlot } = await getActiveSlotOrThrow();

  const { session, qrImage } = await getOrCreateMealQRSession({
    dateKey,
    type: activeSlot.type,
    startsAt: activeSlot.startsAt,
    expiresAt: activeSlot.expiresAt
  });

  if (!qrImage) {
    throw new ApiError(
      403,
      "Current QR session is inactive. Regenerate to activate a new QR."
    );
  }

  const nextRegenerateAt = session.lastRegeneratedAt
    ? new Date(session.lastRegeneratedAt.getTime() + QR_REGENERATE_COOLDOWN_MS)
    : null;

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          type: session.type,
          dateKey: session.dateKey,
          startsAt: session.startsAt,
          expiresAt: session.expiresAt,
          lastRegeneratedAt: session.lastRegeneratedAt,
          nextRegenerateAt,
          qrImage
        },
        `Active QR fetched for ${session.type}`
      )
    );
});

const regenerateCurrentMealQR = asyncHandler(async (req, res) => {
  const { dateKey, now, activeSlot } = await getActiveSlotOrThrow();

  const existingSession = await MealQRSession.findOne({
    dateKey,
    type: activeSlot.type
  });

  if (existingSession?.lastRegeneratedAt) {
    const elapsedMs = now.getTime() - existingSession.lastRegeneratedAt.getTime();

    if (elapsedMs < QR_REGENERATE_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil(
        (QR_REGENERATE_COOLDOWN_MS - elapsedMs) / 1000
      );
      throw new ApiError(
        429,
        `QR can only be regenerated once every 5 minutes. Try again in ${remainingSeconds} seconds.`
      );
    }
  }

  const { session, qrImage } = await regenerateMealQRSession({
    dateKey,
    type: activeSlot.type,
    startsAt: activeSlot.startsAt,
    expiresAt: activeSlot.expiresAt,
    regeneratedAt: now
  });

  const nextRegenerateAt = new Date(
    session.lastRegeneratedAt.getTime() + QR_REGENERATE_COOLDOWN_MS
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          type: session.type,
          dateKey: session.dateKey,
          startsAt: session.startsAt,
          expiresAt: session.expiresAt,
          lastRegeneratedAt: session.lastRegeneratedAt,
          nextRegenerateAt,
          qrImage
        },
        `QR regenerated for ${session.type}`
      )
    );
});

export { getCurrentMealQR, regenerateCurrentMealQR };
