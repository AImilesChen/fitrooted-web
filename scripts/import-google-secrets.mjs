// Import a Google OAuth download directly into the intended Worker's secrets.
// Values are sent over stdin, never command-line arguments or generated files.
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const credentialPath = process.argv[2];
const checkOnly = process.argv.includes('--check');
if (!credentialPath) { console.error('Provide the local Google credential JSON path.'); process.exit(1); }
let web, text, pasted = false;
try { text = readFileSync(credentialPath, 'utf8').replace(/^\uFEFF/, ''); }
catch { console.error('Unable to read the credential file. No contents were printed.'); process.exit(1); }
try { web = JSON.parse(text).web; }
catch {
  const ids = text.match(/[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com/g) || [];
  const secrets = text.match(/GOCSPX-[A-Za-z0-9_-]+/g) || [];
  if (ids.length !== 1 || secrets.length !== 1) { console.error('Cannot unambiguously identify one credential pair.'); process.exit(1); }
  web = {client_id:ids[0], client_secret:secrets[0]}; pasted = true;
}
if (!web || typeof web.client_id !== 'string' || !web.client_id.endsWith('.apps.googleusercontent.com') || typeof web.client_secret !== 'string' || !web.client_secret.trim()) {
  console.error('A Web application credential with a client ID and secret is required.'); process.exit(1);
}
if (!pasted && (!Array.isArray(web.redirect_uris) || !web.redirect_uris.includes('https://fitrooted.com/api/auth/callback/google'))) {
  console.error('The credential must include https://fitrooted.com/api/auth/callback/google.'); process.exit(1);
}
console.log(pasted ? 'One credential pair identified. Callback metadata absent; live callback verification remains required. Values withheld.' : 'Web credential structure and FitRooted callback validated. Values withheld.');
if (checkOnly) process.exit(0);
const cwd = fileURLToPath(new URL('../', import.meta.url));
const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const env = {...process.env, CLOUDFLARE_ACCOUNT_ID:'77bc392d46985cd3425691358f5e8a77', WRANGLER_SEND_METRICS:'false'};
const imported = spawnSync(process.execPath, [wrangler, 'secret', 'bulk', '--name', 'fitrooted-web'], {
  cwd, env, input: JSON.stringify({GOOGLE_CLIENT_ID:web.client_id, GOOGLE_CLIENT_SECRET:web.client_secret}),
  encoding:'utf8', timeout:120000, windowsHide:true, maxBuffer:1024*1024,
});
if (imported.error || imported.status !== 0) {
  console.error('Secret import did not complete successfully. Tool output withheld to protect credentials; inspect account permissions before retrying.');
  process.exit(1);
}
console.log('Cloudflare accepted the Google secret import for fitrooted-web.');
const listed = spawnSync(process.execPath, [wrangler, 'secret', 'list', '--name', 'fitrooted-web'], {
  cwd, env, encoding:'utf8', timeout:60000, windowsHide:true, maxBuffer:1024*1024,
});
let names = [];
try { names = JSON.parse(listed.stdout).map(item => item.name); } catch { /* Never print raw output. */ }
if (listed.status !== 0 || !['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'].every(name=>names.includes(name))) {
  console.error('Import accepted, but secret-name verification is incomplete. Do not assume login is active.'); process.exit(2);
}
console.log('Verified secret names: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. Login activation remains a separate step.');
