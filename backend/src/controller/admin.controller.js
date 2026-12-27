import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import { Admin } from "../models/admin.model.js";
import jwt from "jsonwebtoken"
import { Notice } from "../models/notice.model.js";
import { Concern } from "../models/concern.model.js";
import { Student } from "../models/student.model.js";
import { Meal } from "../models/mess.model.js";
import { MealReply } from "../models/mealReply.model.js";
import { MessMenu } from "../models/messmenu.model.js";
import { sendMessNotification } from "../utils/sendNotification.js";
import { getActiveMealSlot, getTodayInfo } from "../utils/mealTime.js";

const generateAccessTokenAndRefreshToken = async (adminId) => {
    try {
        const admin = await Admin.findById(adminId)
        const accessToken = admin.generateAccessToken()
        const refreshToken = admin.generateRefreshToken()

        admin.refreshToken = refreshToken
        await admin.save({ validateBeforeSave: false })

        return { accessToken, refreshToken }
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating Access and Refresh Token")
    }
}

const adminRegister = asyncHandler(async (req, res) => {
    const { fullName, password, contactNumber } = req.body

    if (
        [fullName, password, contactNumber].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedAdmin = await Admin.findOne({ contactNumber })

    if (existedAdmin) {
        throw new ApiError(400, "Admin with the given Phone no. alredy exist")
    }

    const admin = await Admin.create({
        fullName,
        password,
        contactNumber
    })

    const createdAdmin = await Admin.findById(admin._id).select("-password -refreshToken")

    return res.status(200).json(
        new ApiResponse(200, createdAdmin, "Admin Registered Successfully")
    )

})

const loginAdmin = asyncHandler(async (req, res) => {
    const { contactNumber, password } = req.body

    if (!contactNumber?.trim()) {
        throw new ApiError(400, "Mobile Number required")
    }

    if (!password?.trim()) {
        throw new ApiError(400, "Password required")
    }

    const admin = await Admin.findOne({ contactNumber });
    if (!admin) {
        throw new ApiError(404, "Admin Not Found")
    }

    const isPasswordValid = await admin.isPasswordCorrect(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Incorrect User Credentials")
    }

    const { accessToken, refreshToken } = await generateAccessTokenAndRefreshToken(admin._id);

    const logedinAdmin = await Admin.findById(admin._id).select("-password -refreshToken");

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(200,
                {
                    admin: logedinAdmin, accessToken, refreshToken
                }
            )
        )
})

const logoutAdmin = asyncHandler(async (req, res) => {
    const admin = req.admin
    await Admin.findByIdAndUpdate(admin._id,
        {
            $set: {
                refreshToken: undefined
            }
        },
        {
            new: true
        }

    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse(200, {}, "Admin logged Out"))
})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.body?.refreshToken || req.cookies?.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    try {
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
        const user = await Admin.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }

        if (incomingRefreshToken !== user.refreshToken) {
            throw new ApiError(401, "Expired token")
        }

        const { accessToken, refreshToken: newRefreshToken } = await generateAccessTokenAndRefreshToken(decodedToken._id)

        const options = {
            httpOnly: true,
            secure: true
        }

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new ApiResponse(
                    200,
                    {
                        accessToken,
                        refreshToken: newRefreshToken
                    },
                    "Access Token refreshed Successfully"
                )
            )


    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }


})

const updateAdminPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword, confirmPassword } = req.body

    if (
        [oldPassword, newPassword, confirmPassword].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "All the fields are required");
    }

    if (!(newPassword === confirmPassword)) {
        throw new ApiError(400, "Passwords are not same")
    }

    const admin = await Admin.findById(req.admin?._id);

    const isPasswordCorrect = await admin.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Unauthorized request")
    }

    admin.password = newPassword;
    await admin.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Password Updated Successfully"
            )
        )
})

const getCurrentAdmin = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                req.admin,
                "Admin fetched successfully"
            )
        )
})

