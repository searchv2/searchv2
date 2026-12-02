# Scaling the PostgreSQL index (AKF cube)

The z-axis (sharding by document) is **built and runs on the Minikube cluster with two shards**; the x-axis (read replicas) is a decision, not deployed. The first sections are the design and the reasoning; "What is built" says exactly what was implemented and where it differs from the design. Before sharding, the index ran in one pod (`postgresql-db-0`, Bitnami chart, 2 GiB PVC, see `k8s/postgresql/custom-values.yaml`); that pod is now shard 0.

## What the workload looks like

| Fact | Where | Why it matters |
| --- | --- | --- |
| The API only **reads** the index; the indexer is the **only writer**, as a one-shot batch job that drops and recreates the tables. | `PostgresIndexStore.cs`, `k8s/README.md` | Reads and writes are cleanly separated, so replicas are easy and shards can be built independently. |
| Schema: `document(id, url, ...)`, `word(id, name UNIQUE)`, `occ(wordId, docId)` with indexes on `occ(wordId)` and `occ(docId, wordId)`. | `PostgresIndexStore.cs` | `occ` is by far the largest table (500 k rows for the teacher's medium set, 11 M for large, 65 M for xlarge). |
| The main query is `SELECT docId, COUNT(wordId) FROM occ WHERE wordId = ANY(@ids) GROUP BY docId ORDER BY count DESC`. | `PostgresDocumentIndex.GetDocuments` | The "score" is a per-document count. It needs no global statistics (no tf-idf), so it can be computed independently per document. |
| Teacher's reference search times: 51 ms (medium), 600 ms (large), 1 min 40 s (xlarge). | `testdata søgemaskine.png` | Search time grows with the size of `occ`. That is the motivation for splitting it. |
| Results are cached in Redis (cache-aside), which both API replicas share. | `SearchController.cs` | Repeated queries never reach the database, so a more expensive database query (scatter/gather) is paid only on cache misses. |

## X-axis: read replicas (clones of the database)

**Decision: documented design, not adopted for now.** It fits the workload well, but it only scales read *throughput*, not the size of the data, and the cache already absorbs repeated queries.

How it would be done (Bitnami chart, guide M12.01):

1. `architecture: replication` and `readReplicas.replicaCount: 2` in `custom-values.yaml`. The chart then creates a primary service (`postgresql-db-primary`) and a load-balanced read service (`postgresql-db-read`).
2. The indexer gets the primary service in its `SEARCH_DB_CONNECTION` (`k8s/indexer.yaml`). The API gets the read service (`k8s/apps.yaml`). Today both use `postgresql-db`.
3. Add the replication password to the Secret that `start.sh` generates.
4. Keep the chart's own PVC per pod. Do not copy the guide's shortcut of pointing all pods at one shared PVC.

Consequences to be able to explain:

- A read replica cannot be written to, because it only replays the primary's WAL stream. Writing through the read service fails.
- Replication is asynchronous unless `synchronousCommit` and `numSynchronousReplicas` are set. Synchronous commit makes a write wait for a replica (durable, slower writes). The indexer is a batch job, so write latency matters little; this is the cheap place to choose durability.
- Reindexing drops and recreates the tables, which is replicated like any write. Replicas can briefly lag or miss tables, so the existing rule of scaling the API to zero during reindexing still applies. Replication lag adds to the cache's staleness (TTL plus lag).
- Scaling the read StatefulSet from 2 to 4 pods is still the **x-axis** (more identical clones). Each replica holds a full copy, so the data size per node does not shrink.

## Z-axis: sharding the index

The z-axis splits *the same kind of data* over several databases by a lookup value, with a routing step in front. It is the answer to "the index no longer fits on, or is too slow on, one node".

### Option A: shard by document (hash of the document)

Each shard holds a slice of `document` and **all `occ` rows of those documents**.

- A query goes to **every** shard (scatter). Each shard runs the existing SQL unchanged on its slice. The API merges the answers (gather).
- Because every document lives on exactly one shard, the per-document counts are already complete. The merge is only a concatenation followed by a sort by count, with no re-aggregation. `GetDocDetails` and `GetMissingWords` also run per shard, on the document ids that shard returned.
- 100 % recall is preserved: every shard answers for its own documents.
- Query time is the time of the slowest shard, over roughly 1/N of `occ`.

### Option B: shard by word (hash of the word)

Each term, with its whole posting list, lives on one shard.

- A query goes only to the shards that own its words, which is cheaper for short queries.
- But a document's words are spread over several shards, so each shard returns partial counts and the router must **sum them per document**. That is a distributed `GROUP BY` and needs all partial lists for large result sets to travel over the network. Fetching missing words and document details needs more cross-shard round trips.
- Popular words (hot keys) make shards uneven, because the word distribution is heavily skewed.

### Choice: A, shard by document

| | A: by document | B: by word |
| --- | --- | --- |
| Query fan-out | all shards | only shards owning the query words |
| Merge | concatenate and sort | sum partial counts per document |
| Skew | even (hash of the document) | uneven (frequent words) |
| Existing SQL | unchanged per shard | needs changes |
| Fits the "score = count of matching words" design | exact | exact but needs a join step |

A is simpler, evenly balanced and keeps the current queries. Its price is that every search touches every shard. That price is acceptable because the shards run in parallel and the Redis cache removes repeated queries.

#### Why document and not word, for a read-heavy search engine

This system reads far more than it writes: every user search is a read, and the index is written by a batch job that nobody waits for. So the choice is judged on read latency, especially on the slow queries (customers want results to feel instant), not on write cost.

* **The slow queries are the common-word queries.** The score is a count over the posting lists of the query's words, and a common word has a very long list. The teacher's reference times grow with the size of `occ` (51 ms, 600 ms, 100 s). Document sharding gives each shard about 1/N of that list to scan, in parallel, and each shard returns finished counts, so the merge is a sort. With word sharding a common word's whole list lives on one shard: that shard scans all of it alone, so adding shards does not shorten the slowest query, and the router must then move and add up large partial lists.
* **Word frequency is skewed**, so a word-sharded cluster has a hot shard. Hashing the document spreads load evenly.
* **Secondary, engineering reasons:** a document's rows stay on one shard, so writing, replacing or removing a document (the `submit` role) is one transaction on one shard, and the shard-tagged document ids below only work because of that.

**What this concedes.** Every search is sent to every shard, so a cheap rare-word query pays for N round trips and throughput does not grow with the number of shards. Word sharding would be faster for short, rare-word queries and would spread queries over shards. The cache removes repeated queries and read replicas on each shard (x times z) add throughput. The choice rests on the shape of the workload and the course's numbers, not on a benchmark of the alternative.

### Details of design A

**Routing key and mapping.** Use `shard = bucket(hash(url)) → shard`, where the hash is over the document's stable identity (its URL), not over the integer id. Use a fixed number of logical buckets (for example 64) that are mapped to physical shards in a small config table. Moving a bucket then moves a known set of documents, so adding a shard does not rehash everything (the downside of plain `hash % N`).

**The `word` table.** Every shard needs the word ids of the query, so `word` is a small, near-static dictionary that is **replicated to all shards** (a reference table). `GetWordIds` can then ask any one shard, which only works if a word has the *same id on every shard* (see "Ids across shards" below).

**Ids across shards.** Today one database hands out the ids (identity columns, see [INDEXING-PIPELINE.md](INDEXING-PIPELINE.md)), which is fine for one database but gives two problems with several. Each is solved without a central allocator:

* **Document ids are tagged with the shard.** Each shard keeps its own identity column, so writers and schema do not change. `ShardedDocumentIndex` combines shard and local id into one number (for example `shard << 24 | localId`) in `GetDocuments`, and splits it again in `GetDocDetails` to send each lookup to the right shard. `SearchService` and the controller still see plain ints. This allows about 16 million documents per shard, far above the size sharding is meant to keep each shard at. Without the tag, shard 0 and shard 1 would both have a document 1, and a merged result list would point at the wrong document.
* **Word ids are derived from the word.** The id is a 64-bit hash of the normalised word, so every shard computes the same id for the same word with no coordination. With database-assigned ids, each shard would number words in the order it happened to see them, and the ids that `GetWordIds` read from one shard would mean other words on the others, giving wrong results, not just slow ones. A bonus: the writer no longer needs the `INSERT ... ON CONFLICT` followed by a lookup. The cost is that `word.id` and `occ.wordId` become `bigint`, which touches the schema, the writer, `SearchAPI` and `SearchUtilities`. A hash collision is very unlikely (about 3 in a million for 10 million words) and not silent: the unique `name` and the primary key `id` make the insert fail, which says to change the hash.
* **Rejected:** a central word dictionary service (every write waits on it, and it brings back the one-process counter the pipeline removed), and `occ` keyed by the word text (the largest table would get much bigger at 65 million rows).

**Who routes.** The router lives in the API as a `ShardedDocumentIndex` implementing the existing `IDocumentIndex` interface. It fans out to one `PostgresDocumentIndex` per shard and merges. This fits the onion layers in `uml/class-diagram.puml`: the controller and `SearchService` do not change. A separate proxy service would work (the AKF "reception"), but it adds a hop and another thing to scale and monitor.

**Deployment on Kubernetes.** Each shard is its own Bitnami release with its own PVC in the `database` namespace: `postgresql-db` (shard 0, the original) and `postgresql-shard-1`. Each shard can itself get read replicas, which combines the x-axis (replicas) and z-axis (shards) as in the AKF cube.

**The indexer.** It chooses a shard per document and writes the `document` and `occ` rows there (one binary `COPY` stream per shard, which can run in parallel), and writes `word` to every shard (the same rows everywhere, because the ids are derived from the words). `PostgresIndexStore` would become one store per shard behind the existing `IIndexStore` interface. A reindex still rebuilds everything, so rebalancing is "change the bucket map and reindex" at this scale.

### Downsides to be able to name

- **Complex routing:** the router, the bucket map and the shard list become part of the system.
- **Heavy cross-shard queries:** every search is a scatter/gather. Latency is set by the slowest shard (tail latency), and an unavailable shard means missing results, which breaks the 100 % recall promise unless the API reports it.
- **More operations and monitoring:** N databases to back up, upgrade and watch. Per-shard metrics would be added to the dashboard (the existing `searchv2.database.operation.duration` would need a `shard` label).
- **Costly rebalancing:** adding a shard moves documents. Logical buckets limit the move; for a derived, rebuildable index, reindexing is the fallback.
- **Cross-shard consistency:** the word dictionary must contain the same words on all shards (the ids already match, by construction), and a reindex must finish on all of them before the API is scaled back up.

### What is built

Sharding by document runs on the cluster with **two shards** (`k8s/start.sh` installs both PostgreSQL releases; the shard hosts are in `SEARCH_DB_SHARD_HOSTS`, in shard order, in `indexer.yaml`, `apps.yaml` and `submit-document.sh`). Without that variable everything works against one database as before, so docker compose is unchanged.

| Part | Where | What it does |
| --- | --- | --- |
| Routing and ids | `search-utilities`: `ShardRouter`, `WordId` (package 1.0.2) | `shard = (first 4 bytes of SHA-256(url) % 64) % shardCount`; document ids tagged `shard << 24 | localId`; word id = 64-bit SHA-256 prefix of the folded word. Shared, because the indexer and the API must agree. |
| Writing | `indexer`: `ShardedDocumentWriter` over one `PostgresDocumentWriter` per shard | A document and its occurrences go to its shard in one transaction. The other shards get only its words (`EnsureWords`), first and in their own short transactions, so nothing waits on another shard while holding locks. `Remove` and the `submit` role go to the owning shard. |
| Reading | `SearchAPI`: `ShardedDocumentIndex` over one `PostgresDocumentIndex` per shard | `GetDocuments` runs on all shards in parallel and merges by count; `GetDocDetails` and `GetMissingWords` are sent to the owning shard by the id's tag; `GetWordIds` asks shard 0. A failing shard fails the search, so a partial answer is never shown as complete. |
| Schema | `IndexSchema` | `word.id` and `occ.wordId` are `bigint`; `word` no longer has an identity column. |

Differences from the design above, on purpose:

* **No bucket map table.** The 64 buckets are fixed and mapped round-robin (`bucket % shardCount`). Adding a shard therefore moves most buckets; at this scale the answer is "change the shard list and reindex" (the index is derived data). A map table would be the next step.
* **Word table on every shard** is filled by the writer (`EnsureWords`), not copied afterwards. This costs one extra short transaction per other shard per document; the measured effect is in [INDEXING-PIPELINE.md](INDEXING-PIPELINE.md).
* **The batch indexer stays single-database** (it refuses to run when several shards are configured); the pipeline is the sharded path.
* **The database metrics have a `shard` label** (the API's operation duration; the writer's per-shard write time and document count), and the dashboard has a per-shard section, see "Performance on the dashboard".

Tests: `ShardedDocumentWriterTests` (routing spread, same word id everywhere, a document on exactly one shard, update and remove) and `ShardedDocumentIndexTests` in SearchAPI, including one that stores the same 120 documents in one database and in three shards and checks that every query returns the same hits, counts and missing words, and that a failing shard fails the search. The PostgreSQL ones run when `SEARCH_DB_TEST_CONNECTION` is set.

### Performance on the dashboard

The Grafana dashboard has a section "Performance and sharding" (panels 22 to 30) with numbers per shard. They were
taken on the cluster with two shards, after reindexes at 2+2 and 4+4 workers and a search load of 2 and 8 workers
(`k8s/load-test.py`, 0 errors, about 370 requests per second at 8 workers, client-side p95 32 ms through a
port-forward to one pod). The screenshots are in `presentation/screenshots/` and are taken with
`presentation/screenshot-dashboard.js`.

| Panel | What it shows | Measured | Screenshot |
| --- | --- | --- | --- |
| Documents stored per shard | the Job reports each shard's document count when a reindex ends | 1,461 and 1,573 documents (48 % and 52 %): the hash spreads the load evenly | `grafana-shards-documents.png` |
| Database size per shard | postgres-exporter | 31.6 and 33.8 MiB | `grafana-shards-size.png` |
| Time per write on a shard | the writers: the document write on its own shard against the words-only write on the others | about 10.5 to 12 ms against 4.2 to 5 ms per document | `grafana-shards-write-time.png` |
| Rows inserted per second, by shard | postgres-exporter | about 8 to 10 thousand per shard during a reindex, almost equal | `grafana-shards-inserts.png` |
| Transactions per second, by shard (reads and writes) | postgres-exporter | both shards equally busy; searches dominate: about 2,400 and 1,500 per second at 8 search workers | `grafana-shards-transactions.png` |
| Search time in the database, by shard (average and 95th percentile) | the API, from the `shard` label of `searchv2.database.operation.duration` | about 0.9 to 1.3 ms on average and 2.3 to 2.8 ms at the 95th percentile, on both shards | `grafana-shards-search-avg.png`, `grafana-shards-search-p95.png` |
| Searches per second (API) | the API | 370 per second at 8 workers | `grafana-shards-requests.png` |
| Reindex time and throughput by worker count; indexing time per document by stage | the Job and the workers | 1+1: 51 s, 2+2: about 25 s, 4+4: about 14 s; tokenizer about 1.5 ms, writer about 15 to 16 ms per document | `grafana-perf-*.png` |

How to read it: the two shards behave the same, so the load is balanced; searches take about a millisecond per shard and
a search takes as long as the slower shard because both are asked at the same time; a write costs a document write on
one shard plus a words write on the other, which is why a full reindex is slower with shards. Two things the numbers do
not show: how a single database compares for searches (not measured), and how this behaves at the data sizes where
sharding matters, because 3,034 documents are far below them. The p95 uses bucket boundaries from 0.5 ms to 5 s that were
set for this (the default boundaries start at 5 and gave a meaningless 4.75 s for everything).

### Why not shard now

The index is derived data that the indexer can rebuild, the current data set (about 3,000 documents) is far below the sizes where search time becomes a problem, and Redis absorbs repeated queries. Sharding is the right answer for the xlarge case (65 M `occ` rows, about 100 s per search in the teacher's reference), not for this deployment. Before sharding, the cheaper steps are: x-axis replicas for throughput, and checking that the existing indexes are used (the `occ(wordId)` index).

### Optional: y-axis (functional split)

A y-axis split would separate by function or data type, for example the document metadata (`document`) from the inverted index (`word`, `occ`), or the index from a future search-history store. It is not needed for this design, and splitting `document` from `occ` would add a cross-database lookup for every result list.

## Summary for the exam

| Axis | What | Status |
| --- | --- | --- |
| X | Read replicas (`architecture: replication`), API on the read service, indexer on the primary | Designed above, not deployed |
| Y | Functional split (metadata vs. index) | Mentioned only |
| Z | Shard by document via logical buckets, scatter/gather in the API (`ShardedDocumentIndex`), `word` on every shard with hash-derived ids, document ids tagged with the shard | **Built, two shards on the cluster** (see "What is built") |
