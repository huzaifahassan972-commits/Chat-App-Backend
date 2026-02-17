import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();
const autherization = async (req, res, next) => {
  try {
    const token = req.header("auth-token");
    if (!token) {
      return res
        .status(401)
        .json({ auth: false, msg: "Autherization problem No Token" });
    }
    const verifyUser = await jwt.verify(token, process.env.JWT_SECRET_KEY);

    req.userId = verifyUser._id;
    next();
  } catch (error) {
    console.log(error);
    res
      .status(401)
      .json({ success: false, msg: "Autherization problem No Token 2" });
  }
};
export default autherization;
