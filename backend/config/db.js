import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    // Don't kill the process on Vercel serverless — let the request return an error instead.
    if (!process.env.VERCEL) process.exit(1);
    throw error;
  }
};

export default connectDB;
