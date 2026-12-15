# GIF exports

Each file is a looping GIF of one animated diagram, for use outside the site: a post, a slide, a document or a chat message. The site itself draws the same animations live, so these files are not loaded by any page.

- Size: 800 x 450 pixels, loops forever, plays through every step of the diagram.
- Preview pictures link to the GIF. Click one to open it, then save it.
- Open the live version for the explanation, the Risk list and the step controls.


## Fundamentals

| Preview | Use it for |
|---|---|
| [<img src="../problems/latency-numbers/still.png" width="240" alt="">](problems/latency-numbers.gif) | **Latency numbers**<br>Review claim: "it is just one more call"<br>[GIF](problems/latency-numbers.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/latency-numbers/index.html) |
| [<img src="../problems/availability-nines/still.png" width="240" alt="">](problems/availability-nines.gif) | **Availability and nines**<br>Customer wants 99.99% instead of 99.9%<br>[GIF](problems/availability-nines.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/availability-nines/index.html) |
| [<img src="../problems/latency-vs-throughput/still.png" width="240" alt="">](problems/latency-vs-throughput.gif) | **Latency vs throughput**<br>Requests still take 100 ms, yet users wait seconds<br>[GIF](problems/latency-vs-throughput.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/latency-vs-throughput/index.html) |

## Networking

| Preview | Use it for |
|---|---|
| [<img src="../problems/dns/still.png" width="240" alt="">](problems/dns.gif) | **DNS caching and TTL**<br>You moved, and some users still visit the old server<br>[GIF](problems/dns.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/dns/index.html) |
| [<img src="../problems/reverse-proxy/still.png" width="240" alt="">](problems/reverse-proxy.gif) | **Reverse proxy**<br>Slow clients keep your app workers busy<br>[GIF](problems/reverse-proxy.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/reverse-proxy/index.html) |
| [<img src="../problems/tcp-vs-udp/still.png" width="240" alt="">](problems/tcp-vs-udp.gif) | **TCP vs UDP**<br>One lost packet freezes the voice call for a moment<br>[GIF](problems/tcp-vs-udp.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/tcp-vs-udp/index.html) |
| [<img src="../problems/tls-handshake/still.png" width="240" alt="">](problems/tls-handshake.gif) | **TLS handshake**<br>Fast server, but 320 ms before the first response<br>[GIF](problems/tls-handshake.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/tls-handshake/index.html) |
| [<img src="../problems/http2-http3/still.png" width="240" alt="">](problems/http2-http3.gif) | **HTTP/1.1, HTTP/2 and HTTP/3**<br>One lost packet stalls every file on the page<br>[GIF](problems/http2-http3.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/http2-http3/index.html) |
| [<img src="../problems/service-mesh-mtls/still.png" width="240" alt="">](problems/service-mesh-mtls.gif) | **Service mesh and mTLS**<br>200 services, own TLS and retry code, inside = trusted<br>[GIF](problems/service-mesh-mtls.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/service-mesh-mtls/index.html) |

## CDN

| Preview | Use it for |
|---|---|
| [<img src="../problems/cdn/still.png" width="240" alt="">](problems/cdn.gif) | **CDN**<br>Users far away wait on every page<br>[GIF](problems/cdn.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cdn/index.html) |

## Traffic

| Preview | Use it for |
|---|---|
| [<img src="../problems/load-balancing/still.png" width="240" alt="">](problems/load-balancing.gif) | **Load balancing**<br>One instance drowns while others idle<br>[GIF](problems/load-balancing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/load-balancing/index.html) |
| [<img src="../problems/rate-limiting/still.png" width="240" alt="">](problems/rate-limiting.gif) | **Rate limiting**<br>One client floods your API<br>[GIF](problems/rate-limiting.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/rate-limiting/index.html) |
| [<img src="../problems/api-gateway/still.png" width="240" alt="">](problems/api-gateway.gif) | **API gateway**<br>Every client talks to every service<br>[GIF](problems/api-gateway.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/api-gateway/index.html) |

