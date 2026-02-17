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

// Routge to get group data
router.get("/groupdata/:groupId", autherization, async (req, res) => {
  let groupId = req.params.groupId;
  let success = false;
  let groupData = await Chat.findById(groupId)
    .populate("users", "-password ")
    .populate("groupAdmin", "-password ");

  if (!groupData) {
    return res.status(404).json({ success, msg: "No Group Found" });
  }
  groupData.users = groupData.users.filter(
    (obj) => !obj._id.equals(req.userId)
  );

  res
    .status(200)
    .json({ success: true, msg: "Got Data Successfully", groupData });
});

// Route to create group

router.post("/creategroup", autherization, async (req, res) => {
  const success = false;
  try {
    const { name, users } = req.body;
    console.log(req.body);
    if (!users || name.length > 16 || name.length < 3) {
      return res.status(403).json({
        success,
        msg: "Incomplete Fields or not having proper length",
      });
    }

    const namesArray = users.filter((name) => name.trim() !== "");
    const userIDs = [];

    const promises = namesArray.map(async (name) => {
      const elementID = await User.findOne({ name }).select("_id");
      userIDs.push(elementID._id);
    });
    await Promise.all(promises);
    if (userIDs.length < 2) {
      return res
        .status(403)
        .json({ success, msg: "More than 2 users are required for a group" });
    }
    userIDs.push(req.userId);

    const groupChat = {
      chatName: name,
      isGroupChat: true,
      users: userIDs,
      groupAdmin: req.userId,
    };
    const createChat = await Chat.create(groupChat);
    const groupData = await Chat.findOne({ _id: createChat._id })
      .populate("users", "-password ")
      .populate("groupAdmin", "-password ");
    groupData.users = groupData.users.filter(
      (obj) => !obj._id.equals(req.userId)
    );
    res
      .status(200)
      .json({ success: true, msg: "Group made successfully", groupData });
  } catch (error) {
    console.log(error);

    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

//Route to rename group

router.put("/renamegroup", autherization, async (req, res) => {
  const success = false;
  try {
    // console.log("fetch  count");
    const { chatId, newGroupname } = req.body;
    let chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success, msg: "No Chat Found" });
    }
    if (newGroupname.length > 16 || newGroupname.length < 3) {
      return res.status(403).json({
        success,
        msg: "Name not having proper length",
      });
    }
    if (!chat.groupAdmin.equals(req.userId)) {
      return res.status(403).json({ success, msg: "You are not admin" });
    }
    const groupData = await Chat.findByIdAndUpdate(
      chatId,
      {
        chatName: newGroupname,
      },
      {
        new: true,
      }
    )
      .populate("users", "-password ")
      .populate("groupAdmin", "-password ");
    groupData.users = groupData.users.filter(
      (obj) => !obj._id.equals(req.userId)
    );
    res.status(200).json({
      success: true,
      msg: "Name Successfully updated",
      groupData,
    });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

// Route to add User in Group

router.put("/groupadd", autherization, async (req, res) => {
  let success = false;
  try {
    const { chatId, username } = req.body;
    const user = await User.findOne({ name: username });
    if (!user) {
      return res.status(404).json({ success, msg: "No user found" });
    }
    let chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success, msg: "No Chat Found" });
    }
    if (!chat.groupAdmin.equals(req.userId)) {
      return res.status(403).json({ success, msg: "You are not admin" });
    }
    let ifUserExists = await Chat.find({
      _id: chatId,
      users: { $elemMatch: { $eq: user._id } },
    });
    // console.log(chat);
    if (ifUserExists.length > 0) {
      return res.status(409).json({ success, msg: "Already added user" });
    }
    const groupData = await Chat.findByIdAndUpdate(
      chatId,
      {
        $push: { users: user._id },
      },
      {
        new: true,
      }
    )
      .populate("users", "-password ")
      .populate("groupAdmin", "-password ");
    groupData.users = groupData.users.filter(
      (obj) => !obj._id.equals(req.userId)
    );

    res
      .status(200)
      .send({ success: true, msg: "Successfully added", groupData });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

// Route to remove User in Group

router.put("/groupremove", autherization, async (req, res) => {
  let success = false;

  try {
    const { chatId, username } = req.body;
    const user = await User.findOne({ name: username });
    if (!user) {
      return res.status(404).json({ success, msg: "No user found" });
    }
    let chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success, msg: "No Chat Found" });
    }
    if (!chat.groupAdmin.equals(req.userId)) {
      return res.status(403).json({ success, msg: "You are not admin" });
    }

    let ifUserExists = await Chat.find({
      $and: [{ _id: chatId }, { users: { $elemMatch: { $eq: user._id } } }],
    });
    console.log(ifUserExists.length);
    if (ifUserExists.length === 0) {
      return res
        .status(404)
        .json({ success, msg: "User Not Found In The Group" });
    }
    if (chat.groupAdmin.equals(user._id)) {
      return res
        .status(403)
        .json({ success, msg: "Admin cannot be removed from group" });
    }
    let groupData = await Chat.findByIdAndUpdate(
      chatId,
      {
        $pull: { users: user._id },
      },
      {
        new: true,
      }
    )
      .populate("users", "-password ")
      .populate("groupAdmin", "-password ");
    groupData.users = groupData.users.filter(
      (obj) => !obj._id.equals(req.userId)
    );
    res
      .status(200)
      .send({ success: true, msg: "Successfully removed", groupData });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

// Route to leave group

router.put("/leaveGroup", autherization, async (req, res) => {
  let success = false;

  try {
    const { chatId } = req.body;
    const userId = req.userId;
    let chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success, msg: "No Chat Found" });
    }
    let ifUserExists = await Chat.find({
      $and: [{ _id: chatId }, { users: { $elemMatch: { $eq: userId } } }],
    });
    console.log(ifUserExists.length);
    if (ifUserExists.length === 0) {
      return res
        .status(404)
        .json({ success, msg: "User Not Found In The Group" });
    }
    if (chat.groupAdmin.equals(userId)) {
      return res.status(403).json({ success, msg: "Admin cannot leave group" });
    }
    let groupData = await Chat.findByIdAndUpdate(
      chatId,
      {
        $pull: { users: userId },
      },
      {
        new: true,
      }
    )
      .populate("users", "-password ")
      .populate("groupAdmin", "-password ");
    groupData.users = groupData.users.filter(
      (obj) => !obj._id.equals(req.userId)
    );
    res
      .status(200)
      .send({ success: true, msg: "Left Successfully", groupData });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

// Route To Delete Group

router.delete("/deleteGroup/:id", autherization, async (req, res) => {
  let success = false;

  try {
    const chatId = req.params.id;
    let chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success, msg: "No Chat Found" });
    }
    if (!chat.groupAdmin.equals(req.userId)) {
      return res.status(403).json({ success, msg: "You are not admin" });
    }
    let deletedData = await Chat.findOneAndDelete({ _id: chatId });

    res
      .status(200)
      .json({ success: true, msg: "Successfully Deleted", groupData: [] });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in chat route" });
  }
});

export default router;
