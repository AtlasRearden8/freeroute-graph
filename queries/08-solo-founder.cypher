// 8. Offers a solo founder with no website, VC or money can use
MATCH (o:Offer)-[:FROM]->(p:Provider)
WHERE o.status = 'active'
  AND NOT (o)-[:REQUIRES]->(:Requirement {kind: 'website'})
  AND NOT (o)-[:REQUIRES]->(:Requirement {kind: 'vc_referral'})
  AND NOT (o)-[:REQUIRES]->(:Requirement {pay: true})
RETURN p.name AS provider, o.name AS offer, o.kind AS kind, o.source_url AS source
ORDER BY provider, offer;
