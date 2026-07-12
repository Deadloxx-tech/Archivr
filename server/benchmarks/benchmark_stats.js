
import mongoose from 'mongoose';

const numProjects = 50;
const tasksPerProject = 20;

// Mock data
const projects = Array.from({ length: numProjects }, (_, i) => ({
  _id: new mongoose.Types.ObjectId(),
  name: `Project ${i}`,
  toObject: function() { return { _id: this._id, name: this.name }; }
}));

const allTasks = [];
projects.forEach(project => {
  for (let i = 0; i < tasksPerProject; i++) {
    allTasks.push({
      projectId: project._id,
      status: ['todo', 'in_progress', 'in_review', 'completed'][Math.floor(Math.random() * 4)]
    });
  }
});

// Mock Aggregation for N+1 approach
async function mockAggregateNPlus1(projectId) {
  // Simulate DB roundtrip
  await new Promise(resolve => setTimeout(resolve, 10));
  const projectTasks = allTasks.filter(t => t.projectId.equals(projectId));
  const counts = projectTasks.reduce((acc, task) => {
    acc[task.status] = (acc[task.status] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).map(([_id, count]) => ({ _id, count }));
}

// Mock Aggregation for Batch approach
async function mockAggregateBatch(projectIds) {
  // Simulate single DB roundtrip
  await new Promise(resolve => setTimeout(resolve, 10));
  const projectTasks = allTasks.filter(t => projectIds.some(id => id.equals(t.projectId)));

  const grouped = {};
  projectTasks.forEach(task => {
    const pId = task.projectId.toString();
    if (!grouped[pId]) grouped[pId] = {};
    grouped[pId][task.status] = (grouped[pId][task.status] || 0) + 1;
  });

  const results = [];
  for (const pId in grouped) {
    for (const status in grouped[pId]) {
      results.push({
        _id: { projectId: new mongoose.Types.ObjectId(pId), status },
        count: grouped[pId][status]
      });
    }
  }
  return results;
}

// Helper to limit concurrency (simulating connection pool)
async function mapWithConcurrency(items, fn, concurrency) {
  const results = [];
  const batches = [];
  for (let i = 0; i < items.length; i += concurrency) {
    batches.push(items.slice(i, i + concurrency));
  }
  for (const batch of batches) {
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }
  return results;
}

async function runBenchmark() {
  console.log(`Benchmarking with ${numProjects} projects and ${tasksPerProject} tasks per project...`);
  console.log(`Simulating 10ms latency per database query with a connection pool limit of 5.\n`);

  // --- N+1 APPROACH (with limited concurrency to simulate real N+1 impact)
  console.time('N+1 Approach (Pool Limit 5)');
  const projectsWithStatsN1 = await mapWithConcurrency(projects, async (project) => {
    const taskCounts = await mockAggregateNPlus1(project._id);
    const stats = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
    taskCounts.forEach((tc) => {
      stats[tc._id] = tc.count;
      stats.total += tc.count;
    });
    stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    return { ...project.toObject(), stats };
  }, 5);
  console.timeEnd('N+1 Approach (Pool Limit 5)');

  // --- BATCH APPROACH ---
  console.time('Batch Approach');
  const projectIds = projects.map(p => p._id);
  const taskCountsBatch = await mockAggregateBatch(projectIds);

  const statsMap = {};
  taskCountsBatch.forEach(tc => {
    const pId = tc._id.projectId.toString();
    if (!statsMap[pId]) {
      statsMap[pId] = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
    }
    statsMap[pId][tc._id.status] = tc.count;
    statsMap[pId].total += tc.count;
  });

  const projectsWithStatsBatch = projects.map(project => {
    const stats = statsMap[project._id.toString()] || { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
    stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    return { ...project.toObject(), stats };
  });
  console.timeEnd('Batch Approach');

  // Verify
  const sampleIdx = 0;
  console.log('\nVerification (Project 0 stats):');
  console.log('N+1:', projectsWithStatsN1[sampleIdx].stats);
  console.log('Batch:', projectsWithStatsBatch[sampleIdx].stats);
  console.log('All stats match:', JSON.stringify(projectsWithStatsN1.map(p => p.stats)) === JSON.stringify(projectsWithStatsBatch.map(p => p.stats)));
}

runBenchmark().catch(console.error);
