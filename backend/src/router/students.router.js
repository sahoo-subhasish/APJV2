import { Router } from "express";
import { loginStudent, logoutStudent, registerStudent } from "../controller/student.controller.js";
import { createConcern } from "../controller/concern.controller.js";
import { upload } from "../middleware/multer.middleware.js";
import { validateJWT } from "../middleware/auth.middleware.js";


const router = Router();

router.route("/register").post(
    registerStudent
)

router.route("/concerns").post(
    validateJWT,
    upload.fields([
        {
            name : "image",
            maxCount : 1
        }
    ]),
    createConcern
)

router.route("/login").post(
    loginStudent
)

router.route("/logout").post(
    validateJWT,
    logoutStudent
)

export default router;