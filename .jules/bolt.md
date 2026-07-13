## 2026-07-13 - Batching Aggregations to Solve N+1
**Learning:** Performing database aggregations inside a loop (N+1 pattern) significantly degrades performance as the number of items (e.g., projects) increases. Each query adds round-trip latency and connection overhead.
**Action:** Use a single aggregation with `$match: { field: { $in: [ids] } }` and `$group` to fetch stats for all items in one database call. Map the results back to the original items in memory.
