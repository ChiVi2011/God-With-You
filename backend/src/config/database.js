const mongoose = require("mongoose");

/**
 * Kết nối MongoDB Atlas
 */
async function connectDB() {
  const mongoUrl = process.env.MONGO_URL;

  if (!mongoUrl) {
    throw new Error("Missing MONGO_URL in .env");
  }

  if (mongoUrl.includes("<db_password>")) {
    throw new Error("Please configure your MongoDB password");
  }

  // Theo dõi trạng thái kết nối
  mongoose.connection.on("connected", () => {
    console.log("MongoDB connected successfully");
  });

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB error:", error.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  try {
    await mongoose.connect(mongoUrl, {
      dbName: "god_with_you",
      serverSelectionTimeoutMS: 10000,
    });

    console.log("Database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);

    return mongoose.connection;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
}

module.exports = connectDB;
