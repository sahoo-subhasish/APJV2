import dotenv from "dotenv";
import { dbConnect } from "./db/index.js";
import { app } from "./app.js";
import { startMealQRScheduler } from "./utils/mealQRCron.js";
import dns from "node:dns";


dotenv.config({
  path: "./.env"
});

if (process.env.USE_PUBLIC_DNS === "true") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

await dbConnect()
      .then(() => {
        startMealQRScheduler();
        app.listen(process.env.PORT, () => {
          console.log("Server is listening at port : ", process.env.PORT)
        })
      }).catch((err) => {
        console.log('Database connection failed : ', err)
      })