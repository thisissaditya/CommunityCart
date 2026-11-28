import mongoose from 'mongoose';

let listenersAttached = false;

export const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/communitycart';
  const isLocal = mongoURI.includes('127.0.0.1') || mongoURI.includes('localhost');

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Connection lost. Falling back to resilient in-memory store until reconnected.');
    });
    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] Reconnected.');
    });
  }

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: isLocal ? 2000 : 5000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
    setTimeout(checkAtlasLimits, 3000);
    return true;
  } catch (error) {
    console.warn(`[MongoDB] Local/Cloud MongoDB not connected (${error.message}).`);
    console.log('[MongoDB Fallback] Active with resilient in-memory store.');
    return false;
  }
};

export const getDBStatus = () => mongoose.connection.readyState === 1;

export const checkAtlasLimits = async () => {
  if (!getDBStatus() || !mongoose.connection.db) return;
  try {
    const stats = await mongoose.connection.db.stats();
    const dataSizeMB = (stats.dataSize || 0) / (1024 * 1024);
    const storageSizeMB = (stats.storageSize || 0) / (1024 * 1024);
    const actualSizeMB = Math.max(dataSizeMB, storageSizeMB);

    // Free Tier Limit is 512MB. Alert when above 450MB.
    if (actualSizeMB > 450) {
      console.log('\n====================================================');
      console.log('⚠️  ATLAS STORAGE ALERT: Free Tier Limits Approaching!');
      console.log(`⚠️  Current Estimated Size: ${actualSizeMB.toFixed(2)} MB / 512 MB`);
      console.log('====================================================\n');
    }
  } catch (err) {
    console.error('Failed to fetch Atlas DB stats:', err.message);
  }
};
