import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import { Admin } from "../models/admin.model.js";
import jwt from "jsonwebtoken"

const generateAccessTokenAndRefreshToken = async (adminId) => {
    const admin = await Admin.findById(adminId)
    const accessToken = admin.generateAccessToken()
    const refreshToken = admin.generateRefreshToken()

    admin.refreshToken = refreshToken
    await admin.save({ validateBeforeSave: false })

    return { accessToken, refreshToken }
}

const adminRegister = asyncHandler(async (req, res) => {
    const { fullName, password, contactNumber } = req.body

    if (
        [fullName, password, contactNumber].some((field) => field?.trim() === "")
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

    return res.status(201).json(
        new ApiResponse(200, createdAdmin, "Admin Registered Successfully")
    )

})

const loginAdmin = asyncHandler(async (req, res) => {
    const { contactNumber, password } = req.body

    if (contactNumber?.trim() === "") {
        throw new ApiError(400, "Mobile Number required")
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

export { adminRegister, loginAdmin, logoutAdmin }