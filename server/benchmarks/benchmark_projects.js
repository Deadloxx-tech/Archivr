import mongoose from 'mongoose';

async function runMockBenchmark() {
  const numProjects = 20;
  const dbDelay = 50; // ms per query
  const poolSize = 10;

  console.log(`Simulating ${numProjects} projects with ${dbDelay}ms DB latency and pool size ${poolSize}`);

  // N+1 simulation with limited concurrency
  const startNPlus1 = Date.now();
  let activeQueries = 0;
  let queryQueue = [];

  const runQuery = () => new Promise(resolve => {
    const execute = async () => {
      activeQueries++;
      await new Promise(r => setTimeout(r, dbDelay));
      activeQueries--;
      if (queryQueue.length > 0) {
        queryQueue.shift()();
      }
      resolve();
    };

    if (activeQueries < poolSize) {
      execute();
    } else {
      queryQueue.push(execute);
    }
  });

  await Promise.all(Array(numProjects).fill(0).map(() => runQuery()));
  const endNPlus1 = Date.now();
  console.log(`Simulated N+1 Execution time: ${endNPlus1 - startNPlus1}ms`);

  // Batch simulation (1 query)
  const startBatch = Date.now();
  await new Promise(r => setTimeout(r, dbDelay));
  const endBatch = Date.now();
  console.log(`Simulated Batch Execution time: ${endBatch - startBatch}ms`);

  const improvement = ((endNPlus1 - startNPlus1) - (endBatch - startBatch)) / (endNPlus1 - startNPlus1) * 100;
  console.log(`Expected improvement: ${improvement.toFixed(2)}%`);
}

runMockBenchmark();
