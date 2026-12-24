import crypto from "node:crypto";
import QRCode from "qrcode";
import { MealQRSession } from "../models/mealQR.model.js";

const generateQRToken = () => crypto.randomBytes(32).toString("hex");

const generateQRCodeImage = async (token) => {
  return QRCode.toDataURL(token, {
    width: 320,
    margin: 2
  });
};

const getOrCreateMealQRSession = async ({ dateKey, type, startsAt, expiresAt }) => {
  let session = await MealQRSession.findOne({ dateKey, type });
  let created = false

  if (!session) {
    try {
      session = await MealQRSession.create({
        dateKey,
        type,
        token: generateQRToken(),
        startsAt,
        expiresAt,
        isActive: true
      });

      created = true;
    } catch (error) {
      if (error.code === 11000) {
        session = await MealQRSession.findOne({ dateKey, type });
      } else {
        throw error;
      }
    }
  }

  const qrImage = session.isActive ? await generateQRCodeImage(session.token) : null;

  return { session, qrImage, created };
};

const regenerateMealQRSession = async ({
  dateKey,
  type,
  startsAt,
  expiresAt,
  regeneratedAt = new Date()
}) => {
  const session = await MealQRSession.findOneAndUpdate(
    { dateKey, type },
    {
      $set: {
        token: generateQRToken(),
        startsAt,
        expiresAt,
        isActive: true,
        lastRegeneratedAt: regeneratedAt
      }
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true
    }
  );

  const qrImage = await generateQRCodeImage(session.token);

  return { session, qrImage };
};

export {
  generateQRToken,
  generateQRCodeImage,
  getOrCreateMealQRSession,
  regenerateMealQRSession
};
