import express, { urlencoded } from "express";
import cookieParser from "cookie-parser";

const app = express();

app.use(express.json({limit : "16kb"}))
app.use(urlencoded({extended : true, limit : "16kb"}))
app.use(express.static("public"))
app.use(cookieParser())

//router imports
import studentRouter from "./router/students.router.js"
import adminRouter from "./router/admin.router.js"

app.use("/api/v1/students", studentRouter)
app.use("/api/v1/admin", adminRouter)


export {app}