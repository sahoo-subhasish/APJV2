import mongoose from "mongoose";
import { Concern } from "../models/concern.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const validateBeforeEdit = asyncHandler( async(req, _, next) => {
    const concernId = req.body?.concernId || req.params?.concernId || req.query?.concernId;

    if(!concernId) {
        throw new ApiError(400, "ConcernId can't be empty");
    }

    if(!mongoose.isValidObjectId(concernId)){
        throw new ApiError(400, "Invalid Concern Id");
    }

    const concern = await Concern.findById(concernId);
    if(!concern) {
        throw new ApiError(404, "Concern not found");
    }

    req.concern = concern;
    next();
})

export {validateBeforeEdit}