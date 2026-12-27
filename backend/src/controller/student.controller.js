import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Student } from "../models/student.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken"
import { Concern } from "../models/concern.model.js";
import { Admin } from "../models/admin.model.js";
import mongoose from "mongoose";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { validateBeforeEdit } from "../middleware/concern.middleware.js";
import { Meal } from "../models/mess.model.js";
import { MealReply } from "../models/mealReply.model.js";
import { MessMenu } from "../models/messmenu.model.js";
import { MealQRSession } from "../models/mealQR.model.js";
import { getTodayInfo, getActiveMealSlot, parseTimeToDate } from "../utils/mealTime.js";
import { Notice } from "../models/notice.model.js";
import { sendConcernStatusNotification } from "../utils/sendNotification.js";

const DAY_ORDER = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];
const MESS_DAILY_RATE = 113;

const ANONYMOUS_STUDENT = {
    _id: null,
    fullName: "Anonymous Student",
    regNumber: "Hidden",
    roomNumber: "—",
    bed: "—",
    branch: "Hidden",
    role: "general"
};

const maskAnonymousForViewer = (concern, viewerStudentId) => {
    if (!concern?.isAnonymous) return concern;
    const ownerId = concern.studentId?._id || concern.studentId;
    if (viewerStudentId && ownerId && ownerId.toString() === viewerStudentId.toString()) {
        return concern;
    }
    return {
        ...concern,
        studentId: ANONYMOUS_STUDENT
    };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const generateAccessTokenAndRefreshToken = async (studentId) => {
    try {
        const student = await Student.findById(studentId);
        const accessToken = student.generateAccessToken()
        const refreshToken = student.generateRefreshToken()

        student.refreshToken = refreshToken;
        await student.save({ validateBeforeSave: false })

        return { accessToken, refreshToken }

    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating Access and Refresh Token")
    }
}

const registerStudent = asyncHandler(async (req, res) => {
    const { fullName, regNumber, bed, program, academicYear, branch, roomNumber, password, contactNumber, parentNumber, birthdate } = req.body;

    if (
        [fullName, regNumber, bed, program, academicYear, branch, roomNumber, password, contactNumber, parentNumber].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedStudent = await Student.findOne({ regNumber });

    if (existedStudent) {
        throw new ApiError(400, "The student allready exist")
    }

    const student = await Student.create({
        fullName,
        regNumber,
        bed: bed.toUpperCase(),
        program: program.toUpperCase(),
        academicYear,
        branch: branch.toUpperCase(),
        roomNumber,
        password,
        contactNumber,
        parentNumber,
        birthdate: birthdate || undefined
    })

    const createdStudent = await Student.findById(
        student._id
    ).select("-password -refreshToken");

    return res.status(200).json(
        new ApiResponse(200, createdStudent, "Student Registered Successfully")
    )
})

const loginStudent = asyncHandler(async (req, res) => {
    const { regNumber, password } = req.body

    if (!regNumber?.trim()) {
        throw new ApiError(400, "Registration Number required")
    }
    if (!password?.trim()) {
        throw new ApiError(400, "Password required")
    }

    const student = await Student.findOne({ regNumber });
    if (!student) {
        throw new ApiError(404, "Student Not Found")
    }

    const isPasswordValid = await student.isPasswordCorrect(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Incorrect User Credentials")
    }

    const { accessToken, refreshToken } = await generateAccessTokenAndRefreshToken(student._id);

    const logedinStudent = await Student.findById(student._id).select("-password -refreshToken");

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
                    student: logedinStudent, accessToken, refreshToken
                }
            )
        )
})

const logoutStudent = asyncHandler(async (req, res) => {
    const student = req.student
    await Student.findByIdAndUpdate(student._id,
        {
            $set: {
                refreshToken: undefined,
                fcmToken : null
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
        .json(new ApiResponse(200, {}, "User logged Out"))
})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.body?.refreshToken || req.cookies?.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    try {
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
        const user = await Student.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }

        if (incomingRefreshToken !== user.refreshToken) {
            throw new ApiError(401, "Expired token")
        }

        const { accessToken, refreshToken: newRefreshToken } = await generateAccessTokenAndRefreshToken(decodedToken._id)

        const options = {
            httpOnly: true,
            // secure: true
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

const updateStudentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword, confirmPassword } = req.body

    if (
        [oldPassword, newPassword, confirmPassword].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "All the fields are required");
    }

    if (!(newPassword === confirmPassword)) {
        throw new ApiError(400, "Passwords are not same")
    }

    const student = await Student.findById(req.student?._id);

    const isPasswordCorrect = await student.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Unauthorized request")
    }

    student.password = newPassword;
    await student.save({ validateBeforeSave: false });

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

const getCurrentStudent = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                req.student,
                "Student fetched successfully"
            )
        )
})

