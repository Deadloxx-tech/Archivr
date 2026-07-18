# Bolt's Journal

## 2026-07-18 - [Batched aggregation for project task stats]
**Learning:** In project listing controllers, executing a MongoDB aggregation pipeline in a loop (`Promise.all` over projects) to fetch task stats for each project creates an N+1 query pattern. This pattern significantly degrades performance as the number of projects scales, since it results in N aggregation queries instead of one. Replacing the loop with a single batched aggregation pipeline using `$match: { projectId: { $in: projectIds } }` and grouping by both `projectId` and `status` reduces database roundtrips to 1 and improves response latency.
**Action:** Always fetch related statistics in a single batched query using aggregation and join patterns, then map them in-memory via a hash map lookup.
