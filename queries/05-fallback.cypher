// 5. Fallback: other no-payment models that share a capability
// params: $model
MATCH (m:Model {name: $model})-[:CAN]->(c:Capability)<-[:CAN]-(alt:Model)
MATCH (alt)<-[:COVERS]-(o:Offer)-[:FROM]->(p:Provider)
WHERE alt <> m
  AND o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
RETURN c.name AS capability, alt.name AS fallback, p.name AS provider,
       o.name AS offer, o.source_url AS source
ORDER BY capability, fallback;
