// Gets a Strava refresh token with permission to read your activities.
// Usage: STRAVA_CLIENT_ID=... STRAVA_CLIENT_SECRET=... npm run strava:token
import { createInterface } from "node:readline/promises";

const id = process.env.STRAVA_CLIENT_ID;
const secret = process.env.STRAVA_CLIENT_SECRET;
if (!id || !secret) {
  console.error("Set STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET first (strava.com/settings/api).");
  process.exit(1);
}

const url = new URL("https://www.strava.com/oauth/authorize");
url.search = new URLSearchParams({
  client_id: id,
  redirect_uri: "http://localhost",
  response_type: "code",
  approval_prompt: "force",
  scope: "activity:read_all",
}).toString();

console.log("1. Open this address and click Authorize:\n\n" + url + "\n");
console.log("2. The browser then goes to a localhost page that does not load. Copy its address.\n");
const rl = createInterface({ input: process.stdin, output: process.stdout });
const pasted = (await rl.question("Paste the address here: ")).trim();
rl.close();

const code = new URL(pasted).searchParams.get("code");
if (!code) {
  console.error("That address has no code parameter.");
  process.exit(1);
}

const res = await fetch("https://www.strava.com/oauth/token", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ client_id: id, client_secret: secret, code, grant_type: "authorization_code" }),
});
const json = await res.json();
if (!res.ok) {
  console.error("Strava refused the code:", json);
  process.exit(1);
}
console.log("\nSTRAVA_REFRESH_TOKEN=" + json.refresh_token);
console.log("\nAdd it, with the client ID and secret, to the Cloudflare Pages project's environment variables.");
