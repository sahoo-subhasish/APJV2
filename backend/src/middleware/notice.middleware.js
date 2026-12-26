import mongoose from "mongoose";
import { Notice } from "../models/notice.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const validateNotice = asyncHandler( async(req, _, next) => {
    const noticeId = req.params.noticeId;

    if(!noticeId) {
        throw new ApiError(400, "noticeId can't be empty");
    }

    if(!mongoose.isValidObjectId(noticeId)){
        throw new ApiError(400, "Invalid noticeId");
    }

    const notice = await Notice.findById(noticeId);
    if(!notice) {
        throw new ApiError(404, "Notice not found");
    }

    req.notice = notice;
    next();
})

export {validateNotice}