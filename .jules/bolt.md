## 2025-05-14 - [Bulk Aggregation to solve N+1 in Project Listings]
**Learning:** Listing controllers often fetch stats for each item in a loop (N+1 query pattern). Using a single `$match: { $in: [...] }` aggregation is much more efficient than multiple small queries.
**Action:** Always prefer bulk aggregation or `$in` queries when calculating stats for a list of items.
