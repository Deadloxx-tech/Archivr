# Bolt's Journal - Critical Performance Learnings

## 2026-07-19 - Batch Aggregation and Connection Pool Simulations
**Learning:** In highly parallel asynchronous JS workloads (e.g., using Promise.all), the N+1 query pattern causes an explosion of concurrent database operations. While simple mock benchmarks with un-throttled promises might mask this under infinite concurrency, a real-world database connection pool (often default size of 5) serializes these operations, causing severe query queuing delays.
**Action:** Always replace `Promise.all` + `.findOne()` or `.aggregate()` loops with a single MongoDB `$match` with `$in` aggregation pipeline. Group the findings, populate reference schemas using explicit model injection if nested, and map them back to the original document list using an in-memory O(1) hash map lookup.
