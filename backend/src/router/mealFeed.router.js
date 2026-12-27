import { Router } from "express";
import {
  createReviewReply,
  deleteReviewReply,
  getMealFeed,
  getReviewReplies
} from "../controller/mealFeed.controller.js";
import { validateStudentOrMessAdminJWT } from "../middleware/studentOrMessAdminAuth.middleware.js";

const router = Router();

router.use(validateStudentOrMessAdminJWT);

router.route("/").get(getMealFeed);
router.route("/:mealId/:mealEntryId/:type/replies").get(getReviewReplies);
router.route("/:mealId/:mealEntryId/:type/replies").post(createReviewReply);
router.route("/replies/:replyId").delete(deleteReviewReply);

export default router;
