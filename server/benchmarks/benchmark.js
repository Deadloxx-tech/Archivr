import { performance } from 'perf_hooks';

// --- CONFIGURATION ---
const LATENCY_MS = 15;        // Simulated DB roundtrip latency (15ms)
const POOL_SIZE = 5;          // Connection pool size limit

// --- CONCURRENT CONNECTION POOL SIMULATION ---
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
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      next();
    } else {
      this.active--;
    }
  }

  // Wraps a database call to enforce connection pool size and latency
  async runWithPool(fn) {
    await this.acquire();
    try {
      await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
      return await fn();
    } finally {
      this.release();
    }
  }
}

// --- MOCK DATABASE SYSTEM ---
class MockDatabase {
  constructor() {
    this.pool = new ConnectionPool(POOL_SIZE);
    this.queryCount = 0;

    // Seed mock data
    this.channels = Array.from({ length: 15 }, (_, i) => ({
      _id: `channel_${i + 1}`,
      name: `channel-${i + 1}`,
      type: 'public',
      toObject() { return { _id: this._id, name: this.name, type: this.type }; }
    }));

    this.messages = this.channels.map((c, i) => ({
      _id: `msg_${i + 1}`,
      channelId: c._id,
      content: `Hello in ${c.name}!`,
      senderId: `user_${(i % 3) + 1}`,
      createdAt: new Date(Date.now() - i * 60000)
    }));

    this.projects = Array.from({ length: 12 }, (_, i) => ({
      _id: `project_${i + 1}`,
      name: `Project ${i + 1}`,
      toObject() { return { _id: this._id, name: this.name }; }
    }));

    this.tasks = [];
    const statuses = ['todo', 'in_progress', 'in_review', 'completed'];
    this.projects.forEach((p, pIdx) => {
      // Each project has varying number of tasks
      const numTasks = 5 + (pIdx % 5);
      for (let t = 0; t < numTasks; t++) {
        this.tasks.push({
          _id: `task_${pIdx}_${t}`,
          projectId: p._id,
          status: statuses[(pIdx + t) % statuses.length],
        });
      }
    });

    this.users = {
      'user_1': { name: 'Alice', avatar: 'alice.png' },
      'user_2': { name: 'Bob', avatar: 'bob.png' },
      'user_3': { name: 'Charlie', avatar: 'charlie.png' },
    };
  }

  resetCounter() {
    this.queryCount = 0;
  }

  // Simulated Message.findOne
  async messageFindOne(query) {
    this.queryCount++;
    return this.pool.runWithPool(() => {
      const filtered = this.messages.filter(m => m.channelId === query.channelId);
      // sort by createdAt desc
      filtered.sort((a, b) => b.createdAt - a.createdAt);
      return filtered[0] ? { ...filtered[0] } : null;
    });
  }

  // Simulated Message.aggregate
  async messageAggregate(pipeline) {
    this.queryCount++;
    return this.pool.runWithPool(() => {
      // We expect the optimized pipeline
      const matchStage = pipeline.find(s => s.$match);
      const groupStage = pipeline.find(s => s.$group);

      let data = [...this.messages];
      if (matchStage) {
        const allowedIds = matchStage.$match.channelId.$in;
        data = data.filter(m => allowedIds.includes(m.channelId));
      }

      // Sort and group
      const groups = {};
      data.forEach(msg => {
        if (!groups[msg.channelId]) {
          groups[msg.channelId] = [];
        }
        groups[msg.channelId].push(msg);
      });

      const results = [];
      for (const channelId in groups) {
        // Sort channel messages by createdAt desc
        groups[channelId].sort((a, b) => b.createdAt - a.createdAt);
        results.push({
          _id: channelId,
          lastMessage: { ...groups[channelId][0] }
        });
      }
      return results;
    });
  }

  // Simulated Message.populate
  async messagePopulate(docs, options) {
    this.queryCount++;
    return this.pool.runWithPool(() => {
      return docs.map(doc => {
        const d = JSON.parse(JSON.stringify(doc));
        if (d.lastMessage && d.lastMessage.senderId) {
          d.lastMessage.senderId = this.users[d.lastMessage.senderId] || { name: 'Unknown' };
        }
        return d;
      });
    });
  }

