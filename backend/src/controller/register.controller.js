import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { Student } from "../models/student.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const registerStudent = asyncHandler(async (req, res) => {
    const { fullName, regNumber, bed, program, academicYear, branch, roomNumber, password, contactNumber, parentNumber, birthdate } = req.body;

    if (
        [fullName, regNumber, bed, program, academicYear, branch, roomNumber, password, contactNumber, parentNumber].some((field) => field?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedStudent = await Student.findOne({ regNumber });

    if(existedStudent) {
        throw new ApiError(400, "The student allready exist")
    }

    const student = await Student.create({
        fullName,
        regNumber,
        bed : bed.toUpperCase(),
        program : program.toUpperCase(),
        academicYear,
        branch : branch.toUpperCase(),
        roomNumber,
        password,
        contactNumber,
        parentNumber,
        birthdate : birthdate || undefined
    })

    const createdStudent = await Student.findById(
        student._id
    ).select("-password -referenceToken");

    return res.status(201).json(
        new ApiResponse(200, createdStudent, "Student Registered Successfully")
    )
})

export { registerStudent };