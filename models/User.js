import mongoose from "mongoose";
import validator from "validator";
import dotenv from "dotenv";
dotenv.config();
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      minLength: 3,
      maxLength: 16,
      trim: true,
    },
    email: {
      type: String,
      trim: true,

      required: true,
      unique: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error("Invalid Email");
        }
      },
    },
    password: {
      type: String,
      required: true,
      minLength: 5,
      trim: true,
    },
    pic: {
      type: String,
      default: "default.png",
    },
  },
  { timestamps: true }
);

// Generating Authentication token
userSchema.methods.generateAuthToken = async function () {
  try {
    const token = jwt.sign(
      { _id: this._id.toString() },
      process.env.JWT_SECRET_KEY
    );
    await this.save();
    return token;
  } catch (error) {
    console.log("error in generating jwt token");
  }
};
//  Middleware for converting password into hash
userSchema.pre("save", async function (next) {
  try {
    if (this.isModified("password")) {
      const hashedPassword = await bcrypt.hash(this.password, 12); // 10 is the saltRounds
      this.password = hashedPassword;
    }
    next();
  } catch (error) {
    next(error);
  }
});
const User = new mongoose.model("User", userSchema);
export { User };
