// 2. Every no-payment model that can do a task
// params: $capability
MATCH (c:Capability {name: $capability})<-[:CAN]-(m:Model)<-[:COVERS]-(o:Offer)
WHERE o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
RETURN DISTINCT m.name AS model, collect(DISTINCT o.name) AS offers
ORDER BY model;
