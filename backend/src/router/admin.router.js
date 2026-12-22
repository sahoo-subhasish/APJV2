import { Router } from "express";
import { adminRegister, loginAdmin, logoutAdmin } from "../controller/admin.controller.js";
import { validateJWT } from "../middleware/adminAuth.middleware.js";

const router = Router();

router.route("/register").post(adminRegister)
router.route("/login").post(loginAdmin);
router.route("/logout").post(
    validateJWT,
    logoutAdmin
)

export default router