// Connecting Dotenv
import dotenv from "dotenv";
dotenv.config();
// Importing Authentication middleware
import autherization from "../middleware/autherization.js";
// Importing modals
import { User } from "../models/User.js";
import { Chat } from "../models/Chat.js";
// Setting Express and Routers
import express from "express";
const router = new express.Router();

// Function to Arrange chats
function arrangechats(sender_name, Allchats) {
  const chats = [];
  // console.log(Allchats);

  let chat_pic = "";
  Allchats.forEach((chat) => {
    console.log(chat);

    let chatName = chat.chatName;
    if (!chat.isGroupChat) {
      chatName = chatName.split("&");
      chatName = chatName.filter((name) => name !== sender_name);
      chatName = chatName[0];
      chat_pic = chat.users[0].pic;
    } else {
      chat_pic = chat.groupAdmin.pic;
    }
    let updatedAt;
    let latestMessage;
    if (chat.latestMessage) {
      updatedAt = chat.latestMessage.createdAt;
      latestMessage = chat.latestMessage.content;
    } else {
      updatedAt = chat.createdAt;
      latestMessage = "";
    }

    const currentTime = new Date();
    const timeDifference = currentTime - updatedAt;
    const seconds = Math.floor(timeDifference / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    chats.push({
      name: chatName,
      group: chat.isGroupChat,
      chatId: chat._id,
      chat_pic,
      time: { minutes, hours, days },
      latestMessage,
    });
  });
  return chats;
}

// Routes to get all chats of a user

router.get("/getallchats", autherization, async (req, res) => {
  const success = false;
  try {
    // console.log("hello //");
    let Allchats = await Chat.find({
      users: { $elemMatch: { $eq: req.userId } },
    })
      .populate("users", "-password ")
      .populate("latestMessage")
      .populate("groupAdmin", "-password ")
      .sort({ updatedAt: -1 });
    Allchats = await User.populate(Allchats, {
      path: "latestMessage.sender",
      select: "name pic email",
    });

    Allchats.forEach((chat) => {
      chat.users = chat.users.filter((obj) => !obj._id.equals(req.userId));
    });
    const sender = await User.findById(req.userId);

    const sender_name = sender.name;
    const chats = arrangechats(sender_name, Allchats);

    // console.log(successMessage);
    res.status(200).json({
      success: true,
      msg: "Got All Chats Successfully",
      chats,
    });
  } catch (error) {
    console.log(error);

    // console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

// Route to create one on one chat

router.post("/createsinglechat", autherization, async (req, res) => {
  let { name } = req.body;
  name = name.replace(/\s+/g, "");
  const success = false;
  if (!name) {
    console.log("User not send");
    return res.status(403).json({ success, msg: "Incomplete Fields" });
  }
  let userId = await User.findOne({ name }).select("_id");
  if (!userId) {
    return res.status(404).json({ success, msg: "User Don't Exist" });
  }
  // console.log(userId, req.user._id);
  let isChat = await Chat.find({
    isGroupChat: false,
    $and: [
      { users: { $elemMatch: { $eq: req.userId } } },
      { users: { $elemMatch: { $eq: userId } } },
    ],
  });

  // console.log(isChat);

  // console.log(isChat);
  if (isChat.length > 0) {
    // console.log(isChat[0]);
    return res.status(200).json({ success, msg: "Chat Already Exists" });
  } else {
    const reciver_name = name;
    const sender = await User.findById(req.userId);
    const sender_name = sender.name;
    const chatData = {
      chatName: `${sender_name}&${reciver_name}`,
      isGroupChat: false,
      users: [req.userId, userId],
    };
    try {
      await Chat.create(chatData);

      let Allchats = await Chat.find({
        users: { $elemMatch: { $eq: req.userId } },
      })
        .sort({ updatedAt: -1 })
        .populate("users", "-password ")
        .populate("groupAdmin", "-password ")
        .populate("latestMessage");
      Allchats = await User.populate(Allchats, {
        path: "latestMessage.sender",
        select: "name pic email",
      });

      Allchats.forEach((chat) => {
        chat.users = chat.users.filter((obj) => !obj._id.equals(req.userId));
      });
      console.log(Allchats);

      const chats = arrangechats(sender_name, Allchats);
      // console.log(chats);

      res
        .status(201)
        .json({ success: true, msg: "Successfully made chat", chats });
    } catch (error) {
      console.log(error);

      res
        .status(500)
        .json({ success, msg: "Internal Server Error in chat route" });
    }
  }
});

// Route to get single chat data

router.get("/chatdata", autherization, async (req, res) => {
  let chatId = req.query.chatId;
  console.log(chatId);
  let success = false;

  if (!chatId) {
    return res
      .status(404)
      .json({ success: true, chat_data: {}, msg: "No Chat Id" });
  }
  let chatData = await Chat.findById(chatId)
    .populate("users", "-password ")
    .populate("groupAdmin", "-password ");

  if (!chatData) {
    return res.status(404).json({ success, msg: "No Chat Found" });
  }
  let chat_data = chatData.toObject();
  chat_data.users = chatData.users.filter((obj) => !obj._id.equals(req.userId));
  const sender = await User.findById(req.userId);
  const sender_name = sender.name;

  chat_data.chatName = chatData.chatName
    .split("&")
    .filter((name) => name !== sender_name)[0];
  if (!chat_data.isGroupChat) {
    chat_data.chat_pic = chat_data.users[0].pic;
  } else {
    chat_data.chat_pic = chat_data.groupAdmin.pic;
  }
  res
    .status(200)
    .json({ success: true, msg: "Got Data Successfully", chat_data });
});

export default router;