const editStudentConcern = asyncHandler(async (req, res) => {
    const { newConcern } = req.body;

    if (!newConcern?.trim()) {
        throw new ApiError(400, "Concern can't be empty");
    }

    if (!(req.concern.status === "pending")) {
        throw new ApiError(400, "Only pending concerns can be edited");
    }

    if (!req.concern.studentId.equals(req.student._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    const concern = await Concern.findByIdAndUpdate(
        req.concern._id,
        {
            $set: {
                complaint: newConcern
            }
        },
        {
            new: true
        }
    )

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                concern,
                "Concern Updated Successfully"
            )
        )
})

const updateConcernImage = asyncHandler(async (req, res) => {

    if (!(req.concern.status === "pending")) {
        throw new ApiError(400, "Only pending concerns can be edited");
    }

    if (!req.concern.studentId.equals(req.student._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    let newImageLocalPath;
    if (req.file?.path) {
        newImageLocalPath = req.file?.path;
    }

    if (!newImageLocalPath) {
        throw new ApiError(400, "please attach a file")
    }

    const newImage = await uploadOnCloudinary(newImageLocalPath);
    if (!newImage?.url) {
        throw new ApiError(500, "Upload Failed");
    }

    const concern = await Concern.findByIdAndUpdate(
        req.concern._id,
        {
            $set: {
                image: newImage?.url || req.concern.image
            }
        },
        {
            new: true
        }
    )

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                concern,
                "Concern Image Updated Successfully"
            )
        )
})

const deleteConcern = asyncHandler(async (req, res) => {

    if (!(req.concern.status === "pending")) {
        throw new ApiError(400, "Only pending concerns can be deleted");
    }

    if (!req.concern.studentId.equals(req.student._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    await Concern.findByIdAndDelete(req.concern._id);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Concern deleted Successfully"
            )
        )
})

const forwardConcern = asyncHandler(async (req, res) => {

    const { wardenId } = req.params;

    if (!mongoose.isValidObjectId(wardenId)) {
        throw new ApiError(400, "Invalid Warden Id");
    }

    if (req.concern.
        status !== "pending") {
        throw new ApiError(400, "Only pending concerns can be forwarded");
    }

    if (req.student.role === "general") {
        throw new ApiError(403, "Only the respective Committee Members can forward")
    }

    if (req.student.role !== "general-secretary") {
        const assignedSubjects = (req.student.committeeSubjects || []).map((s) => s.toLowerCase());
        if (!assignedSubjects.includes(String(req.concern.subject).toLowerCase())) {
            throw new ApiError(403, `Only the ${req.concern.subject} committee members can forward this concern`)
        }
    }

    const admin = await Admin.findById(wardenId);

    if (!admin) {
        throw new ApiError(404, "Admin Not Found")
    }

    if (admin.role !== "warden") {
        throw new ApiError(400, "Concerns can be forwarded to the wardens")
    }

    admin.concerns.push({
        concernId: req.concern._id,
        forwardedBy: req.student._id
    });
    await admin.save({ validateBeforeSave: false });

    const forwardedConcern = await Concern.findByIdAndUpdate(
        req.concern._id,
        {
            $set: {
                status: "forwarded",
                wasForwarded: true
            }
        },
        {
            new: true
        }
    )

    try {
        await sendConcernStatusNotification(
            req.concern.studentId,
            "forwarded",
            forwardedConcern.subject,
            forwardedConcern._id
        );
    } catch (err) {
        console.error("Concern forward notification failed:", err);
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                forwardedConcern,
                "Concern Forwarded Successfully"
            )
        )
})

