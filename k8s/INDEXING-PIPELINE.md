# Indexing pipeline with a message bus (RabbitMQ)

The extension for the exam project. The exam description lists it twice: indexing "can be seen as a
pipeline" (a y-scale), and "a service bus is introduced, for example RabbitMQ". It also closes the one
architecture principle this project had skipped, *asynchronous design* (see [DECISIONS.md](DECISIONS.md)).

## Before and after

Before, the indexer was one process: it walked the folder, tokenised every file and wrote the index, one
document after another. It could not be scaled, because it handed out document and word ids from counters
in its own memory.

After, the same work is three stages connected by queues. Each stage is its own Deployment (or Job), is
scaled on its own, and can fail without taking the others down.

```
                       RabbitMQ (namespace messaging)
                 ┌──────────────────────────────────────────┐
 indexer Job     │  searchv2.documents.discovered           │        indexer-tokenizer (x N)
 (stage 1)  ────►│  { Url, CreatedAt }                      │───────►  read file, extract words
 crawler +       │                                          │              │
 coordinator     │  searchv2.documents.tokenized            │◄─────────────┘
                 │  { Url, CreatedAt, Words[] }             │
                 │                                          │───────►  indexer-writer (x N)
                 │  searchv2.documents.failed  (dead letters)│          one transaction per document
                 └──────────────────────────────────────────┘                    │
                                                                                  ▼
                                                                  PostgreSQL: document, word, occ
```

| Stage | Runs as | What it does | Scaled by |
| --- | --- | --- | --- |
| 1. Crawler and coordinator | Job `indexer` (role `pipeline`) | Empties the queues, recreates the index tables, publishes one `DocumentDiscovered` message per file (path and date only, never the content), then waits until every document is stored or dead-lettered and prints the result. | one instance |
| 2. Tokenizer | Deployment `indexer-tokenizer` (role `tokenizer`) | Reads the file, extracts the distinct normalised words (the same code the batch indexer uses) and publishes `DocumentTokenized`. | `kubectl scale`, stateless |
| 3. Writer | Deployment `indexer-writer` (role `writer`) | Writes the document, its words and occurrences to PostgreSQL in one transaction. | `kubectl scale`, safe in parallel |

One image, `searchv2-indexer`, runs in five roles chosen by its first argument: `batch` (the original
single-process indexer, still the default, used by docker compose), `pipeline`, `tokenizer`, `writer` and `submit` (one document, see below).

The diagrams are in `../uml/`: `indexing-before.puml` (the single process), `indexing-after.puml` (the pipeline) and
`indexing-single-document.puml` (the update below).

## Decisions and why

* **Messages carry a path, not the document.** A message stays a few hundred bytes, so the broker is not
  a file store. The cost is that every tokenizer must see the files: they read the same read-only `hostPath`
  volume as before (see [DECISIONS.md](DECISIONS.md) for what replaces it in production). A worker only
  reads files inside the document folder, so a forged message cannot make it read another path.
* **The database assigns the ids.** The old indexer numbered documents and words from in-memory counters, so
  two instances would hand out the same ids. The tables now use identity columns, and a word is inserted with
  `INSERT ... ON CONFLICT (name) DO NOTHING` followed by a lookup, so any number of writers can add words
  at the same time without duplicates. The batch indexer still works against the same schema because the
  identity columns accept explicit ids. SearchAPI is unchanged: it reads the same three tables. This suits one database; with the sharded
  design in [DATABASE-SCALING.md](DATABASE-SCALING.md), "Ids across shards", word ids would be derived from the word and
  document ids tagged with their shard.
* **At-least-once delivery, so every write is idempotent.** A message is acknowledged only after the
  transaction has committed. If a worker dies, the broker delivers the message to another worker, so a
  document can arrive twice. The writer looks the document up by its unique `url`, deletes its old
  occurrences and writes them again, so the second delivery changes nothing. This was tested by killing
  workers during a run (see Results).
* **No deadlocks between writers.** Two transactions inserting the same words in different orders can wait
  on each other. Words are sent and inserted in a fixed order, and a test runs eight writers on overlapping
  vocabularies at the same time.
* **Retry once, then dead-letter.** A message whose handler throws is requeued once after a pause. If it
  fails again it goes to `searchv2.documents.failed` with its history, and the pipeline does not stop. A
  broken file therefore costs one document, not the run, and an operator can look at the message.
