import { performance } from 'perf_hooks';

// Simulate database query latency and connection pool
const SIMULATED_LATENCY_MS = 15; // 15ms per DB request
const DB_CONNECTION_POOL_SIZE = 5; // Real-world default/small pool limit

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class ConnectionPool {
  constructor(size) {
    this.size = size;
    this.active = 0;
    this.queue = [];
  }

  async acquire() {
    if (this.active < this.size) {
      this.active++;
      return;
    }
    return new Promise((resolve) => {
      this.queue.push(resolve);
    });
  }

  release() {
    this.active--;
    if (this.queue.length > 0) {
      this.active++;
      const next = this.queue.shift();
      next();
    }
  }

  async run(fn) {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}

// Mock Data
const channels = Array.from({ length: 15 }, (_, i) => ({
  _id: `channel_${i}`,
  name: `Channel ${i}`,
  toObject() {
    return { _id: this._id, name: this.name };
  }
}));

// Mock Database Queries simulating the N+1 pattern
async function runOldN1Method(pool) {
  const start = performance.now();
  let dbQueries = 0;

  // Simulate Channel.find
  await pool.run(async () => {
    dbQueries += 1;
    await delay(SIMULATED_LATENCY_MS);
  });

  const channelsWithMeta = await Promise.all(
    channels.map(async (channel) => {
      // For each channel, simulate findOne (1 query) and populate (1 query)
      await pool.run(async () => {
        dbQueries += 1;
        await delay(SIMULATED_LATENCY_MS);
      });
      await pool.run(async () => {
        dbQueries += 1;
        await delay(SIMULATED_LATENCY_MS);
      });

      return {
        ...channel.toObject(),
        lastMessage: {
          _id: `msg_${channel._id}`,
          content: 'Hello',
          senderId: { name: 'John Doe', avatar: '' }
        }
      };
    })
  );

  const duration = performance.now() - start;
  return { duration, dbQueries, resultsCount: channelsWithMeta.length };
}

// Mock Database Queries simulating the optimized batched aggregation pattern
async function runOptimizedBatchedMethod(pool) {
  const start = performance.now();
  let dbQueries = 0;

  // Simulate Channel.find
  await pool.run(async () => {
    dbQueries += 1;
    await delay(SIMULATED_LATENCY_MS);
  });

  // Batched Aggregation query (1 query)
  await pool.run(async () => {
    dbQueries += 1;
    await delay(SIMULATED_LATENCY_MS);
  });

  // Message.populate (1 query)
  await pool.run(async () => {
    dbQueries += 1;
    await delay(SIMULATED_LATENCY_MS);
  });

  // O(1) Map matching in-memory (no extra queries)
  const lastMessageMap = new Map();
  channels.forEach((c) => {
    lastMessageMap.set(c._id, {
      _id: `msg_${c._id}`,
      content: 'Hello',
      senderId: { name: 'John Doe', avatar: '' }
    });
  });

  const channelsWithMeta = channels.map((channel) => {
    const lastMessage = lastMessageMap.get(channel._id) || null;
    return { ...channel.toObject(), lastMessage };
  });

  const duration = performance.now() - start;
  return { duration, dbQueries, resultsCount: channelsWithMeta.length };
}

async function runBenchmark() {
  const oldPool = new ConnectionPool(DB_CONNECTION_POOL_SIZE);
  const newPool = new ConnectionPool(DB_CONNECTION_POOL_SIZE);

  console.log('=========================================');
  console.log('⚡ BOLT BENCHMARK: getChannels N+1 vs Batched Aggregation');
  console.log(`Simulated Latency: ${SIMULATED_LATENCY_MS}ms per DB roundtrip`);
  console.log(`Database Connection Pool Size: ${DB_CONNECTION_POOL_SIZE}`);
  console.log(`Number of Channels: ${channels.length}`);
  console.log('=========================================\n');

  console.log('Running N+1 Query Simulation...');
  const oldResult = await runOldN1Method(oldPool);
  console.log(`[N+1] Time taken: ${oldResult.duration.toFixed(2)}ms`);
  console.log(`[N+1] DB Roundtrips: ${oldResult.dbQueries}`);
  console.log('');

  console.log('Running Batched Aggregation Simulation...');
  const newResult = await runOptimizedBatchedMethod(newPool);
  console.log(`[Optimized] Time taken: ${newResult.duration.toFixed(2)}ms`);
  console.log(`[Optimized] DB Roundtrips: ${newResult.dbQueries}`);
  console.log('');

  const speedup = (oldResult.duration / newResult.duration).toFixed(1);
  const roundtripReduc = oldResult.dbQueries - newResult.dbQueries;

  console.log('=========================================');
  console.log('📊 SUMMARY OF PERFORMANCE IMPACT:');
  console.log(`🚀 Speedup Factor: ~${speedup}x FASTER!`);
  console.log(`📉 Database Round-trip Reduction: -${roundtripReduc} queries (${((roundtripReduc / oldResult.dbQueries) * 100).toFixed(1)}% reduction)`);
  console.log('=========================================');
}

runBenchmark();