## APIs

| Preview | Use it for |
|---|---|
| [<img src="../problems/grpc/still.png" width="240" alt="">](problems/grpc.gif) | **gRPC**<br>Chatty services waste time on text and waiting<br>[GIF](problems/grpc.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/grpc/index.html) |
| [<img src="../problems/webhooks/still.png" width="240" alt="">](problems/webhooks.gif) | **Webhooks**<br>You keep asking whether the payment is done<br>[GIF](problems/webhooks.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/webhooks/index.html) |
| [<img src="../problems/pagination/still.png" width="240" alt="">](problems/pagination.gif) | **Pagination: offset or cursor**<br>Page 5,000 is slow and repeats an order<br>[GIF](problems/pagination.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/pagination/index.html) |
| [<img src="../problems/api-versioning/still.png" width="240" alt="">](problems/api-versioning.gif) | **API versioning**<br>A changed response field breaks the old app<br>[GIF](problems/api-versioning.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/api-versioning/index.html) |
| [<img src="../problems/token-auth/still.png" width="240" alt="">](problems/token-auth.gif) | **Sessions or signed tokens**<br>A banned user's signed token still gets 200<br>[GIF](problems/token-auth.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/token-auth/index.html) |
| [<img src="../problems/graphql/still.png" width="240" alt="">](problems/graphql.gif) | **GraphQL**<br>One mobile screen needs five requests<br>[GIF](problems/graphql.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/graphql/index.html) |
| [<img src="../problems/http-caching/still.png" width="240" alt="">](problems/http-caching.gif) | **HTTP caching: ETag and max-age**<br>The app re-downloads a 180 KB catalog on every call<br>[GIF](problems/http-caching.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/http-caching/index.html) |
| [<img src="../problems/http-semantics/still.png" width="240" alt="">](problems/http-semantics.gif) | **HTTP semantics: methods and status codes**<br>A timeout hits and it is unclear what is safe to retry<br>[GIF](problems/http-semantics.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/http-semantics/index.html) |
| [<img src="../problems/oauth2/still.png" width="240" alt="">](problems/oauth2.gif) | **OAuth 2.0: authorization code with PKCE**<br>An app needs your calendar, not your password<br>[GIF](problems/oauth2.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/oauth2/index.html) |
| [<img src="../problems/session-storage/still.png" width="240" alt="">](problems/session-storage.gif) | **Sessions: sticky, shared or stateless**<br>Login on server A, next request on B: logged out<br>[GIF](problems/session-storage.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/session-storage/index.html) |
| [<img src="../problems/rest-resource-design/still.png" width="240" alt="">](problems/rest-resource-design.gif) | **Resource design and error bodies**<br>Verbs in URLs, 200 with error text, many error shapes<br>[GIF](problems/rest-resource-design.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/rest-resource-design/index.html) |
| [<img src="../problems/websocket-fleet/still.png" width="240" alt="">](problems/websocket-fleet.gif) | **Scaling WebSocket connections**<br>Chat works on one server, breaks on ten<br>[GIF](problems/websocket-fleet.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/websocket-fleet/index.html) |

## Services

