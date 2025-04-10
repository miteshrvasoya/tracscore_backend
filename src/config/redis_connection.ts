import { createClient, RedisClientType } from 'redis';

let client: RedisClientType;

// Initialize Redis client
export const initializeRedis = async (): Promise<RedisClientType> => {
  client = createClient({
    socket: {
      host: 'localhost', // Adjust if Redis runs on a different host
      port: 6379,        // Default Redis port
    },
  });

  try {
    await client.connect();
    console.log('Connected to Redis successfully');
  } catch (err) {
    console.error('Redis connection error:', err);
    throw err;
  }

  client.on('error', (err) => {
    console.error('Redis error:', err);
  });

  return client;
};

// Get the Redis client
export const getRedisClient = (): RedisClientType => {
  if (!client) {
    throw new Error('Redis client is not initialized. Call initializeRedis first.');
  }
  return client;
};