  // Simulated Task.aggregate (per project or batched)
  async taskAggregate(pipeline) {
    this.queryCount++;
    return this.pool.runWithPool(() => {
      const matchStage = pipeline.find(s => s.$match);
      const groupStage = pipeline.find(s => s.$group);

      let data = [...this.tasks];
      if (matchStage) {
        if (matchStage.$match.projectId && matchStage.$match.projectId.$in) {
          const allowedIds = matchStage.$match.projectId.$in;
          data = data.filter(t => allowedIds.includes(t.projectId));
        } else if (matchStage.$match.projectId) {
          data = data.filter(t => t.projectId === matchStage.$match.projectId);
        }
      }

      // Check grouping format
      if (groupStage) {
        const group_id = groupStage.$group._id;
        if (typeof group_id === 'object' && group_id.projectId) {
          // Batched: { projectId: '$projectId', status: '$status' }
          const counts = {};
          data.forEach(task => {
            const key = `${task.projectId}#${task.status}`;
            counts[key] = (counts[key] || 0) + 1;
          });
          return Object.keys(counts).map(key => {
            const [projectId, status] = key.split('#');
            return {
              _id: { projectId, status },
              count: counts[key]
            };
          });
        } else {
          // Single: '$status'
          const counts = {};
          data.forEach(task => {
            counts[task.status] = (counts[task.status] || 0) + 1;
          });
          return Object.keys(counts).map(status => ({
            _id: status,
            count: counts[status]
          }));
        }
      }
      return [];
    });
  }
}

// --- CONTROLLERS IMPLEMENTATION ---

// 1. Channel Controllers (N1 vs Optimized)
async function getChannels_N1(db) {
  const channels = db.channels;

  const channelsWithMeta = await Promise.all(
    channels.map(async (channel) => {
      const lastMessage = await db.messageFindOne({ channelId: channel._id });
      // Single populate simulation
      if (lastMessage) {
        lastMessage.senderId = db.users[lastMessage.senderId] || null;
      }
      return { ...channel.toObject(), lastMessage };
    })
  );
  return channelsWithMeta;
}

async function getChannels_Optimized(db) {
  const channels = db.channels;
  const channelIds = channels.map((c) => c._id);

  const latestMessages = await db.messageAggregate([
    { $match: { channelId: { $in: channelIds } } },
    { $sort: { channelId: 1, createdAt: -1 } },
    {
      $group: {
        _id: '$channelId',
        lastMessage: { $first: '$$ROOT' },
      },
    },
  ]);

  const populatedMessages = await db.messagePopulate(latestMessages, {
    path: 'lastMessage.senderId',
    select: 'name avatar',
    model: 'User',
  });

  const messageMap = {};
  populatedMessages.forEach((item) => {
    if (item._id && item.lastMessage) {
      messageMap[item._id] = item.lastMessage;
    }
  });

  const channelsWithMeta = channels.map((channel) => {
    const lastMessage = messageMap[channel._id] || null;
    return { ...channel.toObject(), lastMessage };
  });

  return channelsWithMeta;
}