| Preview | Use it for |
|---|---|
| [<img src="../problems/timeouts/still.png" width="240" alt="">](problems/timeouts.gif) | **Timeouts**<br>A dependency is slow and threads pile up<br>[GIF](problems/timeouts.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/timeouts/index.html) |
| [<img src="../problems/retries/still.png" width="240" alt="">](problems/retries.gif) | **Retries with backoff and jitter**<br>Failed calls make the outage worse<br>[GIF](problems/retries.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/retries/index.html) |
| [<img src="../problems/idempotency/still.png" width="240" alt="">](problems/idempotency.gif) | **Idempotency**<br>A client retried and the customer paid twice<br>[GIF](problems/idempotency.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/idempotency/index.html) |
| [<img src="../problems/circuit-breaker/still.png" width="240" alt="">](problems/circuit-breaker.gif) | **Circuit breaker**<br>A broken service drags down its callers<br>[GIF](problems/circuit-breaker.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/circuit-breaker/index.html) |
| [<img src="../problems/saga/still.png" width="240" alt="">](problems/saga.gif) | **Saga**<br>One business action spans several services<br>[GIF](problems/saga.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/saga/index.html) |
| [<img src="../problems/scale-up-or-out/still.png" width="240" alt="">](problems/scale-up-or-out.gif) | **Scale up or out**<br>A second instance logs users out at random<br>[GIF](problems/scale-up-or-out.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/scale-up-or-out/index.html) |
| [<img src="../problems/bulkheads/still.png" width="240" alt="">](problems/bulkheads.gif) | **Bulkheads**<br>One slow dependency uses every thread of a shared pool<br>[GIF](problems/bulkheads.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/bulkheads/index.html) |
| [<img src="../problems/object-storage-uploads/still.png" width="240" alt="">](problems/object-storage-uploads.gif) | **Uploads: presigned URLs and chunks**<br>A 2 GB upload through the API fails at 99%<br>[GIF](problems/object-storage-uploads.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/object-storage-uploads/index.html) |
| [<img src="../problems/multi-tenancy/still.png" width="240" alt="">](problems/multi-tenancy.gif) | **Multi-tenancy and noisy neighbours**<br>One tenant's export slows every other tenant<br>[GIF](problems/multi-tenancy.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/multi-tenancy/index.html) |
| [<img src="../problems/thread-pool-sizing/still.png" width="240" alt="">](problems/thread-pool-sizing.gif) | **Thread pool sizing and exhaustion**<br>All 200 threads wait on a slow call, health checks time out<br>[GIF](problems/thread-pool-sizing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/thread-pool-sizing/index.html) |

## Distributed

| Preview | Use it for |
|---|---|
| [<img src="../problems/leader-election/still.png" width="240" alt="">](problems/leader-election.gif) | **Leader election**<br>A second scheduler copy runs every job twice<br>[GIF](problems/leader-election.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/leader-election/index.html) |
| [<img src="../problems/consensus/still.png" width="240" alt="">](problems/consensus.gif) | **Consensus**<br>A confirmed write is gone after the leader crashes<br>[GIF](problems/consensus.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/consensus/index.html) |
| [<img src="../problems/distributed-locks/still.png" width="240" alt="">](problems/distributed-locks.gif) | **Distributed locks**<br>Two workers overwrite each other's update<br>[GIF](problems/distributed-locks.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/distributed-locks/index.html) |
| [<img src="../problems/service-discovery/still.png" width="240" alt="">](problems/service-discovery.gif) | **Service discovery**<br>A deploy moves a service and callers miss it<br>[GIF](problems/service-discovery.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/service-discovery/index.html) |
| [<img src="../problems/cap-theorem/still.png" width="240" alt="">](problems/cap-theorem.gif) | **CAP theorem**<br>The link between two datacenters breaks mid-traffic<br>[GIF](problems/cap-theorem.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cap-theorem/index.html) |
| [<img src="../problems/quorum/still.png" width="240" alt="">](problems/quorum.gif) | **Quorum reads and writes**<br>One node is down and a read returns an old value<br>[GIF](problems/quorum.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/quorum/index.html) |
| [<img src="../problems/two-phase-commit/still.png" width="240" alt="">](problems/two-phase-commit.gif) | **Two-phase commit**<br>A crash between two database commits leaves them inconsistent<br>[GIF](problems/two-phase-commit.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/two-phase-commit/index.html) |
| [<img src="../problems/crdts/still.png" width="240" alt="">](problems/crdts.gif) | **CRDTs: merge without conflicts**<br>Two split replicas both count; one count is lost<br>[GIF](problems/crdts.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/crdts/index.html) |
| [<img src="../problems/gossip-protocol/still.png" width="240" alt="">](problems/gossip-protocol.gif) | **Gossip and failure detection**<br>1,000 nodes must know who is alive<br>[GIF](problems/gossip-protocol.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/gossip-protocol/index.html) |
| [<img src="../problems/logical-clocks/still.png" width="240" alt="">](problems/logical-clocks.gif) | **Logical and vector clocks**<br>Server clocks differ 200 ms, a later write is dropped<br>[GIF](problems/logical-clocks.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/logical-clocks/index.html) |
| [<img src="../problems/multi-region/still.png" width="240" alt="">](problems/multi-region.gif) | **Multi-region: active-passive or active-active**<br>Far users wait 250 ms; one region down is a full outage<br>[GIF](problems/multi-region.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/multi-region/index.html) |

