# Bolt's Performance Journal

## 2025-05-14 - N+1 Query in Channel Listing
**Learning:** The `getChannels` controller was fetching the latest message for each channel in a loop using `Message.findOne`, leading to an N+1 query pattern. This significantly increases database roundtrips as the number of channels grows. Batching these lookups using a single aggregation pipeline with `$match`, `$sort`, and `$group` is much more efficient. Using `Model.populate` on the aggregated plain objects is a clean way to handle reference fields without complex `$lookup` stages.
**Action:** Always prefer batching queries via aggregation or `$in` filters when fetching metadata for a list of items. When using `Model.populate` on aggregated results (which are plain objects), remember to explicitly specify the `model` option if the path does not exist on the schema of the model you are calling `populate` on.
