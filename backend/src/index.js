import dotenv from "dotenv";
import { dbConnect } from "./db/index.js";
import { app } from "./app.js";
import dns from "node:dns";

if (process.env.USE_PUBLIC_DNS === "true") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

dotenv.config({
    path: "./.env"
});

await dbConnect()
      .then(() => {
        app.listen(process.env.PORT, () => {
          console.log("Server is listening at port : ", process.env.PORT)
        })
      }).catch((err) => {
        console.log('Database connection failed : ', err)
      })