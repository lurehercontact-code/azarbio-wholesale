// AzarBio-only adapter archived from the tested production candidate. No secrets.
export function createAzarBioAdmission({legacy,submitterIdentity,one,fail,q,id,active,recordAttempt}){
const admitSubmitter=legacy,attempt2=recordAttempt;
async function admitSubmitterAzarBio(env, source, b, { verify = fetch, now = Date.now() } = {}) {
  const db = env.DB, v = await submitterIdentity(db, source, b);
  if (!v) return null;
  if (typeof b.event_id !== "string" || !/^[A-Za-z0-9_-]{8,100}$/.test(b.event_id)) fail(400, "Identifiant de requ\xEAte requis");
  const blocked = await one(db, "SELECT id FROM submitter_blocks WHERE source_id=? AND " + active + " AND ((target_type='device' AND target_hash=?) OR (target_type='ip' AND target_hash=? AND ?!='')) LIMIT 1", source.id, now, v.device_hash, v.ip_hash, v.ip_hash);
  if (blocked) {
    await attempt2(db, source, b, v, "blocked", now);
    fail(403, "submitter_blocked");
  }
  const kind = b.capture_mode === "abandoned" ? "cart" : "order";
  const saved = await one(db, "SELECT id FROM active_orders WHERE source_id=? AND external_id=? AND kind='order'", source.id, b.event_id);
  if (saved) return v;
  const admitted = await one(db, "SELECT id FROM submitter_attempts WHERE source_id=? AND event_id=? AND kind=? AND decision='admitted'", source.id, b.event_id, kind);
  if (admitted) return v;
  const risk = await one(db, "SELECT COUNT(DISTINCT o.id) count FROM order_submitters s JOIN active_orders o ON o.id=s.order_id WHERE s.source_id=? AND (s.device_hash=? OR (s.ip_hash=? AND ?!='')) AND o.confirmation IN ('Fake','Num\xE9ro erron\xE9','Pas s\xE9rieux') AND s.captured_at>?", source.id, v.device_hash, v.ip_hash, v.ip_hash, now - 12096e5);
  const count = await one(db, "SELECT COUNT(*) count FROM submitter_attempts WHERE source_id=? AND device_hash=? AND kind='order' AND decision='admitted' AND created_at>?", source.id, v.device_hash, now - 6e5);
  const azarbio = source.brand_id === "azarbio";
  const turnstileSecret = azarbio ? env.AZARBIO_TURNSTILE_SECRET_KEY : env.TURNSTILE_SECRET_KEY;
  const turnstileSitekey = azarbio ? env.AZARBIO_TURNSTILE_SITE_KEY : env.TURNSTILE_SITE_KEY;
  const risky = kind === "order" && (risk.count > 0 || count.count >= 3);
  if (risky && azarbio && (!turnstileSecret || !turnstileSitekey)) fail(503, "challenge_unavailable");
  if (risky && turnstileSecret && turnstileSitekey) {
    if (typeof b.turnstile_token !== "string" || !b.turnstile_token || b.turnstile_token.length > 2048) {
      await attempt2(db, source, b, v, "challenge", now);
      throw Object.assign(new Error("challenge_required"), { status: 403, sitekey: turnstileSitekey });
    }
    let answer;
    try {
      const r = await verify("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ secret: turnstileSecret, response: b.turnstile_token }), signal: AbortSignal.timeout(8e3) });
      answer = await r.json();
    } catch {
      fail(503, "challenge_unavailable");
    }
    const expected = new URL(source.url).hostname;
    if (!answer.success || !(azarbio ? ["azarbio.store", "www.azarbio.store"].includes(answer.hostname) : answer.hostname === expected) || answer.action !== "order") {
      await attempt2(db, source, b, v, "challenge_failed", now);
      throw Object.assign(new Error("challenge_required"), { status: 403, sitekey: turnstileSitekey });
    }
  }
  const op = id(), limit = kind === "order" ? 6 : 60, ipLimit = kind === "order" ? 30 : 180;
  try {
    await db.batch([
      q(db, "INSERT INTO guards VALUES(?,CASE WHEN (SELECT COUNT(*) FROM submitter_attempts WHERE source_id=? AND device_hash=? AND kind=? AND decision='admitted' AND created_at>?)<? AND (?='' OR (SELECT COUNT(*) FROM submitter_attempts WHERE source_id=? AND ip_hash=? AND kind=? AND decision='admitted' AND created_at>?)<?) THEN 1 ELSE 0 END)", op, source.id, v.device_hash, kind, now - 6e5, limit, v.ip_hash, source.id, v.ip_hash, kind, now - 6e5, ipLimit),
      q(db, "INSERT INTO submitter_attempts(source_id,event_id,kind,device_hash,ip_hash,decision,created_at) VALUES(?,?,?,?,?,'admitted',?) ON CONFLICT(source_id,event_id,kind) DO UPDATE SET decision='admitted',created_at=excluded.created_at", source.id, b.event_id, kind, v.device_hash, v.ip_hash, now),
      q(db, "DELETE FROM guards WHERE id=?", op)
    ]);
  } catch (e) {
    if (/guards|CHECK constraint/.test(e.message)) {
      await attempt2(db, source, b, v, "rate_limited", now);
      fail(429, "submitter_rate_limited");
    }
    throw e;
  }
  return v;
}

async function admitSubmitterByBrand(env,source,payload,options){
  if(source.brand_id==='azarbio')return admitSubmitterAzarBio(env,source,payload,options);
  return admitSubmitter(env,source,payload,options);
}

return admitSubmitterByBrand;
}
