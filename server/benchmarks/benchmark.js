/**
 * Benchmark Simulation: N+1 queries vs. Batch Aggregation
 * This script simulates database latency and connection pool limits
 * to quantify the performance gains of batch aggregation.
 */

// Connection Pool Configuration
const POOL_SIZE = 5;
const QUERY_LATENCY = 20; // 20ms simulated latency per DB roundtrip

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

  async executeQuery() {
    await this.acquire();
    await new Promise((resolve) => setTimeout(resolve, QUERY_LATENCY));
    this.release();
  }
}

// Simulated data
const NUM_PROJECTS = 20;
const NUM_CHANNELS = 20;

// Benchmark Runner
async function runBenchmark() {
  console.log('⚡ Starting Bolt\'s Performance Simulation Benchmark ⚡');
  console.log(`Pool Size: ${POOL_SIZE}, Simulated Latency: ${QUERY_LATENCY}ms\n`);

  // --- PROJECT STATS BENCHMARK ---
  console.log(`--- Project Stats Benchmark (N = ${NUM_PROJECTS} projects) ---`);

  // N+1 Scenario
  const poolN1 = new ConnectionPool(POOL_SIZE);
  let queriesN1 = 0;
  const startN1 = Date.now();

  // 1 query to find all projects
  await poolN1.executeQuery();
  queriesN1++;

  // N parallel queries to aggregate stats for each project
  await Promise.all(
    Array.from({ length: NUM_PROJECTS }).map(async () => {
      await poolN1.executeQuery();
      queriesN1++;
    })
  );
  const durationN1 = Date.now() - startN1;
  console.log(`Original (N+1) Approach:`);
  console.log(`  - DB Queries: ${queriesN1}`);
  console.log(`  - Simulated Duration: ${durationN1}ms`);

  // Optimized Scenario (Batch aggregation)
  const poolOpt = new ConnectionPool(POOL_SIZE);
  let queriesOpt = 0;
  const startOpt = Date.now();

  // 1 query to find all projects
  await poolOpt.executeQuery();
  queriesOpt++;

  // 1 batched aggregation query for all projects
  await poolOpt.executeQuery();
  queriesOpt++;

  const durationOpt = Date.now() - startOpt;
  console.log(`Optimized (Batch) Approach:`);
  console.log(`  - DB Queries: ${queriesOpt}`);
  console.log(`  - Simulated Duration: ${durationOpt}ms`);

  const projectSavings = ((durationN1 - durationOpt) / durationN1 * 100).toFixed(2);
  const projectQuerySavings = queriesN1 - queriesOpt;
  console.log(`🎯 Improvement: ${projectSavings}% faster | Saved ${projectQuerySavings} DB queries!\n`);


  // --- CHANNEL MESSAGES BENCHMARK ---
  console.log(`--- Channel Last Message Benchmark (N = ${NUM_CHANNELS} channels) ---`);

  // N+1 Scenario
  const poolChanN1 = new ConnectionPool(POOL_SIZE);
  let queriesChanN1 = 0;
  const startChanN1 = Date.now();

  // 1 query to find all channels
  await poolChanN1.executeQuery();
  queriesChanN1++;

  // N parallel queries to find last message for each channel (+populate sender)
  await Promise.all(
    Array.from({ length: NUM_CHANNELS }).map(async () => {
      // 1 findOne query for last message
      await poolChanN1.executeQuery();
      queriesChanN1++;
    })
  );
  const durationChanN1 = Date.now() - startChanN1;
  console.log(`Original (N+1) Approach:`);
  console.log(`  - DB Queries: ${queriesChanN1}`);
  console.log(`  - Simulated Duration: ${durationChanN1}ms`);

  // Optimized Scenario (Batch aggregation)
  const poolChanOpt = new ConnectionPool(POOL_SIZE);
  let queriesChanOpt = 0;
  const startChanOpt = Date.now();

  // 1 query to find all channels
  await poolChanOpt.executeQuery();
  queriesChanOpt++;

  // 1 aggregation query for last messages in all channels
  await poolChanOpt.executeQuery();
  queriesChanOpt++;

  // 1 batched population query for senderIds (which resolves in 1 DB query)
  await poolChanOpt.executeQuery();
  queriesChanOpt++;

  const durationChanOpt = Date.now() - startChanOpt;
  console.log(`Optimized (Batch) Approach:`);
  console.log(`  - DB Queries: ${queriesChanOpt}`);
  console.log(`  - Simulated Duration: ${durationChanOpt}ms`);

  const channelSavings = ((durationChanN1 - durationChanOpt) / durationChanN1 * 100).toFixed(2);
  const channelQuerySavings = queriesChanN1 - queriesChanOpt;
  console.log(`🎯 Improvement: ${channelSavings}% faster | Saved ${channelQuerySavings} DB queries!\n`);
}

runBenchmark();