## Cache

| Preview | Use it for |
|---|---|
| [<img src="../problems/cache-eviction/still.png" width="240" alt="">](problems/cache-eviction.gif) | **Cache eviction**<br>One report run pushes the hot keys out of the cache<br>[GIF](problems/cache-eviction.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cache-eviction/index.html) |
| [<img src="../problems/cache-invalidation/still.png" width="240" alt="">](problems/cache-invalidation.gif) | **Cache invalidation**<br>Users keep seeing old values<br>[GIF](problems/cache-invalidation.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cache-invalidation/index.html) |
| [<img src="../problems/thundering-herd/still.png" width="240" alt="">](problems/thundering-herd.gif) | **Thundering herd**<br>One popular key expires and the database spikes<br>[GIF](problems/thundering-herd.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/thundering-herd/index.html) |
| [<img src="../problems/read-through-write-behind/still.png" width="240" alt="">](problems/read-through-write-behind.gif) | **Read-through, write-around, write-behind**<br>App loads the cache; database takes every write<br>[GIF](problems/read-through-write-behind.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/read-through-write-behind/index.html) |
| [<img src="../problems/redis-data-structures/still.png" width="240" alt="">](problems/redis-data-structures.gif) | **Data structures as design tools**<br>Leaderboard sorts all SQL rows on every request<br>[GIF](problems/redis-data-structures.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/redis-data-structures/index.html) |

## Database

