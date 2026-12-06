// 4. Daily request budget per model across no-payment offers
// A limit with a model property only counts for that model.
MATCH (m:Model)<-[:COVERS]-(o:Offer)-[:HAS_LIMIT]->(l:Limit {kind: 'requests_per_day'})
WHERE o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
  AND (l.model IS NULL OR l.model = m.name)
RETURN m.name AS model, sum(l.value) AS daily_requests, collect(DISTINCT o.name) AS offers
ORDER BY daily_requests DESC, model;