const saveAdminFCMToken = asyncHandler(async (req, res) => {
    const { fcmToken } = req.body;
    if (!fcmToken?.trim()) {
        throw new ApiError(400, "FCM token is required");
    }

    await Admin.findByIdAndUpdate(req.admin._id, {
        $set: { fcmToken: fcmToken.trim() }
    });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "FCM token saved successfully"));
});

const addNotice = asyncHandler(async (req, res) => {
    const { notice } = req.body

    if (!notice?.trim()) {
        throw new ApiError(400, "Notice can't be empty");
    }

    const createdNotice = await Notice.create({
        notice: notice.trim(),
        adminId: req.admin._id
    })

    if (!createdNotice) {
        throw new ApiError(500, "Something went wrong while creating Notice")
    }

    try {
        await sendMessNotification(
            `NOTICE !`,
            notice.trim(),
            {type: "notice", noticeId: createdNotice._id}
        );
    }catch(err){
        console.error("Notice notification failed:", err)
    }

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                createdNotice,
                "Notice created Successfully"
            )
        )
})

const deleteNotice = asyncHandler(async (req, res) => {
    if (!req.notice.adminId.equals(req.admin._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    await Notice.findByIdAndDelete(req.notice._id)

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Notice deleted successfully"
            )
        )

})
const getNotice = asyncHandler(async (req, res) => {
    const notices = await Notice.find({ adminId: req.admin._id }).sort({
        createdAt: -1
    })
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                notices,
                "Notices Fetched Successfully"
            )
        )
})

const getConcerns = asyncHandler(async (req, res) => {
    const concernEntries = req.admin.concerns || [];
    const concernIds = concernEntries.map((c) => c.concernId);

    if (!concernIds.length) {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    [],
                    "Concerns fetched Successfully"
                )
            );
    }

    const enrichedConcerns = await Concern.aggregate([
        { $match: { _id: { $in: concernIds } } },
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
                            bed: 1,
                            branch: 1,
                            contactNumber: 1,
                            role: 1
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
            $addFields: {
                studentId: "$student"
            }
        },
        { $project: { student: 0 } },
        { $sort: { createdAt: -1 } }
    ]);

    const adminWithForwarders = await Admin.findById(req.admin._id)
        .select("concerns")
        .populate("concerns.forwardedBy", "fullName regNumber roomNumber bed branch role")
        .lean();

    const forwarderMap = new Map(
        (adminWithForwarders?.concerns || []).map((entry) => [
            entry.concernId.toString(),
            entry.forwardedBy || null
        ])
    );

    const realConcerns = enrichedConcerns.map((concern) => ({
        ...concern,
        studentId: concern.isAnonymous
            ? {
                _id: null,
                fullName: "Anonymous Student",
                regNumber: "Hidden",
                roomNumber: "—",
                bed: "—",
                branch: "Hidden",
                contactNumber: ""
            }
            : concern.studentId,
        forwardedBy: forwarderMap.get(concern._id.toString()) || null
    }));

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                realConcerns,
                "Concerns fetched Successfully"
            )
        )
})