const markPresentOrAbsent = asyncHandler(async (req, res) => {

    const student = await Student.findByIdAndUpdate(
        req.student?._id,
        {
            $set: {
                present: !req.student?.present
            }
        },
        {
            new: true
        }
    ).select("-password -refreshToken")

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                student,
                `Marked as ${student.present === true ? "Present" : "Absent"}`
            )
        )
})

const mealRating = asyncHandler(async (req, res) => {
    const { mealEntryId, comment, type } = req.body;
    const rawRating = req.body?.rating;
    const rating = rawRating === undefined || rawRating === null || rawRating === ""
        ? NaN
        : Number(rawRating);

    if (!["breakfast", "lunch", "dinner"].includes(type)) {
        throw new ApiError(400, "type must be breakfast, lunch or dinner")
    }

    if (rawRating === undefined || rawRating === null || rawRating === "") {
        throw new ApiError(400, "Rating is required");
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new ApiError(400, "Rating must be an integer between 1 and 5");
    }

    if (!req.meal.studentId.equals(req.student._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    const meal = req.meal;
    const entry = meal.meals.id(mealEntryId);

    if (!entry) {
        throw new ApiError(404, "Meal entry not found");
    }

    if (!entry[type].taken) {
        throw new ApiError(403, "You can only rate a meal you have taken");
    }

    if (entry[type].rating !== undefined && entry[type].rating !== null) {
        throw new ApiError(409, "Rating already submitted. Delete it first to post a new rating.");
    }

    let uploadedImageUrl;
    if (req.file?.path) {
        const uploaded = await uploadOnCloudinary(req.file.path);
        if (!uploaded) {
            throw new ApiError(500, "Image upload failed");
        }
        uploadedImageUrl = uploaded.secure_url || uploaded.url;
    }

    entry[type].rating = rating;

    if (comment !== undefined) {
        entry[type].comment = String(comment).trim();
    }

    if (uploadedImageUrl) {
        entry[type].image = uploadedImageUrl;
    }

    await meal.save();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                entry[type],
                "Meal Rated Successfully"
            )
        )
})

const deleteRating = asyncHandler(async (req, res) => {
    const { mealEntryId, type } = req.params

    if (!["breakfast", "lunch", "dinner"].includes(type)) {
        throw new ApiError(400, "type must be breakfast, lunch or dinner");
    }

    const meal = req.meal;

    if (!meal.studentId.equals(req.student._id)) {
        throw new ApiError(403, "Unauthorized Access");
    }

    const entry = meal.meals.id(mealEntryId);

    if (!entry) {
        throw new ApiError(404, "Meal entry not found");
    }

    entry[type].rating = undefined
    entry[type].comment = undefined
    entry[type].image = undefined
    await meal.save();
    await MealReply.deleteMany({
        reviewMealId: meal._id,
        reviewEntryId: entry._id,
        mealType: type
    });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                entry[type],
                "Rating deleted successfully"
            )
        )
})

const getMessBill = asyncHandler(async (req, res) => {
    const mealSummary = await Meal.aggregate([
        { $match: { studentId: req.student._id } },
        { $unwind: { path: "$meals", preserveNullAndEmptyArrays: false } },
        {
            $match: {
                $or: [
                    { "meals.breakfast.taken": true },
                    { "meals.lunch.taken": true },
                    { "meals.dinner.taken": true }
                ]
            }
        },
        {
            $count: "totalDaysBilled"
        }
    ]);

    const totalDaysBilled = mealSummary[0]?.totalDaysBilled || 0;
    const bill = totalDaysBilled * MESS_DAILY_RATE;

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    bill,
                    totalDaysBilled,
                    ratePerDay: MESS_DAILY_RATE
                },
                "Bill fetched Successfully"
            )
        )
})