| Preview | Use it for |
|---|---|
| [<img src="../problems/consistent-hashing/still.png" width="240" alt="">](problems/consistent-hashing.gif) | **Consistent hashing**<br>One new cache server and everything misses<br>[GIF](problems/consistent-hashing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/consistent-hashing/index.html) |
| [<img src="../problems/connection-pooling/still.png" width="240" alt="">](problems/connection-pooling.gif) | **Connection pooling**<br>Fast queries, but the database runs out of connections<br>[GIF](problems/connection-pooling.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/connection-pooling/index.html) |
| [<img src="../problems/bloom-filter/still.png" width="240" alt="">](problems/bloom-filter.gif) | **Bloom filter**<br>Lookups for missing keys still read the database<br>[GIF](problems/bloom-filter.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/bloom-filter/index.html) |
| [<img src="../problems/change-data-capture/still.png" width="240" alt="">](problems/change-data-capture.gif) | **Change data capture**<br>Search is minutes behind and keeps deleted products<br>[GIF](problems/change-data-capture.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/change-data-capture/index.html) |
| [<img src="../problems/denormalization/still.png" width="240" alt="">](problems/denormalization.gif) | **Denormalization**<br>The busiest page joins four tables on every view<br>[GIF](problems/denormalization.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/denormalization/index.html) |
| [<img src="../problems/indexing/still.png" width="240" alt="">](problems/indexing.gif) | **Indexing**<br>Reads get slower as the table grows<br>[GIF](problems/indexing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/indexing/index.html) |
| [<img src="../problems/transactions/still.png" width="240" alt="">](problems/transactions.gif) | **Transactions and isolation**<br>Two people bought the last item<br>[GIF](problems/transactions.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/transactions/index.html) |
| [<img src="../problems/replication/still.png" width="240" alt="">](problems/replication.gif) | **Replication lag**<br>Users do not see what they just saved<br>[GIF](problems/replication.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/replication/index.html) |
| [<img src="../problems/sharding/still.png" width="240" alt="">](problems/sharding.gif) | **Sharding and hot keys**<br>One shard is on fire, the others are idle<br>[GIF](problems/sharding.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/sharding/index.html) |
| [<img src="../problems/btree-vs-lsm/still.png" width="240" alt="">](problems/btree-vs-lsm.gif) | **B-tree or LSM-tree**<br>Ingest hits thousands of rows/s and the disk drowns<br>[GIF](problems/btree-vs-lsm.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/btree-vs-lsm/index.html) |
| [<img src="../problems/inverted-index/still.png" width="240" alt="">](problems/inverted-index.gif) | **Inverted index**<br>LIKE '%word%' reads every row of the table<br>[GIF](problems/inverted-index.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/inverted-index/index.html) |
| [<img src="../problems/geohash/still.png" width="240" alt="">](problems/geohash.gif) | **Geohash**<br>"Restaurants near me" reads the whole table<br>[GIF](problems/geohash.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/geohash/index.html) |
| [<img src="../problems/unique-ids/still.png" width="240" alt="">](problems/unique-ids.gif) | **Unique ids**<br>A second writer gives two rows the same id<br>[GIF](problems/unique-ids.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/unique-ids/index.html) |
| [<img src="../problems/hot-keys/still.png" width="240" alt="">](problems/hot-keys.gif) | **Hot keys**<br>One viral key overloads the one shard that owns it<br>[GIF](problems/hot-keys.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/hot-keys/index.html) |
| [<img src="../problems/column-store-olap/still.png" width="240" alt="">](problems/column-store-olap.gif) | **Row store or column store**<br>A billion-row sum in the live database<br>[GIF](problems/column-store-olap.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/column-store-olap/index.html) |
| [<img src="../problems/probabilistic-counting/still.png" width="240" alt="">](problems/probabilistic-counting.gif) | **Count-min sketch and HyperLogLog**<br>Distinct counts over billions of events need GBs<br>[GIF](problems/probabilistic-counting.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/probabilistic-counting/index.html) |
| [<img src="../problems/time-series-db/still.png" width="240" alt="">](problems/time-series-db.gif) | **Time-series data**<br>Millions of metric points/s slow a B-tree table<br>[GIF](problems/time-series-db.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/time-series-db/index.html) |
| [<img src="../problems/vector-search/still.png" width="240" alt="">](problems/vector-search.gif) | **Vector search and ANN**<br>Find similar over 100M embeddings takes seconds<br>[GIF](problems/vector-search.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/vector-search/index.html) |
| [<img src="../problems/mvcc/still.png" width="240" alt="">](problems/mvcc.gif) | **MVCC: readers do not block writers**<br>Long report query stalls checkout writes<br>[GIF](problems/mvcc.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/mvcc/index.html) |
| [<img src="../problems/n-plus-one-queries/still.png" width="240" alt="">](problems/n-plus-one-queries.gif) | **The N+1 query problem**<br>A list page runs 101 queries and drains the pool<br>[GIF](problems/n-plus-one-queries.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/n-plus-one-queries/index.html) |
| [<img src="../problems/query-plans/still.png" width="240" alt="">](problems/query-plans.gif) | **Reading a query plan**<br>5 ms in dev, 12 s in production, index unused<br>[GIF](problems/query-plans.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/query-plans/index.html) |
| [<img src="../problems/typeahead-trie/still.png" width="240" alt="">](problems/typeahead-trie.gif) | **Typeahead and prefix search**<br>Search box must suggest in 50 ms on every key<br>[GIF](problems/typeahead-trie.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/typeahead-trie/index.html) |
| [<img src="../problems/write-ahead-log/still.png" width="240" alt="">](problems/write-ahead-log.gif) | **Write-ahead log and crash recovery**<br>A crash halfway leaves the data file corrupt<br>[GIF](problems/write-ahead-log.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/write-ahead-log/index.html) |

