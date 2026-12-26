# Private HTTPS and push test

The currently enrolled test server is at **https://192.168.4.53:8443** on the Mac’s private network. It listens on a single private interface and requires TLS 1.3. The workspace and its API require an enrolled client certificate, and private data also requires app sign-in. In worker bootstrap mode the exact static GET or HEAD request to `/sw.js` is available over LAN HTTPS without a client certificate, so a background browser can load its worker without a certificate picker. The script contains no family data. No public tunnel or public deployment is involved. The database contains fictional records.

## Enrol a physical device

1. Put the Mac and the test device on the same trusted network. Keep the Mac and LifeLog server running.
2. Transfer `root.cer` and the device's own `.p12` from `.private/push-lan` using a trusted direct transfer. Use its matching passphrase from that directory. Keep the client identity, its passphrase and the fictional workspace access key private. Never transfer `root.key`, `server.key`, another device's identity, or the database.
3. On iPhone or iPad, install the root and client identity through the device's profile settings, then turn on full trust for the test root under **Settings → General → About → Certificate Trust Settings**. On Android, install the root as a CA certificate and the matching PKCS#12 as a user certificate. Settings names vary. On desktop, import the root and a dedicated client identity into the browser or operating system certificate stores.
4. Open the HTTPS address. Select the LifeLog client identity if prompted. Unlock with the fictional access key in `workspace-access.key`. On iPhone and iPad, add the site to the Home Screen, then open the installed app. On Android, use a Chrome profile that supports Web Push.
5. In **Care Planner → Reminder alerts**, choose **Enable push notifications**, then **Test with LifeLog closed**. Close the LifeLog tab or app normally without signing out or force-stopping the browser. Wait about a minute, then check your device’s notification centre. On reopening, choose **Check background test** to distinguish provider acceptance from a service worker display receipt. Keep the Mac online. Repeat on iPhone, Android and desktop.
6. Confirm normal reminders by scheduling a fictional reminder and repeating the closed-app check. Testing explicitly bypasses quiet hours. Normal reminders respect them. Push stops when you lock the workspace, revoke the session, or go an hour without authenticated activity. Do not use this setup for clinical or time-critical reminders.

The test CA expires after 90 days and the server and device certificates expire after 30 days. Remove test identities and root trust from devices when finished. Removing a fingerprint from the allowlist revokes app access. Keep the local CA private. The address is tied to the current network and certificate. When the Mac’s IP changes or the server leaf expires, run `node scripts/private-https.mjs renew .private/push-lan PRIVATE_IP` and restart the listener with that address. This reuses the existing CA, so devices can keep their existing root trust.

See [Apple's certificate trust instructions](https://support.apple.com/en-us/102390) and [LifeLog reminder delivery](./reminder-push.md).

## Restart locally

From the standalone project, build the web app with `npm run build:web`. Start the listener using the currently certified LAN address and the existing test data directory.

```sh
LIFELOG_LAN_IP=192.168.4.53 PORT=8443 \
LIFELOG_TLS_CERT=.private/push-lan/server.pem \
LIFELOG_TLS_KEY=.private/push-lan/server.key \
LIFELOG_CLIENT_CA=.private/push-lan/root.pem \
LIFELOG_DEVICE_ALLOWLIST=.private/push-lan/device-allowlist.txt \
LIFELOG_PUSH_WORKER_BOOTSTRAP=1 \
LIFELOG_DATA=.private/push-lan/demo \
LIFELOG_PUSH_SUBJECT=https://github.com/U1-AU/lifelog-care/issues \
npm run start:trusted
```

On iOS and iPadOS 18.4 or newer, LifeLog uses Declarative Web Push when the browser exposes it. A notification can display even if there is no worker receipt. Older iOS versions with Home Screen Web Push, Android and desktop browsers can use the worker. Keep OS and browser notifications enabled. Never use a browser certificate warning bypass to enrol a real device. [WebKit's Declarative Web Push documentation](https://webkit.org/blog/16535/meet-declarative-web-push/)

## Verification

The renewed LAN certificate was verified directly. An unenrolled client could retrieve `/sw.js` and was denied the workspace and API. In a separate desktop Chrome profile against the loopback demo, a real provider subscription delivered the scheduled test with every LifeLog tab closed. After reopening, the worker’s stored display receipt matched the test. Physical iPhone and Android delivery and a desktop notification from an enrolled LAN browser still need a separate check.