* **How the coordinator knows it is finished.** It counts: the run is complete when the documents in the
  database plus the messages in the failed queue equal the number of documents published. Counting the
  database is more reliable than asking the broker, because messages that a worker has received but not yet
  acknowledged are invisible in the queue counts. If nothing moves for two minutes (for example because no
  worker is running) it fails with a message saying so, instead of waiting forever.
* **Why RabbitMQ.** The exam names it, it needs one small container, and its queue model (competing
  consumers on a durable queue, dead-letter exchanges) is exactly what this pipeline needs. Kafka would add a
  cluster and a log to manage for a workload with no need to replay messages. A cloud bus (Azure Service Bus,
  SQS) would behave the same but needs an account.

## Run it

`./k8s/start.sh` starts RabbitMQ, the two worker Deployments (2 replicas each) and then runs the indexer
Job, which is how the cluster gets its index. Replacing the index later is the same procedure as before
([README.md](README.md), "Reindex safely"): stop the API, run the Job, restart Redis, start the API. The Job is
now the pipeline coordinator, so the workers must be running.

```sh
# Scale a stage on its own
kubectl --context searchv2 -n searchv2 scale deployment/indexer-writer --replicas=4
kubectl --context searchv2 -n searchv2 scale deployment/indexer-tokenizer --replicas=2

# Watch the queues: RabbitMQ web UI (user searchv2, password in the rabbitmq-credentials Secret)
kubectl --context searchv2 -n messaging port-forward service/rabbitmq 15672:15672
kubectl --context searchv2 -n messaging get secret rabbitmq-credentials -o jsonpath='{.data.password}' | base64 --decode; echo

# Measure a full reindex with different worker counts (REPLACES the index; stop the API first)
./k8s/pipeline-scaling.sh 1:1 2:2 4:4        # TOKENIZERS:WRITERS
```

The Grafana dashboard has two panels for it, "Indexing queues: messages waiting" and "Indexing workers
connected". A queue that keeps growing marks the slow stage: `discovered` growing means too few tokenizers,
`tokenized` growing means too few writers.

## Results

3,034 documents (the `seData/medium` set used everywhere else), one Minikube node, the whole system on one
laptop. Time is what the Job reports, from clearing the index to the last document stored.
Raw output: `pipeline-scaling-output.txt`.

| Tokenizers | Writers | Seconds | Documents/s |
| --- | --- | --- | --- |
| 1 | 1 | 24.6 | 123 |
| 2 | 2 | 12.7 | 238 |
| 4 | 4 | 10.4 | 291 |
| 8 | 8 | 8.4 | 363 |
| 1 | 4 | 9.5 | 321 |
| 4 | 1 | 23.5 | 129 |

What this shows:

* **It scales, with diminishing returns.** Two of each is twice as fast as one; eight of each is about three
  times as fast. The workers share one laptop and one PostgreSQL pod, so the curve flattens.
* **The writers are the bottleneck stage.** One tokenizer with four writers (9.5 s) is almost as fast as four
  and four, while four tokenizers with one writer (23.5 s) is no faster than one and one. Tokenising is cheap;
  the database write is the slow part. That is the value of making them separate stages: add writers, not
  tokenizers.
