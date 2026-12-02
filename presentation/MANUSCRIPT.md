# Manuscript: what I changed and what it achieves

Plain language, to be read aloud. About 6 to 7 minutes for the changes; the rest of the talk is the five principles.
Slide numbers refer to `searchv2-exam.pptx`. Every number comes from a measurement in this repository.

## 1. The starting point (slide 3, about 30 seconds)

"SearchV2 is a search engine for about 3,000 e-mails. A user searches in a web page. The search API, which runs in two
copies, looks the words up in a database, and uses Redis as a cache so repeated searches are fast. Behind the scenes
an indexer reads all the documents and builds the index that the search uses. Everything runs in Kubernetes, and
Grafana and Prometheus watch it. That was the baseline. Today I want to talk about two things I added on top."

## 2. What I added (slide 4, about 1 minute)

"I added two bigger things and one small one.

One: the indexer is now a pipeline with a message bus. Two: the index is now split over two databases, which is called
sharding. And a small one: I can update one single document without rebuilding everything.
For each of them I will say what the problem was, what I did, how I know it works, and what it costs."

## 3. The indexing pipeline (slide 10, about 2 minutes; the chart is on slide 43)

**The problem.** "The old indexer was one program doing everything, one document at a time. It also gave out ids from
a counter in its own memory, so I could not start a second copy: both would give out the same ids. It could not be
scaled."

**What I did.** "I split the work into three steps and put a queue between them, using RabbitMQ. Step one finds the
files and puts one small message per file on the queue. The message has only the path, not the file. Step two, the
tokenizers, read a file and pick out the words. Step three, the writers, store the words in the database. Each step
is its own Kubernetes deployment, so I can add more copies of just the step that is slow."

**How I know it works.**
- "I measured a full reindex of 3,034 documents. With one tokenizer and one writer it took 24.6 seconds. With eight and
  eight it took 8.4 seconds. So more workers really do make it faster."
- "It also showed me where the slow part is. A tokenizer needs about 1.3 milliseconds per document, a writer about 9.6.
  The writers are the bottleneck, so that is where extra copies help most."
- "I killed a writer and a tokenizer in the middle of a run. The run still finished and the index was identical to a
  clean run. This works because the queue hands the message to another worker, and because writing the same document
  twice gives the same result."
- "If a document cannot be processed, it is tried once more and then put in a separate 'failed' queue. One bad file
  costs one document, not the whole run. There is an alert if anything lands there."

**What it costs.** "I now have to run and watch a message broker. And because a message can arrive twice, every write
has to be safe to repeat."

## 4. Update one document (slide 4, about 30 seconds; details on slide 31)

"Before, changing one file meant rebuilding the whole index. Now there is a command that takes one file. If the file
exists, it sends one message through the same pipeline and the document is replaced. If the file was deleted, it is
removed from the index. All other documents stay searchable the whole time. It is tested with unit tests and with a
test against a real database. It is started by hand; nothing watches the folder yet."

## 5. Sharding the database (slides 11 and 12, about 2 to 3 minutes; the diagram is on slide 32)

**The problem.** "One database holds the whole index. The course says: when the data grows too big for one database,
split it. The exam asks for a plan for this. I built it."

**What I did.** "The index now lives in two PostgreSQL databases, called shards. Every document is stored in exactly
one of them. Which one is decided by a fixed calculation on the file path, so it is always the same one.
When someone searches, the API asks both shards at the same time. Each answers for its own documents, and the API
puts the two answers together and sorts them. The rest of the application did not have to change; only the part that
talks to the database did."

**Two small details I had to solve** (say these only if asked, or briefly):
- "Each shard counts its documents from one, so two documents can have the same number. The API therefore adds the
  shard number to each document id."
- "A word must have the same id in both shards. So the id is calculated from the word itself, not handed out by a
  counter."

**Why by document and not by word.** "I could also have split the words between the databases. I chose to split the
documents, because this is a system that is read much more than it is written. What makes a search slow is a common
word, because its list of documents is very long. If I split by document, both shards each search about half of
that long list at the same time. If I split by word, that one common word would sit on one shard, which would still
have to read the whole list alone, so more shards would not help the slowest searches."