const getStudentMeals = asyncHandler(async (req, res) => {
    const { month } = req.query;
    const mealDoc = await Meal.findOne({ studentId: req.student._id }).lean();

    if (!mealDoc) {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        mealId: null,
                        studentId: req.student._id,
                        meals: [],
                        bill: 0,
                        totalDaysBilled: 0,
                        totalMealsTaken: 0,
                        ratePerDay: MESS_DAILY_RATE
                    },
                    "No meal records found yet"
                )
            );
    }

    let entries = (mealDoc.meals || []).map((entry) => {
        const { dateKey } = getTodayInfo(new Date(entry.date));
        return {
            ...entry,
            dateKey
        };
    });

    if (typeof month === "string" && /^\d{4}-\d{2}$/.test(month.trim())) {
        const prefix = month.trim();
        entries = entries.filter((e) => e.dateKey.startsWith(prefix));
    }

    entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let totalDaysBilled = 0;
    let totalMealsTaken = 0;

    for (const entry of entries) {
        const b = Boolean(entry.breakfast?.taken);
        const l = Boolean(entry.lunch?.taken);
        const d = Boolean(entry.dinner?.taken);
        if (b || l || d) totalDaysBilled += 1;
        totalMealsTaken += Number(b) + Number(l) + Number(d);
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    mealId: mealDoc._id,
                    studentId: mealDoc.studentId,
                    meals: entries,
                    bill: totalDaysBilled * MESS_DAILY_RATE,
                    totalDaysBilled,
                    totalMealsTaken,
                    ratePerDay: MESS_DAILY_RATE
                },
                "Meal history fetched successfully"
            )
        );
})

const getMessMenu = asyncHandler(async (req, res) => {
    const { day } = req.query;
    const { dateKey, dayName, now } = getTodayInfo();

    const menus = await MessMenu.aggregate([
        {
            $addFields: {
                dayIndex: { $indexOfArray: [DAY_ORDER, "$day"] }
            }
        },
        { $sort: { dayIndex: 1 } },
        { $project: { dayIndex: 0 } }
    ]);

    if (typeof day === "string" && day.trim()) {
        const normalizedDay =
            day.trim().charAt(0).toUpperCase() + day.trim().slice(1).toLowerCase();
        if (!DAY_ORDER.includes(normalizedDay)) {
            throw new ApiError(400, "Invalid day parameter");
        }
        const selectedMenu = menus.find((m) => m.day === normalizedDay) || null;
        if (!selectedMenu) {
            throw new ApiError(404, `Mess menu not found for ${normalizedDay}`);
        }
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        today: dayName,
                        dateKey,
                        menu: selectedMenu
                    },
                    `Mess menu fetched for ${normalizedDay}`
                )
            );
    }

    const todayMenu = menus.find((m) => m.day === dayName) || null;
    const activeSlot = todayMenu ? getActiveMealSlot(todayMenu, dateKey, now) : null;

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    today: dayName,
                    dateKey,
                    todayMenu,
                    activeMeal: activeSlot
                        ? {
                            type: activeSlot.type,
                            startsAt: activeSlot.startsAt,
                            expiresAt: activeSlot.expiresAt
                        }
                        : null,
                    menu: menus
                },
                "Mess menu fetched successfully"
            )
        );
})

const getStudentConcerns = asyncHandler(async (req, res) => {
    const { status, subject, search } = req.query;
    const matchStage = { studentId: req.student._id };

    if (typeof status === "string" && status.trim()) {
        const normalizedStatus = status.trim().toLowerCase();
        if (!["pending", "forwarded", "resolved", "rejected"].includes(normalizedStatus)) {
            throw new ApiError(400, "Invalid status filter");
        }
        matchStage.status = normalizedStatus;
    }

    if (typeof subject === "string" && subject.trim()) {
        matchStage.subject = subject.trim().toLowerCase();
    }

    if (typeof search === "string" && search.trim()) {
        const regex = new RegExp(escapeRegex(search.trim()), "i");
        matchStage.$or = [{ complaint: regex }, { subject: regex }];
    }

    const concerns = await Concern.find(matchStage)
        .populate("studentId", "fullName regNumber roomNumber bed branch role")
        .sort({ createdAt: -1 })
        .lean();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                concerns,
                "Student concerns fetched successfully"
            )
        );
})

