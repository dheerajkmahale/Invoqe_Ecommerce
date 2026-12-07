const mongoose = require('mongoose');

/**
 * Connect to MongoDB with robust error handling and event logging
 */
const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/invoqe_ecommerce';

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      family: 4, // Force IPv4 so Atlas 0.0.0.0/0 IPv4 allowlists work reliably on dual-stack Node
    });

    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host} / database: ${conn.connection.name}`);

    // Monitor connection events
    mongoose.connection.on('error', (err) => {
      console.error(`[MongoDB Connection Error]: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Connection lost. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] Connection re-established.');
    });

    return conn;
  } catch (error) {
    console.error(`[MongoDB Error] Failed to connect: ${error.message}`);
    console.error('Check your MONGODB_URI in server/.env or ensure MongoDB server is running.');
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

/**
 * Graceful database disconnect on server termination
 */
const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('[MongoDB] Connection closed through app termination.');
  } catch (err) {
    console.error(`[MongoDB Disconnect Error]: ${err.message}`);
  }
};

process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDB();
  process.exit(0);
});

module.exports = { connectDB, disconnectDB };

