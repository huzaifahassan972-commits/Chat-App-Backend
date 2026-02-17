import express from "express";
import { User } from "../models/User.js";
import validator from "validator";
import bcrypt from "bcryptjs";
import autherization from "../middleware/autherization.js";
import { upload } from "../middleware/multer.js";
import { uploadOnCloud } from "../utils/cloudinary.js";
import fs from "fs";

const router = new express.Router();

//  Route For creating a new user(Signup)

router.post("/signup", upload.single("pic"), async (req, res, next) => {
  const success = false;

  try {
    if (req.fileValidationError) {
      return res
        .status(400)
        .json({ success, message: req.fileValidationError });
    }
    let { name, email, password } = req.body;
    const picObject = req.file;
    console.log(picObject.path);
    const isEmptyObject = (value) => {
      // Convert value to object
      const obj = Object(value);

      // Check if the object has any own properties
      return Object.keys(obj).length === 0;
    };
    name = name.replace(/\s+/g, "");
    password = password.replace(/\s+/g, "");
    //  Handling if Email is missing or password and name is of shorter length
    if (
      name.length < 3 ||
      password.length < 5 ||
      name.length > 16 ||
      !email ||
      isEmptyObject(picObject)
    ) {
      fs.unlinkSync(picObject.path);
      return res.status(400).json({
        success,
        msg: "Fields incomplete or not having proper length",
      });
    }

    //  Handling if Email is invalid
    if (!validator.isEmail(email)) {
      fs.unlinkSync(picObject.path);
      return res.status(400).json({ success, msg: "Invalid Email" });
    }

    //  Handling if Email already exists
    let user = await User.findOne({
      $or: [{ name }, { email }],
    });
    if (user) {
      fs.unlinkSync(picObject.path);
      //  Checking if a user with same email already exists or not
      return res
        .status(409)
        .json({ success, msg: "Email or Username Already Exists" });
    }

    //  Saving new user

    const cloud_pic = await uploadOnCloud(picObject.path);
    if (!cloud_pic) {
      return res
        .status(400)
        .json({ success, msg: "Something went wrong while registering user" });
    }
    console.log(cloud_pic.url);
    //  Creating new user
    let newUser = await User.create({
      name,
      email,
      password,
      pic: cloud_pic.url,
    });
    //  Generating authentication token
    const token = await newUser.generateAuthToken();
    console.log(token);

    res.status(201).json({ success: true, token, msg: "Signup Successful" });
  } catch (err) {
    console.log(err);
    //  handlng other errors
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in auth route" });
  }
});

//  Route For verifying a user(Login)

router.post("/login", async (req, res) => {
  const success = false;
  try {
    let { email, password } = req.body;
    password = password.replace(/\s+/g, "");
    if (!email || !password) {
      return res.status(400).json({ success, msg: "Incomplete fields" });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success, msg: "Invalid Email" });
    }
    let userData = await User.findOne({ email });
    if (!userData) {
      return res
        .status(401)
        .json({ success, msg: "Please try to login with correct credentials" });
    }
    const pass_compare = await bcrypt.compare(password, userData.password);
    if (!pass_compare) {
      return res.status(401).json({
        success,
        msg: "Please try to login with correct credentials",
      });
    }

    const token = await userData.generateAuthToken();
    console.log(token);

    res.status(200).json({ success: true, token, msg: "Login Successful" });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ success, msg: "Internal Server Error in auth route" });
  }
});

//  Route To Find User
router.get("/findUser", autherization, async (req, res) => {
  if (req.query.username !== "") {
    let user = await User.findById(req.userId);

    let keyword = req.query.username
      ? {
          $and: [
            { name: { $regex: req.query.username, $options: "i" } },
            { name: { $ne: user.name } },
          ],
        }
      : {};
    // console.log(keyword);
    let users = await User.find(keyword).select("name pic");
    // console.log(users);
    res.status(200).json({
      success: true,
      msg: "Got All Users",
      key: req.query.username,
      users,
    });
  } else {
    let users = [];

    res.status(200).json({
      success: true,
      msg: "No UserName Given",
      key: req.query.username,
      users,
    });
  }
});

export default router;
