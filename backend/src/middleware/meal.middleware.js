import { Meal } from "../models/mess.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import mongoose from "mongoose";

const validateMeal = asyncHandler(async (req, res, next) => {
    const mealId = req.body?.mealId || req.params?.mealId || req.query?.mealId;

    if (!mealId) {
        throw new ApiError(400, "MealId is missing")
    }

    if (!mongoose.isValidObjectId(mealId)) {
        throw new ApiError(400, "Invalid Meal Id");
    }

    const meal = await Meal.findById(mealId)

    if(!meal){
        throw new ApiError(404, "Meal not found");
    }

    req.meal = meal;
    next();
})

export {validateMeal};