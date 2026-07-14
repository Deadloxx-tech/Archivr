## 2025-05-15 - Optimized getChannels N+1 query
**Learning:** Fetching the latest message for each channel in a loop (N+1 query pattern) causes significant performance degradation as the number of channels grows. Using a single MongoDB aggregation pipeline with `$match`, `$sort`, and `$group` to fetch all latest messages in one go, followed by a batch `populate`, reduces database round-trips from N+1 to 2.
**Action:** Identify N+1 query patterns in listing controllers and replace them with batch aggregation and population.
