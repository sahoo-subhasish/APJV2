import mongoose from "mongoose";
import { Admin } from "../models/admin.model.js";
import { Meal } from "../models/mess.model.js";
import { MealReply } from "../models/mealReply.model.js";
import { Student } from "../models/student.model.js";
import {
  resolveAdminRoleTag,
  resolveStudentRoleTag
} from "../middleware/studentOrMessAdminAuth.middleware.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getTodayInfo } from "../utils/mealTime.js";
import {
  sendMealReplyNotification,
  sendMealReplyNotificationToAdmin
} from "../utils/sendNotification.js";

const VALID_MEAL_TYPES = ["breakfast", "lunch", "dinner"];

const normalizeAuthor = (model, doc) => {
  if (!doc) {
    return {
      _id: null,
      fullName: "Hostel Member",
      handle: "",
      roomNumber: "",
      branch: "",
      roleTag: null
    };
  }

  if (model === "Admin") {
    return {
      _id: doc._id,
      fullName: doc.fullName,
      handle: doc.role === "mess" ? "Mess Office" : "Admin",
      roomNumber: "",
      branch: "",
      roleTag: resolveAdminRoleTag(doc)
    };
  }

  return {
    _id: doc._id,
    fullName: doc.fullName,
    handle: doc.regNumber || "",
    roomNumber: doc.roomNumber || "",
    branch: doc.branch || "",
    roleTag: resolveStudentRoleTag(doc)
  };
};

