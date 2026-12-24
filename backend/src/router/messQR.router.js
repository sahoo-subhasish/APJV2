import { Router } from "express";
import {
  getCurrentMealQR,
  regenerateCurrentMealQR
} from "../controller/messQR.controller.js";

const router = Router();

router.route("/current").get(getCurrentMealQR);

router.route("/regenerate").post(regenerateCurrentMealQR);

export default router;
