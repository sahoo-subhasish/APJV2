import { Router } from "express";
import {
    adminRegister,
    loginAdmin,
    logoutAdmin,
    refreshAccessToken,
    updateAdminPassword,
    getCurrentAdmin,
    addNotice,
    deleteNotice,
    getNotice,
    getConcerns
} from "../controller/admin.controller.js";
import { resolveOrReject } from "../controller/concern.controller.js";
import { validateJWT } from "../middleware/adminAuth.middleware.js";
import { validateBeforeEdit } from "../middleware/concern.middleware.js";
import { validateNotice } from "../middleware/notice.middleware.js";

const router = Router();

// auth & profile
router.route("/register").post(adminRegister);
router.route("/login").post(loginAdmin);
router.route("/logout").post(validateJWT, logoutAdmin);
router.route("/refresh-token").post(refreshAccessToken);
router.route("/update-password").patch(validateJWT, updateAdminPassword);
router.route("/me").get(validateJWT, getCurrentAdmin);

// concerns
router.route("/concerns/status/:status").patch(
    validateJWT,
    validateBeforeEdit,
    resolveOrReject
);
router.route("/concerns").get(
    validateJWT,
    getConcerns
)

// notices
router.route("/notice/create").post(
    validateJWT,
    addNotice
)
router.route("/notice/delete/:noticeId").delete(
    validateJWT,
    validateNotice,
    deleteNotice
)
router.route("/notices").get(
    validateJWT,
    getNotice
)

export default router;