**How I know it works.**
- "A test stores the same 120 documents in one database and in three shards and checks that every search gives exactly
  the same result."
- "On the cluster, 1,461 documents are in one shard and 1,573 in the other, together the 3,034. The number of word
  occurrences adds up to exactly what it was with one database, 462,828. And three real searches gave the same
  number of hits as the two shards added together, for example 9 equals 4 plus 5."
- "If one shard is down, the search fails. I chose that on purpose, so the user never gets an answer that looks
  complete but is missing documents."

**What the dashboard shows (slide 12).** "These are screenshots of the Grafana dashboard. The two shards hold 1,461 and
1,573 documents, so the load is spread evenly. A write takes about 11 milliseconds on the shard that owns the
document, plus about 4 to 5 on the other shard for the words. That is about 15 to 16 milliseconds per document in total,
against about 9.6 with one database. Searches take about one millisecond per shard, and 2 to 3 milliseconds at the
slowest 5 percent, on both shards."

**What it costs, honestly.**
- "A full reindex got slower, between 1.3 and 2.2 times, because each document now also makes a small extra write to
  the other shard. For example 2 tokenizers and 2 writers took 24.6 seconds instead of 12.7. The dashboard shows that
  extra write takes about 4 to 5 milliseconds of the 15 to 16 per document, so it explains most of the increase. I did not
  isolate it by running the new code against one database."
- "Every search now goes to both shards. For a cheap search that is extra work, and it does not add speed for many
  users at once. The cache and read copies of each shard are the answer to that."
- "I have not measured search speed, and I have not tried the by-word alternative. My choice rests on how the system
  is used and on the course material, not on a benchmark."
- "With 3,000 documents one database is plenty. Sharding is built to show how it is done, and it matters when the data
  is hundreds of times bigger."

## 6. Closing the changes (about 30 seconds)

"To sum up: the pipeline made indexing scale and survive failures. The one-document update means a small change no
longer needs a full rebuild. Sharding means the index is no longer limited to one database. Each of them has a price,
a broker to run, a slower full reindex, a router that is more complex, and I have put the price on the slides next to
the gain."

## 7. If they ask "where is it?" (slides 54 to 56)

Open the "Find it" slides. They list file, line and the word to search for. The short version:
- Two copies of the API: `k8s/apps.yaml`, `replicas: 2`.
- Two workers of each kind: `k8s/indexer.yaml`, `replicas: 2` twice.
- Document volume mounted read-only: `k8s/apps.yaml` and `k8s/indexer.yaml`, `hostPath`.
- Two database shards: `k8s/start.sh` (one Helm install per shard) and `SEARCH_DB_SHARD_HOSTS`.
- Sharding code: `ShardRouter.cs`, `ShardedDocumentWriter.cs`, `ShardedDocumentIndex.cs`.
- The reasons for choices: `k8s/DECISIONS.md` and `k8s/DATABASE-SCALING.md`.

## 8. Questions they are likely to ask, with short answers

- **Why a message bus at all?** "Indexing is slow and nobody waits for it, so it fits to do it in the background in
  steps. The bus lets each step scale and fail on its own."
- **Why is the reindex slower with shards, and is that a problem?** "Each document makes one extra small write to the
  other shard. It is a price paid when rebuilding, which is rare. Searches, which are common, are what sharding is for.
  But I have not measured search speed, so I will not claim they are faster."
- **What if you add a third shard?** "The number of shards is a list in the configuration. A document's shard depends
  on that number, so after changing it I rebuild the index. A real system would have a table that moves only some of
  the documents; mine does not."
- **What happens when a shard is down?** "The search fails with an error. I chose that over showing incomplete
  results."
- **Why not shard by word?** "See section 5: the slowest searches use common words, and only splitting by document
  splits those between shards. I did not benchmark it."
- **Is sharding needed for 3,000 documents?** "No. I built it to show it and to test that it is correct. The design
  document says to try read copies and the cache first."
- **What is not done?** "Nothing starts an update automatically. The database metrics have no shard label yet. The
  RabbitMQ queues are not stored on disk, so a broker restart in the middle of a run stops the run and it is started
  again."
