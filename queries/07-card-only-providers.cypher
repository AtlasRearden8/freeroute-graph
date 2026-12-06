// 7. Providers where every active offer needs payment
MATCH (p:Provider)<-[:FROM]-(o:Offer)
WHERE o.status = 'active'
WITH p, collect(o) AS offers
WHERE all(x IN offers WHERE (x)-[:REQUIRES]->(:Requirement {pay: true}))
RETURN p.name AS provider, [x IN offers | x.name] AS offers
ORDER BY provider;
