import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"
import { Admin } from "../models/admin.model.js";

const validateJWT = asyncHandler( async(req, res, next) => {
    const token = req.cookies?.accessToken || req.headers("Authorization")?.replace("Bearer ", "")

    if(!token) {
        throw new ApiError(401, "Unauthorized request")
    }

    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)

    const admin = Admin.findById(decoded?._id).select("-password -refreshToken")

    if(!admin) {
        throw new ApiError(401, "Invalid Access Token")
    }
    req.admin = admin;
    next();
})

export {validateJWT};