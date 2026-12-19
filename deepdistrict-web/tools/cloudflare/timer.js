// DeepDistrict timer: once a minute, wakes the DeepDistrict server so past lessons are recorded and
// lesson summaries / reminders go out on time (the free server has no clock of its own).
// It only calls /api/tick (no key, no data): calling it more often does nothing extra.
const ORIGIN = "https://deepdistrict.pythonanywhere.com";
async function wake() {
  const r = await fetch(ORIGIN + "/api/tick", { headers: { "User-Agent": "deepdistrict-timer" } });
  if (r.status === 404) await fetch(ORIGIN + "/api/status", { headers: { "User-Agent": "deepdistrict-timer" } });  // server not updated yet
  return r.status;
}
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(wake()); },
  async fetch() { return new Response("DeepDistrict timer: runs every minute.", { headers: { "content-type": "text/plain; charset=utf-8" } }); }
};