## Messaging

| Preview | Use it for |
|---|---|
| [<img src="../problems/pub-sub/still.png" width="240" alt="">](problems/pub-sub.gif) | **Publish/subscribe**<br>Checkout waits for every service it has to notify<br>[GIF](problems/pub-sub.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/pub-sub/index.html) |
| [<img src="../problems/event-sourcing/still.png" width="240" alt="">](problems/event-sourcing.gif) | **Event sourcing**<br>The balance is €50 and nobody can say why<br>[GIF](problems/event-sourcing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/event-sourcing/index.html) |
| [<img src="../problems/cqrs/still.png" width="240" alt="">](problems/cqrs.gif) | **CQRS**<br>Heavy list queries slow down placing orders<br>[GIF](problems/cqrs.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cqrs/index.html) |
| [<img src="../problems/backpressure/still.png" width="240" alt="">](problems/backpressure.gif) | **Backpressure and load shedding**<br>Work arrives faster than you can handle it<br>[GIF](problems/backpressure.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/backpressure/index.html) |
| [<img src="../problems/delivery-guarantees/still.png" width="240" alt="">](problems/delivery-guarantees.gif) | **Queues and delivery guarantees**<br>One bad message blocks the queue<br>[GIF](problems/delivery-guarantees.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/delivery-guarantees/index.html) |
| [<img src="../problems/outbox/still.png" width="240" alt="">](problems/outbox.gif) | **Transactional outbox**<br>The row is saved but the event is lost<br>[GIF](problems/outbox.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/outbox/index.html) |
| [<img src="../problems/queue-vs-stream/still.png" width="240" alt="">](problems/queue-vs-stream.gif) | **Queue or stream**<br>A consumer joins a day late and the messages are gone<br>[GIF](problems/queue-vs-stream.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/queue-vs-stream/index.html) |
| [<img src="../problems/kafka-log/still.png" width="240" alt="">](problems/kafka-log.gif) | **Partitioned log (Kafka)**<br>One consumer falls behind and new readers see nothing<br>[GIF](problems/kafka-log.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/kafka-log/index.html) |
| [<img src="../problems/dead-letter-queue/still.png" width="240" alt="">](problems/dead-letter-queue.gif) | **Dead-letter queue**<br>A poison message is redelivered forever and blocks the queue<br>[GIF](problems/dead-letter-queue.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/dead-letter-queue/index.html) |
| [<img src="../problems/batch-processing/still.png" width="240" alt="">](problems/batch-processing.gif) | **Batch processing: map, shuffle, reduce**<br>One machine needs over a day to scan a 5 TB log<br>[GIF](problems/batch-processing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/batch-processing/index.html) |
| [<img src="../problems/fan-out/still.png" width="240" alt="">](problems/fan-out.gif) | **Fan-out on write or on read**<br>Timeline mixes 500 accounts, some have millions of followers<br>[GIF](problems/fan-out.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/fan-out/index.html) |
| [<img src="../problems/idempotent-consumer/still.png" width="240" alt="">](problems/idempotent-consumer.gif) | **The idempotent consumer (inbox)**<br>Same message arrives twice, customer charged twice<br>[GIF](problems/idempotent-consumer.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/idempotent-consumer/index.html) |
| [<img src="../problems/stream-processing/still.png" width="240" alt="">](problems/stream-processing.gif) | **Stream processing: windows and watermarks**<br>Per-minute counts wrong: events arrive late<br>[GIF](problems/stream-processing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/stream-processing/index.html) |

## Operations

