Flow Diagrams (report architectures)
====================================

Simple visual flow diagrams to drop into the report placeholders. Each is an
individual draw.io file. Open in the browser at https://app.diagrams.net
(File > Open), then Export as PNG/SVG for the report.

Section 3 - Global Architecture
-------------------------------
global-architecture.drawio     The multi-layer architecture: Presentation
                               (mobile, web) over Application (REST API,
                               WebSocket consumers, Django backend, Celery
                               workers, call agent) over Data (SQLite, Qdrant,
                               Redis, S3, external APIs for AI/voice/LiveKit/
                               payments).

Section 4.7 - RAG Pipeline Design
---------------------------------
rag-pipeline-overview.drawio   The two phases at a glance: Document Ingestion
                               feeds Qdrant; Question Answering retrieves from
                               Qdrant to answer the user (section 4.7).

document-ingestion.drawio      The 7-step ingestion pipeline (section 4.7.1):
                               load -> clean -> detect hierarchy -> structure
                               record -> chunk -> embed -> upload to Qdrant.

question-answering.drawio      The query path: rewrite & embed the question ->
                               response-cache check -> (hit: serve cached /
                               miss: retrieve from Qdrant -> generate with the
                               LLM -> store in cache) -> charge LEX -> answer.

Section 4.8 - Conversation Memory Architecture
----------------------------------------------
conversation-memory.drawio     Follow-up handling: fetch recent messages +
                               session summary -> rewrite into a self-contained
                               legal query (also detects closing) -> if closing,
                               reply without retrieval/citations; else embed ->
                               retrieve from Qdrant -> generate -> save the
                               exchange and update the session summary.

Section 4.9 - Caching Architecture
----------------------------------
config-caching.drawio          Level 1 - read-through configuration cache:
                               check Redis -> hit returns immediately / miss
                               queries the DB, writes to Redis (TTL), returns.
                               Also shows explicit invalidation on config save.

semantic-response-caching.drawio
                               Level 2 - semantic response cache: search the
                               per-country cache in Qdrant -> if similarity is
                               high enough reuse the stored answer (translate if
                               needed), else run full RAG and store the answer.

Billing Architecture
--------------------
billing-architecture.drawio    Reserve -> reconcile: estimate cost -> check
                               balance -> reserve LEX -> run the AI op -> compute
                               final LEX -> record LexUsage -> refund the unused
                               reservation -> return.

Legend
------
Green rounded box  start / end
Blue rounded box   process step
Orange diamond     decision
Red cylinder       data store (Qdrant)

To edit: change the matching *.spec.json and regenerate:
  python3 generate_flowchart_drawio.py <name>.spec.json <name>.drawio