// 2. Project Controllers (N1 vs Optimized)
async function getProjects_N1(db) {
  const projects = db.projects;

  const projectsWithStats = await Promise.all(
    projects.map(async (project) => {
      const taskCounts = await db.taskAggregate([
        { $match: { projectId: project._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]);
      const stats = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
      taskCounts.forEach((tc) => {
        stats[tc._id] = tc.count;
        stats.total += tc.count;
      });
      stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
      return { ...project.toObject(), stats };
    })
  );
  return projectsWithStats;
}

async function getProjects_Optimized(db) {
  const projects = db.projects;
  const projectIds = projects.map((p) => p._id);

  const taskCounts = await db.taskAggregate([
    { $match: { projectId: { $in: projectIds } } },
    { $group: { _id: { projectId: '$projectId', status: '$status' }, count: { $sum: 1 } } },
  ]);

  const statsMap = {};
  projects.forEach((p) => {
    statsMap[p._id] = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
  });

  taskCounts.forEach((tc) => {
    if (tc._id && tc._id.projectId) {
      const pId = tc._id.projectId;
      const status = tc._id.status;
      const count = tc.count;
      if (statsMap[pId]) {
        statsMap[pId][status] = count;
        statsMap[pId].total += count;
      }
    }
  });

  const projectsWithStats = projects.map((project) => {
    const stats = statsMap[project._id] || { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
    stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    return { ...project.toObject(), stats };
  });

  return projectsWithStats;
}

// --- RUNNING BENCHMARKS ---
async function runBenchmarks() {
  const db = new MockDatabase();
  console.log("=========================================");
  console.log("⚡ ARCHIVR PERFORMANCE BENCHMARK SUITE ⚡");
  console.log(`- Connection Pool Size: ${POOL_SIZE}`);
  console.log(`- Simulated Latency per DB Trip: ${LATENCY_MS}ms`);
  console.log("=========================================\n");

  // 1. CHANNELS BENCHMARK
  console.log("--- RUNNING CHANNELS (getChannels) BENCHMARK ---");

  // N1 Version
  db.resetCounter();
  let start = performance.now();
  const channelsN1 = await getChannels_N1(db);
  let durationN1 = performance.now() - start;
  const roundtripsN1 = db.queryCount;
  console.log(`[N1 Version]        Duration: ${durationN1.toFixed(1)}ms | DB Roundtrips: ${roundtripsN1}`);

  // Optimized Version
  db.resetCounter();
  start = performance.now();
  const channelsOpt = await getChannels_Optimized(db);
  let durationOpt = performance.now() - start;
  const roundtripsOpt = db.queryCount;
  console.log(`[Optimized Version] Duration: ${durationOpt.toFixed(1)}ms  | DB Roundtrips: ${roundtripsOpt}`);

  // Validation check
  const channelsMatch = JSON.stringify(channelsN1) === JSON.stringify(channelsOpt);
  console.log(`[Correctness Verification]: ${channelsMatch ? "✅ PASSED" : "❌ FAILED (Mismatch in output!)"}`);
  console.log(`⚡ Speed improvement: ${((durationN1 - durationOpt) / durationN1 * 100).toFixed(1)}% faster!`);
  console.log(`⚡ Query reduction: ${roundtripsN1} -> ${roundtripsOpt} (${((roundtripsN1 - roundtripsOpt) / roundtripsN1 * 100).toFixed(1)}% reduction)\n`);

  // 2. PROJECTS BENCHMARK
  console.log("--- RUNNING PROJECTS (getProjects) BENCHMARK ---");

  // N1 Version
  db.resetCounter();
  start = performance.now();
  const projectsN1 = await getProjects_N1(db);
  let durationProjectsN1 = performance.now() - start;
  const roundtripsProjN1 = db.queryCount;
  console.log(`[N1 Version]        Duration: ${durationProjectsN1.toFixed(1)}ms | DB Roundtrips: ${roundtripsProjN1}`);

  // Optimized Version
  db.resetCounter();
  start = performance.now();
  const projectsOpt = await getProjects_Optimized(db);
  let durationProjectsOpt = performance.now() - start;
  const roundtripsProjOpt = db.queryCount;
  console.log(`[Optimized Version] Duration: ${durationProjectsOpt.toFixed(1)}ms  | DB Roundtrips: ${roundtripsProjOpt}`);

  // Validation check
  const projectsMatch = JSON.stringify(projectsN1) === JSON.stringify(projectsOpt);
  console.log(`[Correctness Verification]: ${projectsMatch ? "✅ PASSED" : "❌ FAILED (Mismatch in output!)"}`);
  console.log(`⚡ Speed improvement: ${((durationProjectsN1 - durationProjectsOpt) / durationProjectsN1 * 100).toFixed(1)}% faster!`);
  console.log(`⚡ Query reduction: ${roundtripsProjN1} -> ${roundtripsProjOpt} (${((roundtripsProjN1 - roundtripsProjOpt) / roundtripsProjN1 * 100).toFixed(1)}% reduction)\n`);

  console.log("=========================================");
  console.log("🎉 BENCHMARK RUN COMPLETE! 🎉");
  console.log("=========================================");
}

runBenchmarks().catch(console.error);
