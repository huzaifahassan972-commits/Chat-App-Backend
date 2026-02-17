import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
const mongourl = process.env.MONGO_URL;
async function connectDB() {
  await mongoose.connect(mongourl);
  try {
    console.log("Connected to mongodb successfully");
  } catch (error) {
    console.log("Error in connectDb");
  }
}
export default connectDB;
