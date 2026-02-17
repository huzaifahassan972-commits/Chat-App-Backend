import dotenv from "dotenv";
dotenv.config();
import connectDB from "./db.mjs";
import express from "express";
const app = express();
import jwt from "jsonwebtoken";

// CORS
import cors from "cors";
app.use(cors());
// Implemending Real Time Chat
import { createServer } from "http";
import { Server } from "socket.io";
const server = createServer(app);
const io = new Server(server, {
  pingTimeout: 60000,
  cors: {
    origin: "http://localhost:5173",
  },
});
async function getUserId(token) {
  const verifyUser = await jwt.verify(token, process.env.JWT_SECRET_KEY);
  return verifyUser._id;
}
io.on("connection", (socket) => {
  // console.log("connected to socket.io");
  socket.on("setup", async (token) => {
    let user = await getUserId(token);

    socket.join(user);

    socket.emit("connected", user);
  });

  socket.on("join chat", (room) => {
    socket.join(room);
  });

  socket.on("new message", (newMessageReceived) => {
    console.log(newMessageReceived);
    if (newMessageReceived.users.length === 0) {
      return console.log("users not defined");
    }
    // console.log(socket.rooms);

    // newMessageReceived.users.forEach((user) => {
    //   socket.in(user._id).emit("msg", newMessageReceived.chatId);
    // });
    // socket.to(newMessageReceived.chatId).emit("msg", newMessageReceived.chatId); // There seems to be some problem when emiting msg with a specific userId , when i emit to chatid it works fine
    socket
      .to(newMessageReceived.chatId)
      .emit("show other msg", newMessageReceived.chatId);
  });
  socket.on("activity", (chatId) => {
    // console.log(msg);
    socket.to(chatId).emit("activity");
  });
  socket.on("stop activity", (chatId) => {
    // console.log(msg);
    socket.to(chatId).emit("stop activity");
  });
  socket.on("leave room", (room) => {
    socket.leave(room);
    console.log("User left room :", room);
  });
});
//PORT
const port = process.env.PORT || 3000;

// Converting incoming post into JSON
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
import a_router from "./routes/auth.js";
app.use("/auth", a_router);
import c_router from "./routes/chat.js";
app.use("/chat", c_router);
import g_router from "./routes/group.js";
app.use("/group", g_router);
import m_router from "./routes/message.js";
app.use("/message", m_router);
//Starting The Server
async function start() {
  await connectDB();

  server.listen(port, async () => {
    console.log(`Chat app listening on port ${port}`);
  });
}
start();