| Preview | Use it for |
|---|---|
| [<img src="../problems/autoscaling/still.png" width="240" alt="">](problems/autoscaling.gif) | **Autoscaling**<br>Traffic triples and the fixed fleet hits 100% CPU<br>[GIF](problems/autoscaling.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/autoscaling/index.html) |
| [<img src="../problems/health-checks/still.png" width="240" alt="">](problems/health-checks.gif) | **Health checks**<br>A hung instance fails half of all requests<br>[GIF](problems/health-checks.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/health-checks/index.html) |
| [<img src="../problems/observability/still.png" width="240" alt="">](problems/observability.gif) | **Observability and SLOs**<br>Nobody can say if it is healthy<br>[GIF](problems/observability.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/observability/index.html) |
| [<img src="../problems/safe-releases/still.png" width="240" alt="">](problems/safe-releases.gif) | **Safe releases: canary**<br>Try a new version on a few users first<br>[GIF](problems/safe-releases.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/safe-releases/index.html) |
| [<img src="../problems/tail-latency/still.png" width="240" alt="">](problems/tail-latency.gif) | **Tail latency**<br>p50 is 30 ms but users say pages are slow<br>[GIF](problems/tail-latency.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/tail-latency/index.html) |
| [<img src="../problems/expand-contract/still.png" width="240" alt="">](problems/expand-contract.gif) | **Expand and contract**<br>A column rename breaks the old version still running<br>[GIF](problems/expand-contract.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/expand-contract/index.html) |
| [<img src="../problems/disaster-recovery/still.png" width="240" alt="">](problems/disaster-recovery.gif) | **Disaster recovery: RPO and RTO**<br>Region lost or table dropped, restore never tested<br>[GIF](problems/disaster-recovery.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/disaster-recovery/index.html) |
| [<img src="../problems/feature-flags/still.png" width="240" alt="">](problems/feature-flags.gif) | **Feature flags and dark launches**<br>Deploying the code also releases it to everyone<br>[GIF](problems/feature-flags.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/feature-flags/index.html) |
| [<img src="../problems/secrets-management/still.png" width="240" alt="">](problems/secrets-management.gif) | **Secrets and rotation**<br>A leaked DB password cannot be changed without downtime<br>[GIF](problems/secrets-management.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/secrets-management/index.html) |
| [<img src="../problems/shuffle-sharding/still.png" width="240" alt="">](problems/shuffle-sharding.gif) | **Cells and shuffle sharding**<br>One bad customer takes down the shared fleet<br>[GIF](problems/shuffle-sharding.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/shuffle-sharding/index.html) |
| [<img src="../problems/chaos-engineering/still.png" width="240" alt="">](problems/chaos-engineering.gif) | **Chaos experiments and game days**<br>Resilience is believed, never tested<br>[GIF](problems/chaos-engineering.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/chaos-engineering/index.html) |
| [<img src="../problems/cold-start-warmup/still.png" width="240" alt="">](problems/cold-start-warmup.gif) | **Cold starts and warm-up**<br>New instance is slow right after it joins<br>[GIF](problems/cold-start-warmup.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/cold-start-warmup/index.html) |
| [<img src="../problems/distributed-tracing/still.png" width="240" alt="">](problems/distributed-tracing.gif) | **Distributed tracing and sampling**<br>Checkout takes 3 s, nine services say they are fine<br>[GIF](problems/distributed-tracing.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/distributed-tracing/index.html) |
| [<img src="../problems/gc-pauses/still.png" width="240" alt="">](problems/gc-pauses.gif) | **Garbage collection pauses and tail latency**<br>p99 jumps to 800 ms every few minutes<br>[GIF](problems/gc-pauses.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/gc-pauses/index.html) |
| [<img src="../problems/graceful-shutdown/still.png" width="240" alt="">](problems/graceful-shutdown.gif) | **Graceful shutdown and connection draining**<br>Every rolling deploy brings a burst of 502s<br>[GIF](problems/graceful-shutdown.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/graceful-shutdown/index.html) |
| [<img src="../problems/slo-error-budgets/still.png" width="240" alt="">](problems/slo-error-budgets.gif) | **SLOs, error budgets and burn-rate alerts**<br>Paged for blips, slow failure unseen, ship-or-fix fights<br>[GIF](problems/slo-error-budgets.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/slo-error-budgets/index.html) |
| [<img src="../problems/strangler-fig/still.png" width="240" alt="">](problems/strangler-fig.gif) | **Strangler fig migration**<br>Ten-year-old monolith must be replaced<br>[GIF](problems/strangler-fig.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/strangler-fig/index.html) |

