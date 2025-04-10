import express from "express";
import cors from "cors";
import {createServer} from "http";
import RedisStore from "connect-redis";
import session from "express-session";
import {createClient} from "redis";
import * as process from "node:process";
import {initializeRedis} from "./config/redis_connection";
import {initializeSocket} from "./config/socket_connection";

const app = express();

require('dotenv').config();

// Initialize client.
let redisClient = createClient()
// redisClient.connect().catch(console.error)

// Initialize store.
// let redisStore = new RedisStore({
//   client: redisClient,
//   prefix: "myapp:",
// })


// Initialize session storage.
// app.use(
//   session({
//     store: new RedisStore({
//       client: redisClient, // Redis client is passed here
//     }),
//     secret: process.env["REDIS_SECRET_KEY"] || "REDIS_SECRET_KEY",  // Use a strong secret key in production
//     resave: false,  // Don't resave sessions if they haven't been modified
//     saveUninitialized: false,  // Don't create session until something is stored
//     cookie: {
//       secure: false,  // Set to true if using HTTPS
//       httpOnly: true,  // Helps mitigate XSS attacks
//       maxAge: 1000 * 60 * 60,  // 1-hour session expiration
//     },
//   })
// );


app.use(express.json());

let PORT: number | string = process.env["PORT"] || 8080;

app.use(express.static("public"));
app.use(cors());

const v1 = require("./v1");
app.use("/v1", v1);


// Create an HTTP server and attach Express app
export const server = createServer(app);

server.listen(PORT, async () => {
  console.log(`Server listening on ${PORT}`);

  // await initializeRedis();
  await initializeSocket(server);
});

// app.listen(PORT, async () => {
//   console.log("App listening on http://localhost:" + PORT);
//   //Connect with Redis
//   // redis_connection();
//
//
//   await initializeRedis();
// });