const getCommitteeConcerns = asyncHandler(async (req, res) => {
    if (req.student.role === "general") {
        throw new ApiError(403, "Only committee members can access committee concerns");
    }

    const isGeneralSecretary = req.student.role === "general-secretary";
    const assignedSubjects = (req.student.committeeSubjects || []).map((s) => s.toLowerCase());
    const emptyCounts = { pending: 0, forwarded: 0, resolved: 0, rejected: 0 };

    if (!isGeneralSecretary && !assignedSubjects.length) {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        concerns: [],
                        counts: emptyCounts,
                        committeeSubjects: []
                    },
                    "No committee subjects assigned to your account"
                )
            );
    }

    const { status, subject, search } = req.query;
    const matchStage = isGeneralSecretary ? {} : { subject: { $in: assignedSubjects } };

    if (typeof status === "string" && status.trim()) {
        const normalizedStatus = status.trim().toLowerCase();
        if (!["pending", "forwarded", "resolved", "rejected"].includes(normalizedStatus)) {
            throw new ApiError(400, "Invalid status filter");
        }
        matchStage.status = normalizedStatus;
    }

    if (typeof subject === "string" && subject.trim()) {
        const normalizedSubject = subject.trim().toLowerCase();
        if (!isGeneralSecretary && !assignedSubjects.includes(normalizedSubject)) {
            throw new ApiError(403, "You are not assigned to this committee subject");
        }
        matchStage.subject = normalizedSubject;
    }

    if (typeof search === "string" && search.trim()) {
        const regex = new RegExp(escapeRegex(search.trim()), "i");
        matchStage.$or = [{ complaint: regex }, { subject: regex }];
    }

    const [result] = await Concern.aggregate([
        { $match: matchStage },
        {
            $facet: {
                concerns: [
                    { $sort: { createdAt: -1 } },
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
                    {
                        $project: { student: 0 }
                    }
                ],
                statusCounts: [
                    {
                        $group: {
                            _id: "$status",
                            count: { $sum: 1 }
                        }
                    }
                ]
            }
        }
    ]);

    const counts = { ...emptyCounts };
    for (const item of result?.statusCounts || []) {
        if (item._id in counts) counts[item._id] = item.count;
    }

    const maskedConcerns = (result?.concerns || []).map((c) =>
        maskAnonymousForViewer(c, req.student._id)
    );

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    concerns: maskedConcerns,
                    counts,
                    committeeSubjects: isGeneralSecretary ? ["all"] : assignedSubjects
                },
                "Committee concerns fetched successfully"
            )
        );
})

const getConcernById = asyncHandler(async (req, res) => {
    const { concernId } = req.params;

    if (!mongoose.isValidObjectId(concernId)) {
        throw new ApiError(400, "Invalid Concern Id");
    }

    const concern = await Concern.findById(concernId)
        .populate("studentId", "fullName regNumber roomNumber bed branch role")
        .lean();

    if (!concern) {
        throw new ApiError(404, "Concern not found");
    }

    const ownerId = concern.studentId?._id || concern.studentId;
    const isOwner = ownerId?.toString() === req.student._id.toString();
    const isGeneralSecretary = req.student.role === "general-secretary";
    const assignedSubjects = (req.student.committeeSubjects || []).map((s) => s.toLowerCase());
    const isRespectiveCommittee =
        isGeneralSecretary ||
        (req.student.role === "committee-member" &&
            assignedSubjects.includes(String(concern.subject).toLowerCase()));

    if (!isOwner && !isRespectiveCommittee) {
        throw new ApiError(403, "Unauthorized Access");
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                maskAnonymousForViewer(concern, req.student._id),
                "Concern fetched successfully"
            )
        );
})

const getAdminsForStudents = asyncHandler(async (req, res) => {
    const { role } = req.query;
    const filter = {};

    if (typeof role === "string" && role.trim()) {
        filter.role = role.trim().toLowerCase();
    }

    const admins = await Admin.find(filter)
        .select("_id fullName role contactNumber")
        .sort({ role: 1, fullName: 1 })
        .lean();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                admins,
                "Admin contacts fetched successfully"
            )
        );
})