## Security

| Preview | Use it for |
|---|---|
| [<img src="../problems/api-keys-hmac/still.png" width="240" alt="">](problems/api-keys-hmac.gif) | **API keys and request signing**<br>A partner key leaks in a log and can be replayed<br>[GIF](problems/api-keys-hmac.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/api-keys-hmac/index.html) |
| [<img src="../problems/envelope-encryption/still.png" width="240" alt="">](problems/envelope-encryption.gif) | **Encryption at rest and envelope keys**<br>One master key next to the data; a backup leaks<br>[GIF](problems/envelope-encryption.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/envelope-encryption/index.html) |
| [<img src="../problems/password-storage/still.png" width="240" alt="">](problems/password-storage.gif) | **Password storage and credential stuffing**<br>A database dump leaks and passwords get cracked<br>[GIF](problems/password-storage.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/password-storage/index.html) |
| [<img src="../problems/web-security-basics/still.png" width="240" alt="">](problems/web-security-basics.gif) | **XSS, CSRF and the browser's defences**<br>Comment script steals cookies; forged form edits email<br>[GIF](problems/web-security-basics.gif) · [Live page](https://qunfong.github.io/system-design-animated/problems/web-security-basics/index.html) |

## Trade-offs

| Preview | Use it for |
|---|---|
| [<img src="../tradeoffs/sync-or-async/still.png" width="240" alt="">](tradeoffs/sync-or-async.gif) | **Synchronous or asynchronous**<br>Does the caller need the answer now?<br>[GIF](tradeoffs/sync-or-async.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/sync-or-async/index.html) |
| [<img src="../tradeoffs/sql-or-nosql/still.png" width="240" alt="">](tradeoffs/sql-or-nosql.gif) | **SQL or NoSQL**<br>Which queries do you need, and which guarantees?<br>[GIF](tradeoffs/sql-or-nosql.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/sql-or-nosql/index.html) |
| [<img src="../tradeoffs/cache-aside-or-write-through/still.png" width="240" alt="">](tradeoffs/cache-aside-or-write-through.gif) | **Cache-aside or write-through**<br>Who puts data in the cache, and when?<br>[GIF](tradeoffs/cache-aside-or-write-through.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/cache-aside-or-write-through/index.html) |
| [<img src="../tradeoffs/strong-or-eventual/still.png" width="240" alt="">](tradeoffs/strong-or-eventual.gif) | **Strong or eventual consistency**<br>What happens if someone reads old data?<br>[GIF](tradeoffs/strong-or-eventual.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/strong-or-eventual/index.html) |
| [<img src="../tradeoffs/polling-sse-websockets/still.png" width="240" alt="">](tradeoffs/polling-sse-websockets.gif) | **Polling, server-sent events or WebSockets**<br>How does the client learn that something changed?<br>[GIF](tradeoffs/polling-sse-websockets.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/polling-sse-websockets/index.html) |
| [<img src="../tradeoffs/monolith-or-microservices/still.png" width="240" alt="">](tradeoffs/monolith-or-microservices.gif) | **Modular monolith or microservices**<br>Do teams need to release separately?<br>[GIF](tradeoffs/monolith-or-microservices.gif) · [Live page](https://qunfong.github.io/system-design-animated/tradeoffs/monolith-or-microservices/index.html) |
