import express, { urlencoded } from "express";

const app = express();

app.use(express.json({limit : "16kb"}))
app.use(urlencoded({extended : true, limit : "16kb"}))
app.use(express.static("public"))

//router imports
import studentRouter from "./router/students.router.js"
app.use("/api/v1/students", studentRouter)

export {app}