const scanMealQR = asyncHandler(async (req, res) => {
    const { token } = req.body;

    if (typeof token !== "string" || !token.trim()) {
        throw new ApiError(400, "QR token is required");
    }

    const session = await MealQRSession.findOne({
        token: token.trim(),
        isActive: true
    });

    if (!session) {
        throw new ApiError(400, "Invalid or inactive QR code");
    }

    const { dateKey, now } = getTodayInfo();

    if (session.dateKey !== dateKey) {
        throw new ApiError(400, "QR code is not for today");
    }

    if (now < session.startsAt || now > session.expiresAt) {
        throw new ApiError(400, "QR code has expired");
    }

    let mealDoc = await Meal.findOne({ studentId: req.student._id });

    if (!mealDoc) {
        mealDoc = new Meal({
            studentId: req.student._id,
            meals: []
        });
    }

    let entry = mealDoc.meals.find(
        (m) => getTodayInfo(m.date).dateKey === dateKey
    );

    if (!entry) {
        mealDoc.meals.push({ date: parseTimeToDate(dateKey, "00:00") });
        entry = mealDoc.meals[mealDoc.meals.length - 1];
    }

    if (entry[session.type].taken) {
        throw new ApiError(
            409,
            `You have already marked ${session.type} as taken today`
        );
    }

    entry[session.type].taken = true;
    await mealDoc.save();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    dateKey,
                    date: entry.date,
                    type: session.type,
                    status: entry[session.type]
                },
                `${session.type} marked as taken`
            )
        );
});

const saveFCMToken = asyncHandler( async(req, res) => {
    const {fcmToken} = req.body;

    if(typeof fcmToken !== "string" || !fcmToken?.trim()){
        throw new ApiError(400, "FCM token is required");
    }

    const student = await Student.findByIdAndUpdate(
        req.student._id,
        {
            $set : {
                fcmToken : fcmToken
            }
        },
        {
            new : true
        }
    )

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "FCM token saved successfully"
            )
        )
})


const getReadNoticeSet = (student) =>
    new Set((student.readNoticeIds || []).map((id) => id.toString()));

const isNoticeUnread = (notice, lastSeen, readSet) => {
    if (readSet.has(notice._id.toString())) return false;
    if (lastSeen && new Date(notice.createdAt) <= new Date(lastSeen)) return false;
    return true;
};

const getNotices = asyncHandler(async (req, res) => {
    const lastSeen = req.student.lastSeenNoticeAt;
    const readSet = getReadNoticeSet(req.student);

    const notices = await Notice.find()
        .populate("adminId", "fullName role")
        .sort({ createdAt: -1 })
        .lean();

    const noticesWithFlag = notices.map((n) => ({
        ...n,
        isNew: isNoticeUnread(n, lastSeen, readSet)
    }));

    const unseenCount = noticesWithFlag.filter((n) => n.isNew).length;

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    notices: noticesWithFlag,
                    unseenCount
                },
                "Notices fetched successfully"
            )
        );
});

const getUnseenNoticeCount = asyncHandler(async (req, res) => {
    const lastSeen = req.student.lastSeenNoticeAt;
    const readIds = req.student.readNoticeIds || [];
    const filter = {};
    if (lastSeen) {
        filter.createdAt = { $gt: lastSeen };
    }
    if (readIds.length) {
        filter._id = { $nin: readIds };
    }

    const unseenCount = await Notice.countDocuments(filter);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { unseenCount },
                "Unseen notice count fetched successfully"
            )
        );
});

const markNoticeRead = asyncHandler(async (req, res) => {
    const { noticeId } = req.params;

    if (!mongoose.isValidObjectId(noticeId)) {
        throw new ApiError(400, "Invalid noticeId");
    }

    const notice = await Notice.findById(noticeId).select("_id").lean();
    if (!notice) {
        throw new ApiError(404, "Notice not found");
    }

    const updatedStudent = await Student.findByIdAndUpdate(
        req.student._id,
        { $addToSet: { readNoticeIds: notice._id } },
        { new: true }
    ).select("lastSeenNoticeAt readNoticeIds");

    const filter = {};
    if (updatedStudent.lastSeenNoticeAt) {
        filter.createdAt = { $gt: updatedStudent.lastSeenNoticeAt };
    }
    if (updatedStudent.readNoticeIds?.length) {
        filter._id = { $nin: updatedStudent.readNoticeIds };
    }

    const unseenCount = await Notice.countDocuments(filter);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { noticeId: notice._id, unseenCount },
                "Notice marked as read"
            )
        );
});

const markNoticesSeen = asyncHandler(async (req, res) => {
    const seenAt = new Date();

    await Student.findByIdAndUpdate(req.student._id, {
        $set: { lastSeenNoticeAt: seenAt }
    });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { lastSeenNoticeAt: seenAt },
                "Notices marked as seen"
            )
        );
});



export {
    registerStudent,
    loginStudent,
    logoutStudent,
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
};