// 1. No-payment routes to one model
// Active offers covering the model that need no card, paid plan or prepaid credits.
// params: $model
MATCH (m:Model {name: $model})<-[:COVERS]-(o:Offer)-[:FROM]->(p:Provider)
WHERE o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
RETURN p.name AS provider, o.name AS offer, o.url AS link,
       o.source_url AS source, toString(o.verified_on) AS checked
ORDER BY provider;
