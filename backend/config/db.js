/**
 * Database configuration — establishes the MongoDB connection used by all models.
 * The app cannot operate without the database, so a failed connection exits the process.
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // MONGODB_URI is loaded from environment variables (see .env)
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // Exit so the process manager / developer notices immediately instead of serving broken requests
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
