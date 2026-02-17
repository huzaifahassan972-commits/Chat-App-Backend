// Connecting Dotenv
import dotenv from "dotenv";
dotenv.config();
// Importing Authentication middleware
import autherization from "../middleware/autherization.js";
// Importing models
import { Chat } from "../models/Chat.js";
import { Message } from "../models/Message.js";

import express from "express";
const router = new express.Router();
// Function To Arrange Messages
function arrangeMessages(messages, sender) {
  const message_data = [];
  messages.forEach((message) => {
    message_data.push({
      message,
      msg_state: message.sender._id.equals(sender),
    });
  });
  return message_data;
}
// Route to make new message

router.post("/newmessage", autherization, async (req, res) => {
  const sender = req.userId;
  let success = false;
  let { content, chatId } = req.body;
  if (content.length < 1 || !chatId) {
    console.log("Incomplete Data");
    return res.status(400).json({ success, msg: "Incomplete data" });
  }
  const newMessage = {
    sender,
    content,
    chat: chatId,
  };
  try {
    let message = await Message.create(newMessage);
    await Chat.findByIdAndUpdate(chatId, {
      latestMessage: message._id,
    });
    const messages = await Message.find({ chat: chatId })
      .populate("sender", "name pic")
      .sort({ updatedAt: 1 });
    const message_data = arrangeMessages(messages, sender);
    res.status(200).json({
      success: true,
      msg: "Message Successfull",
      message_data: message_data,
      chatId,
    });
  } catch (error) {
    console.log(error);

    res
      .status(500)
      .json({ success, msg: "Internal Server Error in message route" });
  }
});

// Route to get all the messages in the chat

router.get("/:chatId", autherization, async (req, res) => {
  const success = false;
  try {
    console.log(req.params.chatId);

    const messages = await Message.find({ chat: req.params.chatId })
      .populate("sender", "name pic")
      .sort({ updatedAt: 1 });
    const message_data = arrangeMessages(messages, req.userId);

    res.status(200).send({
      success: true,
      msg: "Got All Messages Successfully",
      message_data: message_data,
      chatId: req.params.chatId,
    });
  } catch (error) {
    console.log(error);

    res
      .status(500)
      .json({ success, msg: "Internal Server Error in message route" });
  }
});
export default router;
