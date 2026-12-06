// 11. Bonus, hybrid search: vector match on what you need, then graph traversal to free routes.
// Vector dims: chat, code, vision, embeddings, tool_use, speech_to_text
// params: $need (list of 6 floats)
MATCH (m:Model)
SEARCH m IN (VECTOR INDEX model_caps FOR vector($need, 6, FLOAT32) LIMIT 8) SCORE AS score
MATCH (m)<-[:COVERS]-(o:Offer)-[:FROM]->(p:Provider)
WHERE o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
RETURN m.name AS model, round(score * 100) / 100 AS match, p.name AS provider,
       o.name AS offer, o.source_url AS source
ORDER BY match DESC, model;
