// 3. Offers to avoid on a $0 budget (card, paid plan or prepaid credits)
MATCH (o:Offer)-[:REQUIRES]->(r:Requirement {pay: true})
MATCH (o)-[:FROM]->(p:Provider)
WHERE o.status = 'active'
RETURN p.name AS provider, o.name AS offer, collect(r.label) AS needs,
       o.source_url AS source, toString(o.verified_on) AS checked
ORDER BY provider, offer;