const getMessOverview = asyncHandler(async (req, res) => {
    const todayInfo = getTodayInfo();
    const rawDate = typeof req.query?.date === "string" ? req.query.date.trim() : "";
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayInfo.dateKey;

    const rawType = typeof req.query?.type === "string" ? req.query.type.trim().toLowerCase() : "";
    const mealTypes = ["breakfast", "lunch", "dinner"];
    if (rawType && !mealTypes.includes(rawType)) {
        throw new ApiError(400, "type must be breakfast, lunch or dinner");
    }

    const startOfDay = new Date(`${dateKey}T00:00:00+05:30`);
    const endOfDay = new Date(`${dateKey}T23:59:59.999+05:30`);

    const todayMenu = await MessMenu.findOne({ day: todayInfo.dayName }).lean();
    const activeMeal = getActiveMealSlot(todayMenu, todayInfo.dateKey, todayInfo.now);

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
                            bed: 1,
                            branch: 1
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
                studentId: 1,
                student: 1,
                mealEntryId: "$meals._id",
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

    const counts = {
        breakfast: 0,
        lunch: 0,
        dinner: 0,
        totalUniqueStudents: 0
    };
    const uniqueStudents = new Set();
    const ratingSums = { breakfast: 0, lunch: 0, dinner: 0 };
    const ratingCounts = { breakfast: 0, lunch: 0, dinner: 0 };
    const ratings = [];

    for (const row of rows) {
        const sid = row.studentId?.toString();
        let tookAny = false;

        for (const slotType of mealTypes) {
            const slot = row[slotType];
            if (!slot) continue;

            if (slot.taken) {
                counts[slotType] += 1;
                tookAny = true;
            }

            if (typeof slot.rating === "number" && slot.rating >= 1 && slot.rating <= 5) {
                ratingSums[slotType] += slot.rating;
                ratingCounts[slotType] += 1;

                if (!rawType || rawType === slotType) {
                    const reviewId = `${row.mealId}_${row.mealEntryId}_${slotType}`;
                    ratings.push({
                        id: reviewId,
                        mealId: row.mealId,
                        mealEntryId: row.mealEntryId,
                        type: slotType,
                        date: row.date,
                        dateKey,
                        rating: slot.rating,
                        comment: slot.comment || "",
                        image: slot.image || "",
                        replyCount: replyCountMap.get(reviewId) || 0,
                        student: row.student || {
                            fullName: "Unknown Student",
                            regNumber: "—",
                            roomNumber: "—",
                            bed: "",
                            branch: ""
                        }
                    });
                }
            }
        }

        if (tookAny && sid) {
            uniqueStudents.add(sid);
        }
    }

    counts.totalUniqueStudents = uniqueStudents.size;

    const averageRatings = {
        breakfast: ratingCounts.breakfast
            ? Number((ratingSums.breakfast / ratingCounts.breakfast).toFixed(1))
            : null,
        lunch: ratingCounts.lunch
            ? Number((ratingSums.lunch / ratingCounts.lunch).toFixed(1))
            : null,
        dinner: ratingCounts.dinner
            ? Number((ratingSums.dinner / ratingCounts.dinner).toFixed(1))
            : null
    };

    const slotOrder = { dinner: 3, lunch: 2, breakfast: 1 };
    ratings.sort((a, b) => slotOrder[b.type] - slotOrder[a.type]);

    const schedule = todayMenu
        ? {
            breakfast: { startTime: todayMenu.breakfast?.startTime || "", endTime: todayMenu.breakfast?.endTime || "" },
            lunch: { startTime: todayMenu.lunch?.startTime || "", endTime: todayMenu.lunch?.endTime || "" },
            dinner: { startTime: todayMenu.dinner?.startTime || "", endTime: todayMenu.dinner?.endTime || "" }
        }
        : null;

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    dateKey,
                    today: todayInfo.dayName,
                    activeMeal,
                    schedule,
                    counts,
                    averageRatings,
                    ratings
                },
                "Mess overview fetched successfully"
            )
        );
});

const getAllStudents = asyncHandler(async (req, res) => {
    const rawSearch = typeof req.query?.search === "string" ? req.query.search.trim() : "";
    const rawPresent = typeof req.query?.present === "string" ? req.query.present.trim().toLowerCase() : "";

    const filter = {};
    if (rawPresent === "true") filter.present = true;
    else if (rawPresent === "false") filter.present = false;

    if (rawSearch) {
        const escaped = rawSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [
            { fullName: regex },
            { regNumber: regex },
            { roomNumber: regex },
            { branch: regex },
            { contactNumber: regex }
        ];
    }

    const students = await Student.find(filter)
        .select("-password -refreshToken -fcmToken -readNoticeIds -__v")
        .sort({ roomNumber: 1, bed: 1, fullName: 1 })
        .lean();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                students,
                "Students fetched successfully"
            )
        );
});

export {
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
}