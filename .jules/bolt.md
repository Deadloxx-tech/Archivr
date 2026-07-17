## 2025-02-14 - Batch Aggregate Task Counts
**Learning:** Found an N+1 query performance bottleneck in `getProjects` controller where task statistics are aggregated individually for each project in a loop.
**Action:** Replaced the loop-based Task aggregation queries with a single aggregation pipeline using `$in` to match all project IDs and grouped by `projectId` and `status`. Mapped results in O(N) using a JavaScript hash map.
