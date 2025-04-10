import { RedisClientType } from 'redis';
import { getRedisClient } from '../config/redis_connection';

// Redis Stream Entry
export interface RedisStreamEntry {
  [field: string]: string;
}

// Add data to a Redis Stream
export const addToStream = async (key: string, data: RedisStreamEntry): Promise<string> => {
  const client: RedisClientType = getRedisClient();
  try {
    const entryId = await client.xAdd(key, '*', data);
    console.log(`Added to stream ${key} with entry ID: ${entryId}`);
    return entryId;
  } catch (err) {
    console.error('Error adding to stream:', err);
    throw err;
  }
};

// Read data from a Redis Stream
export const readFromStream = async (key: string, lastId = '0'): Promise<Array<{ id: string; data: Record<string, string> }>> => {
  const client: RedisClientType = getRedisClient();
  try {
    const entries: any = await client.xRead([{ key, id: lastId }], { BLOCK: 5000 });

    console.log("Redis Model Data :", entries[0].messages);
    return entries[0];
  } catch (err) {
    console.error('Error reading from stream:', err);
    throw err;
  }
};


// Delete a Redis Stream
export const deleteStream = async (key: string): Promise<number> => {
  const client: RedisClientType = getRedisClient();
  try {
    const result = await client.del(key);
    console.log(`Deleted stream ${key}:`, result);
    return result;
  } catch (err) {
    console.error('Error deleting stream:', err);
    throw err;
  }
};

// Set key-value in Redis
export const setKey = async (key: string, value: any, expirationInSeconds?: number): Promise<void> => {
  const client: RedisClientType = getRedisClient();
  try {
    await client.set(key, JSON.stringify(value));
    if (expirationInSeconds) {
      await client.expire(key, expirationInSeconds);
    }
    console.log(`Set key ${key} in Redis`);
  } catch (err) {
    console.error('Error setting key in Redis:', err);
    throw err;
  }
};

// Get key-value from Redis
export const getKey = async (key: string): Promise<any | null> => {
  const client: RedisClientType = getRedisClient();
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    console.error('Error getting key from Redis:', err);
    throw err;
  }
};

// Delete key from Redis
export const deleteKey = async (key: string): Promise<number> => {
  const client: RedisClientType = getRedisClient();
  try {
    const result = await client.del(key);
    console.log(`Deleted key ${key} from Redis`);
    return result;
  } catch (err) {
    console.error('Error deleting key from Redis:', err);
    throw err;
  }
};
