import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import { Admin } from "../models/admin.model.js";
import jwt from "jsonwebtoken"
import { Notice } from "../models/notice.model.js";
import { Concern } from "../models/concern.model.js";
import { sendMessNotification } from "../utils/sendNotification.js";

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

export {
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
}