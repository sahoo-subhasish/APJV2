import jwt from "jsonwebtoken";
import { Admin } from "../models/admin.model.js";
import { Student } from "../models/student.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const resolveStudentRoleTag = (student) => {
  if (!student) return null;
  if (student.role === "general-secretary") return "general-secretary";
  if (
    student.role === "committee-member" &&
    Array.isArray(student.committeeSubjects) &&
    student.committeeSubjects.some((s) => String(s).toLowerCase() === "mess")
  ) {
    return "mess-committee";
  }
  return null;
};

const resolveAdminRoleTag = (admin) => {
  if (!admin) return null;
  if (admin.role === "mess") return "mess-admin";
  if (admin.role === "warden") return "warden";
  return null;
};

/**
 * Authenticates either a Student or a Mess Admin for the shared meal review feed & reply threads.
 */
const validateStudentOrMessAdminJWT = asyncHandler(async (req, _res, next) => {
  const token =
    req.header("Authorization")?.replace("Bearer ", "") || req.cookies?.accessToken;

  if (!token) {
    throw new ApiError(401, "Unauthorized request");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid access token");
  }

  const student = await Student.findById(decoded?._id).select(
    "-password -refreshToken"
  );
  if (student) {
    req.actor = {
      model: "Student",
      doc: student,
      roleTag: resolveStudentRoleTag(student)
    };
    return next();
  }

  const admin = await Admin.findById(decoded?._id).select(
    "-password -refreshToken"
  );
  if (admin) {
    if (admin.role !== "mess") {
      throw new ApiError(403, "Only students and mess admins can access the meal feed");
    }
    req.actor = {
      model: "Admin",
      doc: admin,
      roleTag: resolveAdminRoleTag(admin)
    };
    return next();
  }

  throw new ApiError(401, "Invalid access token");
});

export {
  validateStudentOrMessAdminJWT,
  resolveStudentRoleTag,
  resolveAdminRoleTag
};
