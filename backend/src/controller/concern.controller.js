import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uplaodOnCloudinary } from "../utils/cloudinary.js";
import { Concern } from "../models/concern.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const createConcern = asyncHandler( async (req, res) => {
    const {subject, complaint} = req.body

    if(
        [subject, complaint].some((field) => field?.trim() === "")
    ){
        throw new ApiError(400, "All the fields are required")
    }

    let imageLocalPath;
    if (req.files && Array.isArray(req.files.image) && req.files.image.length > 0) {
        imageLocalPath = req.files.image[0].path
    }

    const image = await uplaodOnCloudinary(imageLocalPath);

    if (imageLocalPath && !image) throw new ApiError(500, "Image upload failed")

    const concern = await Concern.create({
        studentId : req.user._id,
        complaint,
        subject,
        image : image?.url || ""
    })

    if(!concern) {
        throw new ApiError(500, "Failed to create a concern")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, concern, "Concern created Successfully")
        )
}) 

export {createConcern};