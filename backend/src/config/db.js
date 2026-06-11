import mongoose from 'mongoose';

let memoryServer;

export async function connectDB() {
  let uri = process.env.MONGO_URI;

  if (!uri) {
    if (process.env.USE_MEMORY_DB !== 'true') {
      throw new Error('MONGO_URI is required');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('Using in-memory MongoDB for development');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

export async function stopMemoryDB() {
  if (memoryServer) {
    await mongoose.disconnect();
    await memoryServer.stop();
  }
}
