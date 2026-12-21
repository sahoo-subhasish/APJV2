import { Router } from "express";
import { registerStudent } from "../controller/register.controller.js";

const router = Router();

router.route("/register").post(
    registerStudent
)

export default router;