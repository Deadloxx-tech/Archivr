## 2025-05-14 - [N+1 Query Bottleneck in Project Listing]
**Learning:** In the current architecture, fetching listings for projects triggered additional database queries for each item to calculate task statistics. This resulted in an N+1 query problem, which significantly degraded performance as the number of projects grew.
**Action:** Use MongoDB aggregation pipelines to fetch related statistics for all items in a single query using `$in` and `$group` operators.
