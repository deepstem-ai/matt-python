// DeepDistrict — Cloudflare Worker (free plan) that serves the website at the centre's own domain.
// Visitors stay on https://deepdistrict.si ; the pages come from the DeepDistrict server on PythonAnywhere.
// Paste this whole file into Cloudflare -> Workers & Pages -> (worker) -> Edit code -> Deploy.
// Change only the two lines below if the addresses ever change.
// Timer (r77.036): Settings -> Variables and Secrets -> add a Secret named CRON_URL = the "timer link" from the back office
// (LINE settings), then Settings -> Trigger events -> Cron Triggers -> "* * * * *" (every minute). The worker then opens
// the timer link every minute, so lessons are recorded and parents get the lesson summary a minute after the lesson ends.
const ORIGIN = "deepdistrict.pythonanywhere.com";   // where DeepDistrict runs
const HOME = "deepdistrict.si";                     // the address people see (www.deepdistrict.si comes here too)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== HOME) {                     // www.deepdistrict.si (and anything else) -> https://deepdistrict.si
      url.hostname = HOME; url.protocol = "https:"; url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    const target = new URL(url.pathname + url.search, "https://" + ORIGIN);
    const headers = new Headers(request.headers);
    for (const h of ["X-Forwarded-For", "X-Real-IP", "Forwarded", "X-Forwarded-Server"]) headers.delete(h);   // visitors cannot fake these
    headers.set("X-Forwarded-Host", HOME);
    headers.set("X-Forwarded-Proto", "https");
    // r77.042: tell the server who the visitor is, so one person's wrong passwords never lock everyone out
    headers.set("X-DD-Visitor", request.headers.get("CF-Connecting-IP") || "");
    if (env && env.EDGE_KEY) headers.set("X-DD-Edge", env.EDGE_KEY); else headers.delete("X-DD-Edge");
    headers.delete("Host");
    const init = { method: request.method, headers, redirect: "manual" };
    if (!["GET", "HEAD"].includes(request.method)) init.body = await request.arrayBuffer();
    const res = await fetch(target, init);
    const out = new Response(res.body, res);       // same status, headers (cookies included) and body
    const loc = out.headers.get("Location");
    if (loc) out.headers.set("Location", loc.split("https://" + ORIGIN).join("https://" + HOME).split("http://" + ORIGIN).join("https://" + HOME));
    return out;
  },
  async scheduled(event, env, ctx) {
    if (!env.CRON_URL) return;                       // no timer link saved yet: nothing to do
    const u = new URL(env.CRON_URL); u.protocol = "https:"; u.hostname = ORIGIN;   // straight to the server (not through this worker)
    ctx.waitUntil(fetch(u.toString(), { headers: { "User-Agent": "DeepDistrict-timer" } }).catch(() => {}));
  },
};
