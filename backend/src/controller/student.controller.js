import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Student } from "../models/student.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken"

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
        [fullName, regNumber, bed, program, academicYear, branch, roomNumber, password, contactNumber, parentNumber].some((field) => field?.trim() === "")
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
    ).select("-password -referenceToken");

    return res.status(201).json(
        new ApiResponse(200, createdStudent, "Student Registered Successfully")
    )
})

const loginStudent = asyncHandler(async (req, res) => {
    const { regNumber, password } = req.body

    if (regNumber?.trim() === "") {
        throw new ApiError(400, "Registration Number required")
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
        .json(new ApiResponse(200, {}, "User logged Out"))
})

export { registerStudent, loginStudent, logoutStudent };