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

// Hero: every offer that covers one model, with what it asks for and its caps (the catch).
// Retired offers stay in the answer so the page can show them as ended.
export const MODEL_ROUTES = `
MATCH (m:Model {name: $name})<-[:COVERS]-(o:Offer)-[:FROM]->(p:Provider)
OPTIONAL MATCH (o)-[:REQUIRES]->(r:Requirement)
WITH m, o, p, collect(DISTINCT r.label) AS asks,
     collect(DISTINCT CASE WHEN r.pay THEN r.label END) AS pays
OPTIONAL MATCH (o)-[:HAS_LIMIT]->(l:Limit)
WHERE l.model IS NULL OR l.model = m.name
RETURN p.name AS provider, o.name AS offer, o.status AS status, o.url AS link,
       o.source_url AS source, toString(o.verified_on) AS checked, o.notes AS notes,
       asks, pays, collect(DISTINCT toString(l.value) + ' ' + l.unit) AS limits
ORDER BY CASE o.status WHEN 'active' THEN 0 ELSE 1 END, size(pays), provider`;
