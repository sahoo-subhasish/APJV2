import dotenv from "dotenv";
import { dbConnect } from "./db/index.js";
import dns from "node:dns";

if (process.env.USE_PUBLIC_DNS === "true") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

dotenv.config({
    path: "./.env"
});

await dbConnect();