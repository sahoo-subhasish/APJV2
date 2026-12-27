import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"
import { Admin } from "../models/admin.model.js";

const validateJWT = asyncHandler( async(req, res, next) => {
    const token = req.header("Authorization")?.replace("Bearer ", "") || req.cookies?.accessToken

    if(!token) {
        throw new ApiError(401, "Unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
    
        const admin = await Admin.findById(decodedToken?._id).select("-password -refreshToken")
    
        if(!admin) {
            throw new ApiError(401, "Invalid Access Token")
        }
        req.admin = admin;
        next();
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid Access token")
    }
})

const requireWardenRole = asyncHandler(async (req, _res, next) => {
    if (req.admin?.role !== "warden") {
        throw new ApiError(403, "Only wardens can access this resource");
    }
    next();
});

const requireMessRole = asyncHandler(async (req, _res, next) => {
    if (req.admin?.role !== "mess") {
        throw new ApiError(403, "Only mess admins can access this resource");
    }
    next();
});

export { validateJWT, requireWardenRole, requireMessRole };