* **A resource limit can hide all of this.** A first set of runs, with PostgreSQL limited to 1 CPU, showed no
  gain from more workers (21.4 s with 1+1, 16.8 s with 2+2, 20.1 s with 4+4; see
  `pipeline-scaling-output-database-cpu-limit-1.txt`). The database pod was being throttled: its CPU
  counters showed it throttled in 884 of 4,045 scheduling periods, 135 s in total. Removing the CPU limit
  (memory limit kept, like the other manifests) gave the table above. The same limit probably explains part of
  the "the database is the bottleneck" finding in [PERFORMANCE-TEST.md](PERFORMANCE-TEST.md), which was
  measured with an even smaller one (the chart's default 150m CPU).

## Results with two database shards

The same measurement after the index was split over two PostgreSQL shards (see
[DATABASE-SCALING.md](DATABASE-SCALING.md)), same 3,034 documents, same laptop, one run per row, from
`pipeline-scaling-output-two-shards.txt`. The earlier single-database numbers are in the table above.

| Tokenizers | Writers | Seconds, one database | Seconds, two shards | Ratio |
| --- | --- | --- | --- | --- |
| 1 | 1 | 24.6 | 43.8 | 1.8 |
| 2 | 2 | 12.7 | 24.6 | 1.9 |
| 4 | 4 | 10.4 | 13.8 | 1.3 |
| 1 | 4 | 9.5 | 14.6 | 1.5 |
| 4 | 1 | 23.5 | 51.7 | 2.2 |

Sharding makes the **full reindex slower**, by 1.3 to 2.2 times at the same worker counts. The writers were already
the bottleneck, and with shards each document costs a writer more: besides the document's own transaction it makes
one extra short transaction on every other shard to add the words (`EnsureWords`). The first run after the cluster
was started (2+2, 28.1 s) was in the same range. Adding writers still helps (4+4 is 3.2 times faster than 1+1).

Where the extra time goes, measured per shard on the dashboard (panel "Time per write on a shard", see
"Metrics on the dashboard"): the write of a document on its own shard takes about 10.5 to 12 ms, and the words-only
write on each other shard about 4.2 to 5 ms. Together that is about 15 to 16 ms per document, which matches the
15 to 16 ms per document the writer stage reports (panel "Indexing time per document by stage"). With one database
the writer took about 9.6 ms (measured on an earlier day). So of the roughly 6 ms increase, about 4.5 ms is the extra
words write, and the rest is the document write itself being a little slower (the two PostgreSQL pods share one
laptop). The two shards do equal work: about 8 to 10 thousand rows inserted per second on each.

What this does not show: the old single-database numbers are from a different day on the same machine, so the
comparison is not controlled, and the cost was not isolated by running the new writer against one shard. A cheap
improvement would be for a writer to remember which words it has already added to the other shards; it is not built
because a reindex resets the tables from another process, so such a memory could go stale and leave a shard without
a word, which would make searches wrong. The cost is paid once per reindex. Search latency per shard is measured
(see DATABASE-SCALING.md, "Performance on the dashboard"), but it was not compared with a single database.

## One document: add, change or delete

A full run replaces the whole index, which is the wrong tool when one file changes. The `submit` role updates
one document and leaves every other document searchable:

```sh
./k8s/submit-document.sh enron/inbox/42.txt    # path inside the document folder
```

It runs a short Job (`dotnet indexer.dll submit /data/docs/<path>`) that does one of two things:

* **The file exists** (new, changed or unchanged): it publishes the same `DocumentDiscovered` message a full run
  uses, without purging the queues or resetting the schema. The normal tokenizer and writer handle it. The writer
  already replaces a document by its unique `url` and swaps its occurrences in one transaction, so no new write path was needed.
* **The file is gone**: it deletes the document's occurrences and then the document in one transaction
  (`IDocumentWriter.Remove`). Nothing is published; one statement does not need a queue. If the file was never
  indexed it says so and exits with 1.

Decisions:

* **Words are not deleted.** A word that no document uses any more stays in `word`. Deleting it could race with a
  writer that has just inserted the word for another document (a foreign-key error or a lost occurrence), and
  an unused word finds no documents, so search results are right. A full reindex clears them.
* **Same path checks as the workers.** The submitter only accepts files inside the document folder and with an
  indexed extension, so it cannot be used to touch other paths.
* **Results can be 5 minutes old.** SearchAPI caches a result for up to 5 minutes (absolute expiry), so a changed
  document can show up that late. This is the same trade-off as for any cached search.
* **No comparison with the stored version.** An unchanged file is indexed again, which is harmless and cheap.
* **With shards** the document goes to the shard its url hashes to, so an update is still one transaction on one shard.

Tested with unit tests (`DocumentSubmitterTests`: exists, deleted, never indexed) and, with
`SEARCH_DB_TEST_CONNECTION` set, a PostgreSQL test that edits a document (the removed word's occurrence is gone,
the new one is there, other documents are untouched) and removes one. **Run on the Minikube cluster (two shards)
on 2026-11-28:** a new file added to the node's copy of the documents and submitted was stored on shard 1 only and
found by a search; the first search for it, made before the submit, had cached an empty answer, which is the
5-minute cache effect above (a different query found it at once). After the file was deleted and submitted again the
job reported "removed it from the index", and the shards held 1,461 and 1,573 documents again.

## Metrics on the dashboard

The pipeline reports its own timings through the same OpenTelemetry Collector as the API, so the numbers in
this document are also on the Grafana dashboard (panels 16 to 21; the per-shard panels 22 to 30 are listed in
[DATABASE-SCALING.md](DATABASE-SCALING.md), "Performance on the dashboard"):

| Panel | Source | Shows |
| --- | --- | --- |
| Indexing queues: messages waiting | RabbitMQ | queue depth; a growing `tokenized` queue marks slow writers |
| Indexing workers connected | RabbitMQ | consumers per queue |
| Last reindex time by worker count | the Job, once at the end | seconds, one bar per tokenizers + writers combination |
| Last reindex throughput by worker count | the Job | documents per second |
| Indexing throughput by stage | the workers | documents per second per stage |
| Indexing time per document by stage | the workers | average seconds per document per stage |

The code uses only `System.Diagnostics.Metrics` (`IndexerMetrics`); the OpenTelemetry exporter is wired in
`Program.cs` and is switched on by `OTEL_EXPORTER_OTLP_ENDPOINT`, so docker compose and a local run export
nothing. The Job records the worker counts from the queue's consumer counts when the run ends. Prometheus keeps
the run results for 24 hours, so the "last reindex" bars show the runs of the last day. Measured on the live
cluster: a tokenizer takes about 1.3 to 1.6 ms per document and a writer about 15 to 16 ms with two shards (about 9.6 ms
with one database), which is the writer bottleneck in numbers. Screenshots: `presentation/screenshots/grafana-indexing-*.png` (one database) and `grafana-perf-*.png`,
`grafana-shards-*.png` (two shards, taken with `presentation/screenshot-dashboard.js`).

One fix worth knowing: the worker Deployments now set `OTEL_RESOURCE_ATTRIBUTES=service.instance.id=$(POD_NAME)` (in
`indexer.yaml`). Without it the two tokenizer pods exported identical labels, Prometheus mixed their counters into one
series, and the per-stage rates were wrong (the tokenizer showed 72,208 documents in 20 minutes when about 9,000
were processed). Each replica now has its own series.

## Failures

Tested on the live cluster:

| What happens | Result |
| --- | --- |
| A writer pod and a tokenizer pod are force-deleted in the middle of a run | The run still finished: 3,034 documents, 0 failed, 13.5 s instead of 12.7 s. The index was identical to a clean run: the same 25,258 words and 462,828 occurrences, and no duplicate documents. |
| A message the tokenizer cannot process (a path outside the document folder) | Logged "will retry", retried once, logged "giving up", and arrived in `searchv2.documents.failed` with its history (`rejected` from the discovered queue). The pipeline kept going. The alert `IndexingMessagesFailed` is on that queue. |

Not tested: RabbitMQ itself restarting during a run. The queues are on an `emptyDir`, so a restarted broker
loses the waiting messages and the coordinator would stop with "no progress" after two minutes. The fix is to
run the Job again, which is cheap because the index is derived data.

## Alerts

Three rules were added to `observability/alerts.yaml` (see [README.md](README.md), "Alerting"):
`RabbitMqDown`, `IndexingMessagesFailed` (anything in the dead-letter queue for a minute) and
`IndexingWorkersMissing` (messages waiting in a work queue but no consumer for two minutes).

## What is not done

* **Search during a reindex.** The index is empty and then fills up, so a search while the Job runs returns
  partial results. The procedure stops the API first, as before. A real system would write to a new set of
  tables and switch when it is complete.
* **One broker, no persistence.** One RabbitMQ pod on an `emptyDir`. Production would use a quorum-queue
  cluster with a persistent volume, so the queues survive a broker restart.
* **No autoscaling.** The worker counts are set by hand. Scaling on the queue length (KEDA, or an HPA on a
  custom metric) is the natural next step and is not built.
* **Only `.txt` files.** Another document type would be a new stage between discovery and tokenising that
  turns the file into text; the messages and queues would not change.
* **Automatic updates.** One document can be updated (see above), but by hand: nothing watches the document
  folder or an upload endpoint, and unused words are not cleaned up between full runs.
* **Logs.** The workers log to standard output only (not to Loki); their metrics go to the Collector, see "Metrics on the dashboard".
