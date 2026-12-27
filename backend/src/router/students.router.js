import { Router } from "express";
import {
    loginStudent,
    logoutStudent,
    registerStudent,
    refreshAccessToken,
    updateStudentPassword,
    getCurrentStudent,
    editStudentConcern,
    updateConcernImage,
    deleteConcern,
    forwardConcern,
    markPresentOrAbsent,
    mealRating,
    deleteRating,
    getMessBill,
    getStudentMeals,
    getMessMenu,
    getStudentConcerns,
    getCommitteeConcerns,
    getConcernById,
    getAdminsForStudents,
    scanMealQR,
    saveFCMToken,
    getNotices,
    getUnseenNoticeCount,
    markNoticeRead,
    markNoticesSeen
} from "../controller/student.controller.js";
import { createConcern, resolveOrReject } from "../controller/concern.controller.js";
import { upload } from "../middleware/multer.middleware.js";
import { validateJWT } from "../middleware/auth.middleware.js";
import { validateBeforeEdit } from "../middleware/concern.middleware.js";
import { validateMeal } from "../middleware/meal.middleware.js";


const router = Router();

// auth & profile
router.route("/register").post(registerStudent);
router.route("/login").post(loginStudent);
router.route("/logout").post(validateJWT, logoutStudent);
router.route("/refresh-token").post(refreshAccessToken);
router.route("/update-password").patch(validateJWT, updateStudentPassword);
router.route("/me").get(validateJWT, getCurrentStudent);
router.route("/fcm-token").post(validateJWT, saveFCMToken);

// hostel attendance
router.route("/attendance").patch(validateJWT, markPresentOrAbsent);

// concerns
router.route("/concerns").get(
    validateJWT,
    getStudentConcerns
);
router.route("/concerns/committee").get(
    validateJWT,
    getCommitteeConcerns
);
router.route("/concerns/:concernId").get(
    validateJWT,
    getConcernById
);
router.route("/concerns").post(
    validateJWT,
    upload.single("concernImage"),
    createConcern
);
router.route("/concerns").patch(
    validateJWT,
    validateBeforeEdit,
    editStudentConcern
);
router.route("/concerns/image").patch(
    validateJWT,
    upload.single("concernImage"),
    validateBeforeEdit,
    updateConcernImage
);
router.route("/concerns").delete(
    validateJWT,
    validateBeforeEdit,
    deleteConcern
);
router.route("/concerns/forward/:wardenId").patch(
    validateJWT,
    validateBeforeEdit,
    forwardConcern
);
router.route("/concerns/status/:status").patch(
    validateJWT,
    validateBeforeEdit,
    resolveOrReject
);

// meals & ratings
router.route("/meals").get(
    validateJWT,
    getStudentMeals
);
router.route("/mess/menu").get(
    validateJWT,
    getMessMenu
);
router.route("/meals/scan").post(
    validateJWT,
    scanMealQR
);
router.route("/meals/rating").patch(
    validateJWT,
    upload.single("ratingImage"),
    validateMeal,
    mealRating
);
router.route("/meals/:mealEntryId/:type/rating").delete(
    validateJWT,
    validateMeal,
    deleteRating
);
router.route("/meals/bill").get(
    validateJWT,
    getMessBill
);

// admin contacts / wardens
router.route("/admins").get(
    validateJWT,
    getAdminsForStudents
);

// notices
router.route("/notices").get(validateJWT, getNotices);
router.route("/notices/unseen-count").get(validateJWT, getUnseenNoticeCount);
router.route("/notices/:noticeId/read").patch(validateJWT, markNoticeRead);
router.route("/notices/seen").patch(validateJWT, markNoticesSeen);

export default router;