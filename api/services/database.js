const mongoose = require("mongoose");

let connectionPromise = null;

async function db() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10
    }).then(connection => connection).catch(error => {
      connectionPromise = null;
      throw error;
    });
  }

  return connectionPromise;
}

module.exports = { db };
