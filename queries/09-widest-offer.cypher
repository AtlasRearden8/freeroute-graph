// 9. Which single offer opens the most models
MATCH (o:Offer)-[:COVERS]->(m:Model)
WHERE o.status = 'active'
RETURN o.name AS offer, count(m) AS models,
       NOT (o)-[:REQUIRES]->(:Requirement {pay: true}) AS free_to_start
ORDER BY models DESC, offer LIMIT 5;
