import mongoose from "mongoose";
import { DATABASE_NAME } from "../constants.js";

const dbConnect = async () => {
    try{
        const connectionInstance = await mongoose.connect(`${process.env.DATABASE_URI}/${DATABASE_NAME}`)
        console.log("\nDatabase Connected Successfully : ", connectionInstance.connection.host)
    }catch(e) {
        console.log("Database Connection Failed", e)
        process.exit(1)
    }
}

export {dbConnect};