const getMealFeed = asyncHandler(async (req, res) => {
  const todayInfo = getTodayInfo();
  const rawDate = typeof req.query?.date === "string" ? req.query.date.trim() : "";
  const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayInfo.dateKey;

  const rawType = typeof req.query?.type === "string" ? req.query.type.trim().toLowerCase() : "";
  if (rawType && !VALID_MEAL_TYPES.includes(rawType)) {
    throw new ApiError(400, "type must be breakfast, lunch or dinner");
  }

  const startOfDay = new Date(`${dateKey}T00:00:00+05:30`);
  const endOfDay = new Date(`${dateKey}T23:59:59.999+05:30`);

  const rows = await Meal.aggregate([
    { $unwind: "$meals" },
    {
      $match: {
        "meals.date": { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $lookup: {
        from: "students",
        localField: "studentId",
        foreignField: "_id",
        as: "student",
        pipeline: [
          {
            $project: {
              fullName: 1,
              regNumber: 1,
              roomNumber: 1,
              branch: 1,
              role: 1,
              committeeSubjects: 1
            }
          }
        ]
      }
    },
    {
      $unwind: {
        path: "$student",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: {
        mealId: "$_id",
        mealEntryId: "$meals._id",
        studentId: 1,
        student: 1,
        date: "$meals.date",
        breakfast: "$meals.breakfast",
        lunch: "$meals.lunch",
        dinner: "$meals.dinner"
      }
    }
  ]);

  const replyCountRows = await MealReply.aggregate([
    {
      $match: {
        dateKey,
        isDeleted: false,
        ...(rawType ? { mealType: rawType } : {})
      }
    },
    {
      $group: {
        _id: {
          mealId: "$reviewMealId",
          entryId: "$reviewEntryId",
          type: "$mealType"
        },
        count: { $sum: 1 }
      }
    }
  ]);

  const replyCountMap = new Map(
    replyCountRows.map((item) => [
      `${item._id.mealId}_${item._id.entryId}_${item._id.type}`,
      item.count
    ])
  );

  const actor = req.actor;
  const reviews = [];
  let ratingSum = 0;
  let ratingCount = 0;
  const typesToScan = rawType ? [rawType] : VALID_MEAL_TYPES;

  for (const row of rows) {
    for (const slotType of typesToScan) {
      const slot = row[slotType];
      if (!slot || typeof slot.rating !== "number" || slot.rating < 1 || slot.rating > 5) {
        continue;
      }

      const id = `${row.mealId}_${row.mealEntryId}_${slotType}`;
      ratingSum += slot.rating;
      ratingCount += 1;

      const isOwner =
        actor.model === "Student" &&
        row.studentId &&
        row.studentId.toString() === actor.doc._id.toString();

      reviews.push({
        id,
        mealId: row.mealId,
        mealEntryId: row.mealEntryId,
        type: slotType,
        date: row.date,
        dateKey,
        rating: slot.rating,
        comment: slot.comment || "",
        image: slot.image || "",
        replyCount: replyCountMap.get(id) || 0,
        canDelete: Boolean(isOwner),
        author: normalizeAuthor("Student", row.student)
      });
    }
  }

  // Latest meal slot first, then reviews with photos/comments slightly prioritized cleanly
  const slotWeight = { dinner: 3, lunch: 2, breakfast: 1 };
  reviews.sort((a, b) => {
    const slotDiff = slotWeight[b.type] - slotWeight[a.type];
    if (slotDiff !== 0) return slotDiff;
    const replyDiff = b.replyCount - a.replyCount;
    if (replyDiff !== 0) return replyDiff;
    return Number(Boolean(b.comment || b.image)) - Number(Boolean(a.comment || a.image));
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        dateKey,
        mealType: rawType || "all",
        totalReviews: reviews.length,
        averageRating: ratingCount ? Number((ratingSum / ratingCount).toFixed(1)) : null,
        reviews
      },
      "Meal feed fetched successfully"
    )
  );
});

const getReviewReplies = asyncHandler(async (req, res) => {
  const { mealId, mealEntryId, type } = req.params;

  if (!VALID_MEAL_TYPES.includes(type)) {
    throw new ApiError(400, "type must be breakfast, lunch or dinner");
  }
  if (!mongoose.isValidObjectId(mealId) || !mongoose.isValidObjectId(mealEntryId)) {
    throw new ApiError(400, "Invalid review identifiers");
  }

  const mealDoc = await Meal.findById(mealId)
    .populate("studentId", "fullName regNumber roomNumber branch role committeeSubjects")
    .lean();

  if (!mealDoc) {
    throw new ApiError(404, "Meal review not found");
  }

  const entry = (mealDoc.meals || []).find((m) => m._id.toString() === mealEntryId);
  if (!entry || typeof entry[type]?.rating !== "number") {
    throw new ApiError(404, "Meal review not found");
  }

  const { dateKey } = getTodayInfo(new Date(entry.date));
  const actor = req.actor;

  const review = {
    id: `${mealDoc._id}_${entry._id}_${type}`,
    mealId: mealDoc._id,
    mealEntryId: entry._id,
    type,
    date: entry.date,
    dateKey,
    rating: entry[type].rating,
    comment: entry[type].comment || "",
    image: entry[type].image || "",
    canDelete:
      actor.model === "Student" &&
      mealDoc.studentId?._id?.toString() === actor.doc._id.toString(),
    author: normalizeAuthor("Student", mealDoc.studentId)
  };

  const replyDocs = await MealReply.find({
    reviewMealId: mealDoc._id,
    reviewEntryId: entry._id,
    mealType: type
  })
    .sort({ createdAt: 1 })
    .lean();

  const studentIds = [];
  const adminIds = [];
  for (const r of replyDocs) {
    if (r.authorModel === "Admin") adminIds.push(r.authorId);
    else studentIds.push(r.authorId);
  }

  const [students, admins] = await Promise.all([
    studentIds.length
      ? Student.find({ _id: { $in: studentIds } })
          .select("fullName regNumber roomNumber branch role committeeSubjects")
          .lean()
      : [],
    adminIds.length
      ? Admin.find({ _id: { $in: adminIds } })
          .select("fullName role")
          .lean()
      : []
  ]);

  const studentMap = new Map(students.map((s) => [s._id.toString(), s]));
  const adminMap = new Map(admins.map((a) => [a._id.toString(), a]));

  const replyById = new Map(replyDocs.map((r) => [r._id.toString(), r]));

  const replies = replyDocs.map((r) => {
    const authorDoc =
      r.authorModel === "Admin"
        ? adminMap.get(r.authorId.toString())
        : studentMap.get(r.authorId.toString());

    let replyingToName = null;
    if (r.parentReplyId) {
      const parent = replyById.get(r.parentReplyId.toString());
      if (parent) {
        const parentDoc =
          parent.authorModel === "Admin"
            ? adminMap.get(parent.authorId.toString())
            : studentMap.get(parent.authorId.toString());
        replyingToName = parentDoc?.fullName || "Member";
      }
    }

    const isOwner =
      r.authorModel === actor.model &&
      r.authorId.toString() === actor.doc._id.toString();

    return {
      _id: r._id,
      parentReplyId: r.parentReplyId || null,
      replyingToName,
      body: r.isDeleted ? "" : r.body,
      isDeleted: Boolean(r.isDeleted),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      canDelete: !r.isDeleted && isOwner,
      author: r.isDeleted
        ? {
            _id: null,
            fullName: "Deleted",
            handle: "",
            roomNumber: "",
            branch: "",
            roleTag: null
          }
        : normalizeAuthor(r.authorModel, authorDoc)
    };
  });

  review.replyCount = replyDocs.filter((r) => !r.isDeleted).length;

  return res.status(200).json(
    new ApiResponse(
      200,
      { review, replies },
      "Review thread fetched successfully"
    )
  );
});

const createReviewReply = asyncHandler(async (req, res) => {
  const { mealId, mealEntryId, type } = req.params;
  const { body, parentReplyId } = req.body;

  if (!VALID_MEAL_TYPES.includes(type)) {
    throw new ApiError(400, "type must be breakfast, lunch or dinner");
  }
  if (!mongoose.isValidObjectId(mealId) || !mongoose.isValidObjectId(mealEntryId)) {
    throw new ApiError(400, "Invalid review identifiers");
  }

  const trimmedBody = typeof body === "string" ? body.trim() : "";
  if (!trimmedBody) {
    throw new ApiError(400, "Reply cannot be empty");
  }
  if (trimmedBody.length > 500) {
    throw new ApiError(400, "Reply must be under 500 characters");
  }

  const mealDoc = await Meal.findById(mealId);
  if (!mealDoc) {
    throw new ApiError(404, "Meal review not found");
  }
  const entry = mealDoc.meals.id(mealEntryId);
  if (!entry || typeof entry[type]?.rating !== "number") {
    throw new ApiError(404, "Meal review not found");
  }

  let validParentId = null;
  let replyingToName = null;
  let parentReplyDoc = null;
  if (parentReplyId) {
    if (!mongoose.isValidObjectId(parentReplyId)) {
      throw new ApiError(400, "Invalid parentReplyId");
    }
    const parent = await MealReply.findOne({
      _id: parentReplyId,
      reviewMealId: mealDoc._id,
      reviewEntryId: entry._id,
      mealType: type
    }).lean();
    if (!parent) {
      throw new ApiError(404, "Parent reply not found in this thread");
    }
    parentReplyDoc = parent;
    validParentId = parent._id;
    const parentDoc =
      parent.authorModel === "Admin"
        ? await Admin.findById(parent.authorId).select("fullName").lean()
        : await Student.findById(parent.authorId).select("fullName").lean();
    replyingToName = parentDoc?.fullName || null;
  }

  const { dateKey } = getTodayInfo(new Date(entry.date));
  const actor = req.actor;

  const created = await MealReply.create({
    reviewMealId: mealDoc._id,
    reviewEntryId: entry._id,
    mealType: type,
    dateKey,
    parentReplyId: validParentId,
    authorModel: actor.model,
    authorId: actor.doc._id,
    authorRoleTag: actor.roleTag,
    body: trimmedBody
  });

  // Notify the target user (Person A if replying to a reply, else the review owner).
  // Supports both Student and Admin recipients; skips self-replies.
  try {
    const recipientModel = parentReplyDoc ? parentReplyDoc.authorModel : "Student";
    const recipientId = parentReplyDoc
      ? parentReplyDoc.authorId
      : mealDoc.studentId;
    const isSelfReply =
      actor.model === recipientModel &&
      recipientId &&
      recipientId.toString() === actor.doc._id.toString();

    if (recipientId && !isSelfReply) {
      const roleLabelMap = {
        "mess-admin": "Mess Admin",
        "mess-committee": "Mess Committee",
        "general-secretary": "General Secretary",
        warden: "Warden"
      };
      const roleLabel = actor.roleTag ? ` (${roleLabelMap[actor.roleTag]})` : "";
      const mealLabel = type.charAt(0).toUpperCase() + type.slice(1);
      const title = parentReplyDoc
        ? `${actor.doc.fullName}${roleLabel} replied to you`
        : `${actor.doc.fullName}${roleLabel} commented on your ${mealLabel} review`;
      const snippet =
        trimmedBody.length > 140 ? `${trimmedBody.slice(0, 137)}...` : trimmedBody;
      const payload = {
        mealId: String(mealDoc._id),
        mealEntryId: String(entry._id),
        mealType: type,
        replyId: String(created._id)
      };

      if (recipientModel === "Admin") {
        await sendMealReplyNotificationToAdmin(recipientId, title, snippet, payload);
      } else {
        await sendMealReplyNotification(recipientId, title, snippet, payload);
      }
    }
  } catch (err) {
    console.error("Meal reply notification failed:", err);
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        _id: created._id,
        parentReplyId: created.parentReplyId,
        replyingToName,
        body: created.body,
        isDeleted: false,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
        canDelete: true,
        author: normalizeAuthor(actor.model, actor.doc)
      },
      "Reply posted successfully"
    )
  );
});

const deleteReviewReply = asyncHandler(async (req, res) => {
  const { replyId } = req.params;
  if (!mongoose.isValidObjectId(replyId)) {
    throw new ApiError(400, "Invalid replyId");
  }

  const reply = await MealReply.findById(replyId);
  if (!reply) {
    throw new ApiError(404, "Reply not found");
  }

  const actor = req.actor;
  const isOwner =
    reply.authorModel === actor.model &&
    reply.authorId.toString() === actor.doc._id.toString();

  if (!isOwner) {
    throw new ApiError(403, "You can only delete your own replies");
  }

  const hasChildren = await MealReply.exists({ parentReplyId: reply._id });
  if (hasChildren) {
    reply.isDeleted = true;
    reply.body = "[deleted]";
    await reply.save();
  } else {
    await MealReply.findByIdAndDelete(reply._id);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { deletedId: replyId }, "Reply deleted successfully"));
});

export {
  getMealFeed,
  getReviewReplies,
  createReviewReply,
  deleteReviewReply
};
