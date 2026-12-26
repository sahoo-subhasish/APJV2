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
import { MealQRSession } from "../models/mealQR.model.js";
import { getTodayInfo, parseTimeToDate } from "../utils/mealTime.js";
import { Notice } from "../models/notice.model.js";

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
        // secure: true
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
    const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken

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
                status: "forwarded"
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
    const { mealEntryId, rating, comment, type } = req.body;

    if (!["breakfast", "lunch", "dinner"].includes(type)) {
        throw new ApiError(400, "type must be breakfast, lunch or dinner")
    }


    if (rating === undefined || rating === null) {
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

    entry[type].rating = rating;

    if (comment !== undefined) {
        entry[type].comment = comment;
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
    await meal.save();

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
    const meal = await Meal.findOne({ studentId: req.student._id })

    if (!meal) {
        throw new ApiError(404, "Meal record not found");
    }

    let bill = 0;
    for (let i = 0; i < meal.meals.length; i++) {
        const taken = meal.meals[i].breakfast.taken || meal.meals[i].lunch.taken || meal.meals[i].dinner.taken

        if (taken) {
            bill += 113
        }
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    bill: bill
                },
                "Bill fetched Successfully"
            )
        )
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


const getNotices = asyncHandler(async (req, res) => {
    const lastSeen = req.student.lastSeenNoticeAt;

    const notices = await Notice.find()
        .populate("adminId", "fullName role")
        .sort({ createdAt: -1 })
        .lean();

    const noticesWithFlag = notices.map((n) => ({
        ...n,
        isNew: !lastSeen || n.createdAt > lastSeen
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
    const filter = lastSeen ? { createdAt: { $gt: lastSeen } } : {};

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
    scanMealQR,
    saveFCMToken,
    getNotices,
    getUnseenNoticeCount,
    markNoticesSeen
};