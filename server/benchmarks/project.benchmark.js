/**
 * Benchmark & Verification Script: Project Statistics Batched Aggregation
 * This script verifies that the batched task counts aggregation is correct
 * and compares query counts against the N+1 nested aggregation pattern.
 */

const mockObjectId = (str) => ({
  toString: () => str,
  equals: (other) => other && other.toString() === str
});

// Seed data
const projectIds = [
  mockObjectId('60d5ec49f323c21a1c841111'),
  mockObjectId('60d5ec49f323c21a1c842222'),
  mockObjectId('60d5ec49f323c21a1c843333'),
  mockObjectId('60d5ec49f323c21a1c844444'),
  mockObjectId('60d5ec49f323c21a1c845555')
];

const mockTasks = [
  { projectId: projectIds[0], status: 'todo' },
  { projectId: projectIds[0], status: 'in_progress' },
  { projectId: projectIds[0], status: 'completed' },
  { projectId: projectIds[1], status: 'todo' },
  { projectId: projectIds[1], status: 'completed' },
  { projectId: projectIds[1], status: 'completed' },
  { projectId: projectIds[2], status: 'in_review' },
  { projectId: projectIds[3], status: 'in_progress' },
  { projectId: projectIds[3], status: 'in_progress' },
  { projectId: projectIds[4], status: 'todo' },
];

const mockProjects = projectIds.map((id, index) => ({
  _id: id,
  name: `Project ${index + 1}`,
  toObject() { return { _id: this._id, name: this.name }; }
}));

// Define simulated DB latency per query (in milliseconds)
const DB_LATENCY_MS = 50;

// Old implementation (N+1 query pattern)
async function getProjectsWithStatsOld(projects) {
  let queryCount = 0;
  let simulatedTime = 0;

  // Each project triggers one separate Task.aggregate
  const projectsWithStats = await Promise.all(
    projects.map(async (project) => {
      queryCount++;
      simulatedTime += DB_LATENCY_MS; // queries in parallel, but connections might queue.

      // Filter taskCounts for the specific project
      const projectTasks = mockTasks.filter(t => t.projectId.toString() === project._id.toString());
      const statusMap = {};
      projectTasks.forEach(t => {
        statusMap[t.status] = (statusMap[t.status] || 0) + 1;
      });
      const taskCounts = Object.keys(statusMap).map(status => ({
        _id: status,
        count: statusMap[status]
      }));

      const stats = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
      taskCounts.forEach((tc) => {
        stats[tc._id] = tc.count;
        stats.total += tc.count;
      });
      stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
      return { ...project.toObject(), stats };
    })
  );

  return { data: projectsWithStats, queryCount, simulatedWorkloadMs: queryCount * DB_LATENCY_MS };
}

// New implementation (Optimized batched query pattern)
async function getProjectsWithStatsNew(projects) {
  let queryCount = 0;
  let simulatedTime = 0;

  const currentProjectIds = projects.map((p) => p._id);

  // Single aggregation query
  queryCount++;
  simulatedTime += DB_LATENCY_MS;

  // Group by projectId and status
  const groupedTasks = {};
  mockTasks.forEach(task => {
    const pIdStr = task.projectId.toString();
    if (currentProjectIds.some(id => id.toString() === pIdStr)) {
      const key = `${pIdStr}:${task.status}`;
      groupedTasks[key] = (groupedTasks[key] || 0) + 1;
    }
  });

  const taskCounts = Object.keys(groupedTasks).map(key => {
    const [projectId, status] = key.split(':');
    return {
      _id: { projectId, status },
      count: groupedTasks[key]
    };
  });

  // Map aggregated stats to projects in-memory
  const statsMap = {};
  currentProjectIds.forEach((id) => {
    statsMap[id.toString()] = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
  });

  taskCounts.forEach((tc) => {
    if (tc._id && tc._id.projectId) {
      const pIdStr = tc._id.projectId.toString();
      const status = tc._id.status;
      const count = tc.count;
      if (statsMap[pIdStr]) {
        statsMap[pIdStr][status] = count;
        statsMap[pIdStr].total += count;
      }
    }
  });

  const projectsWithStats = projects.map((project) => {
    const stats = statsMap[project._id.toString()] || { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
    stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    return { ...project.toObject(), stats };
  });

  return { data: projectsWithStats, queryCount, simulatedWorkloadMs: DB_LATENCY_MS };
}

// Execution and verification
async function run() {
  console.log('⚡ Starting Bolt Verification and Benchmark Suite ⚡\n');

  console.log('Executing Old Implementation...');
  const oldResult = await getProjectsWithStatsOld(mockProjects);

  console.log('Executing New (Optimized) Implementation...');
  const newResult = await getProjectsWithStatsNew(mockProjects);

  // Verification
  console.log('\n--- VERIFICATION CHECK ---');
  let valid = true;
  for (let i = 0; i < mockProjects.length; i++) {
    const pIdStr = mockProjects[i]._id.toString();
    const oldStats = oldResult.data[i].stats;
    const newStats = newResult.data[i].stats;

    const matches = JSON.stringify(oldStats) === JSON.stringify(newStats);
    console.log(`Project [${pIdStr}]: stats match? ${matches ? '✅ Yes' : '❌ No'}`);
    if (!matches) {
      console.log('  Old:', oldStats);
      console.log('  New:', newStats);
      valid = false;
    }
  }

  if (valid) {
    console.log('\n🎉 Verification SUCCESS: Outputs match exactly!');
  } else {
    console.log('\n❌ Verification FAILED: Outputs differ!');
    process.exit(1);
  }

  // Performance stats
  console.log('\n--- PERFORMANCE STATISTICS (N = ' + mockProjects.length + ' projects) ---');
  console.log(`Old N+1 query count:     ${oldResult.queryCount}`);
  console.log(`New batched query count: ${newResult.queryCount}`);
  console.log(`Query reduction:         ${((oldResult.queryCount - newResult.queryCount) / oldResult.queryCount * 100).toFixed(1)}%`);
  console.log(`Simulated DB workload:   Old: ${oldResult.simulatedWorkloadMs}ms | New: ${newResult.simulatedWorkloadMs}ms`);
  console.log(`Workload reduction:      ${((oldResult.simulatedWorkloadMs - newResult.simulatedWorkloadMs) / oldResult.simulatedWorkloadMs * 100).toFixed(1)}%`);
}

run().catch(console.error);
