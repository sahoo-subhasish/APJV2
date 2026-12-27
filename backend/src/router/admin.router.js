import { Router } from "express";
import {
    adminRegister,
    loginAdmin,
    logoutAdmin,
    refreshAccessToken,
    updateAdminPassword,
    getCurrentAdmin,
    saveAdminFCMToken,
    addNotice,
    deleteNotice,
    getNotice,
    getConcerns,
    getAllStudents,
    getMessOverview
} from "../controller/admin.controller.js";
import {
    getCurrentMealQR,
    regenerateCurrentMealQR
} from "../controller/messQR.controller.js";
import { resolveOrReject } from "../controller/concern.controller.js";
import {
    validateJWT,
    requireWardenRole,
    requireMessRole
} from "../middleware/adminAuth.middleware.js";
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
router.route("/fcm-token").post(validateJWT, saveAdminFCMToken);

// concerns (warden only)
router.route("/concerns/status/:status").patch(
    validateJWT,
    requireWardenRole,
    validateBeforeEdit,
    resolveOrReject
);
router.route("/concerns").get(
    validateJWT,
    requireWardenRole,
    getConcerns
)

// notices (warden only)
router.route("/notice/create").post(
    validateJWT,
    requireWardenRole,
    addNotice
)
router.route("/notice/delete/:noticeId").delete(
    validateJWT,
    requireWardenRole,
    validateNotice,
    deleteNotice
)
router.route("/notices").get(
    validateJWT,
    requireWardenRole,
    getNotice
)

// students directory (warden only)
router.route("/students").get(
    validateJWT,
    requireWardenRole,
    getAllStudents
)

// mess admin
router.route("/mess/overview").get(
    validateJWT,
    requireMessRole,
    getMessOverview
)
router.route("/mess/qr/current").get(
    validateJWT,
    requireMessRole,
    getCurrentMealQR
)
router.route("/mess/qr/regenerate").post(
    validateJWT,
    requireMessRole,
    regenerateCurrentMealQR
)

export default router;