// 6. Stale facts to re-check (checked more than 30 days before $today)
// params: $today (ISO date string, e.g. '2026-12-01')
MATCH (o:Offer)
WHERE o.verified_on < date($today) - duration('P30D')
RETURN o.name AS offer, toString(o.verified_on) AS last_checked, o.source_url AS recheck_here
ORDER BY last_checked, offer;
