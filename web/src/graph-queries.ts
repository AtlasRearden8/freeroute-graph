// Neighbourhood queries for the graph view. Each returns edges as rows {a, al, t, b, bl}.
export const MODEL_NEIGHBOURHOOD = `
MATCH (m:Model {name: $name})-[:CAN]->(c:Capability)
RETURN m.name AS a, 'Model' AS al, 'CAN' AS t, c.name AS b, 'Capability' AS bl
UNION
MATCH (m:Model {name: $name})<-[:COVERS]-(o:Offer)
WHERE o.status = 'active'
RETURN o.name AS a, 'Offer' AS al, 'COVERS' AS t, m.name AS b, 'Model' AS bl
UNION
MATCH (m:Model {name: $name})<-[:COVERS]-(o:Offer)-[:FROM]->(p:Provider)
WHERE o.status = 'active'
RETURN o.name AS a, 'Offer' AS al, 'FROM' AS t, p.name AS b, 'Provider' AS bl
UNION
MATCH (m:Model {name: $name})<-[:COVERS]-(o:Offer)-[:REQUIRES]->(r:Requirement)
WHERE o.status = 'active'
RETURN o.name AS a, 'Offer' AS al, 'REQUIRES' AS t, r.kind AS b, 'Requirement' AS bl`;

export const OFFER_NEIGHBOURHOOD = `
MATCH (o:Offer {name: $name})-[:FROM]->(p:Provider)
RETURN o.name AS a, 'Offer' AS al, 'FROM' AS t, p.name AS b, 'Provider' AS bl
UNION
MATCH (o:Offer {name: $name})-[:COVERS]->(m:Model)
RETURN o.name AS a, 'Offer' AS al, 'COVERS' AS t, m.name AS b, 'Model' AS bl
UNION
MATCH (o:Offer {name: $name})-[:COVERS]->(m:Model)-[:CAN]->(c:Capability)
RETURN m.name AS a, 'Model' AS al, 'CAN' AS t, c.name AS b, 'Capability' AS bl
UNION
MATCH (o:Offer {name: $name})-[:REQUIRES]->(r:Requirement)
RETURN o.name AS a, 'Offer' AS al, 'REQUIRES' AS t, r.kind AS b, 'Requirement' AS bl
UNION
MATCH (o:Offer {name: $name})-[:HAS_LIMIT]->(l:Limit)
RETURN o.name AS a, 'Offer' AS al, 'HAS_LIMIT' AS t,
       toString(l.value) + ' ' + l.unit + CASE WHEN l.model IS NULL THEN '' ELSE ' · ' + l.model END AS b,
       'Limit' AS bl`;

export const PAY_OFFERS = `
MATCH (o:Offer)-[:REQUIRES]->(:Requirement {pay: true}) RETURN DISTINCT o.name AS name`;
