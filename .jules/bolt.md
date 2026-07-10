# Bolt's Performance Journal ⚡

This journal contains critical learnings about performance optimizations in the Archivr codebase.

## 2025-05-15 - N+1 Query Pattern in Project Listing
**Learning:** The project listing controller was fetching task statistics for each project in a loop, leading to N+1 database calls. In MongoDB, this can be significantly optimized using a single aggregation pipeline with `$match` and `$group`.
**Action:** Always prefer batching statistics/counts using aggregation pipelines when listing multiple entities.
