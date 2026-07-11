## 2025-05-15 - [N+1 Query in Project Listing]
**Learning:** The `getProjects` controller was fetching task statistics for each project in a loop using `Task.aggregate`, leading to N+1 database queries. This pattern significantly impacts performance as the number of projects grows.
**Action:** Use MongoDB's `$in` operator combined with `$group` by both `projectId` and `status` to fetch all necessary statistics in a single batch query (O(1) database calls). Map results in-memory.
