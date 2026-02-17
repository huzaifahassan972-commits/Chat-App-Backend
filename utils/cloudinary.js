// Connecting Dotenv
import dotenv from "dotenv";
dotenv.config();

import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

// Configuration
cloudinary.config({
  cloud_name: "diqx1nsgr",
  api_key: "879317872579848",
  api_secret: process.env.CLOUD_SECRET_KEY, // Click 'View Credentials' below to copy your API secret
});

// Function to Upload on Cload

export const uploadOnCloud = async (filePath) => {
  try {
    if (!filePath) {
      return null;
    }
    // Upload an image
    const uploadResult = await cloudinary.uploader.upload(filePath, {
      resource_type: "image",
    });
    if (uploadResult.url) {
      console.log(uploadResult);
      fs.unlinkSync(filePath);
      return uploadResult;
    }
  } catch (error) {
    fs.unlinkSync(filePath);
    return null;
  }
};
