// 10. Show your work: every fact behind one offer
// params: $offer
MATCH (o:Offer {name: $offer})-[:FROM]->(p:Provider)
OPTIONAL MATCH (o)-[:HAS_LIMIT]->(l:Limit)
OPTIONAL MATCH (o)-[:REQUIRES]->(r:Requirement)
RETURN o.name AS offer, p.name AS provider, o.status AS status,
       o.source_url AS source, toString(o.verified_on) AS checked, o.notes AS notes,
       collect(DISTINCT l.kind + ': ' + toString(l.value) + ' ' + l.unit +
               CASE WHEN l.model IS NULL THEN '' ELSE ' (' + l.model + ')' END) AS limits,
       collect(DISTINCT r.label) AS requirements;
