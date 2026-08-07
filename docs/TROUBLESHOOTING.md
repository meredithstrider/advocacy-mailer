# Troubleshooting

The three problems people actually hit, in the order they hit them.

---

## 1 · Your mail security filter flags the digest

**Cause.** Almost never the script. Read the warning banner: it will name a display name over a
sending address that does not match it. Mail security products (IRONSCALES, Abnormal, Proofpoint,
Defender and others) keep a behavioural profile of every internal sender. A real internal address
arriving under an unfamiliar display name is the textbook display-name impersonation pattern, and
it is the most common phishing technique there is. The filter is doing its job.

**Fix.** In the **Config** tab, confirm `SenderName` is **blank**. Mail then arrives under the
sending account's own identity, matching the profile your filter already trusts.

Run **Advocacy > Reload settings and wording**, then send yourself a preview.

**Two things already handled in the code**, in case you are comparing against an older copy:

- Every email carries a plain text part alongside the HTML. HTML-only mail scores worse with
  essentially every filter, and some weight it heavily.
- The hidden inbox-preview line uses `display:none` only. White 1px text has been a spam
  heuristic for twenty years.

**If it still flags after that,** the remaining trigger is the `script.google.com` link, and that
needs IT rather than code. Ask them to do one of these:

- Add the sending address to the impersonation-protection exclusion list
- Allowlist the `script.google.com` domain for outbound-clicked links

**The better long-term answer** is a dedicated account. Create something like
`advocacy@yourdomain.com`, set its Google profile name to the name you want on the mail, and
rebuild the Sheet while signed in as that account. The display name and the account then genuinely
match, there is no mismatch to detect, and the program does not live in a personal mailbox. About
20 minutes to redo.

---

## 2 · The Share button opens a blank Google page

Ranked by how often each one turns out to be the cause.

**A. The deployment is running old code.** This is the usual answer. Apps Script does not publish
edits automatically. If you deployed before creating `Handoff.html`, or before the latest
`Code.gs`, the live URL is still serving the old version and cannot render the page.

In the **Script tab**: **Deploy > Manage deployments**, click the **pencil icon**, set **Version**
to **New version**, click **Deploy**. The URL does not change. Do this after every code paste.

**B. Confirm the deployment independently.** Paste your `/exec` URL into a browser with nothing
after it:

```
https://script.google.com/macros/s/YOUR_ID/exec
```

You should see "Deployment is live" and a table showing how many posts and people it can see,
plus whether it found `Handoff.html`.

- **Status page loads** → the deployment is fine and the problem is in the link. Go to C.
- **Error or blank** → the deployment is broken. Redo A, and check `Handoff` is spelled exactly
  that way in the Files panel: capital H, and no `.html` typed by you.

The status page also prints a real working share link. Click it. If that works but the one in
your email does not, the email link is being altered, which is D.

**C. Wrong URL in Config.** It must end in `/exec`, never `/dev`. The `/dev` URL only works for
you while signed in and is not a real deployment. Recopy from **Deploy > Manage deployments**.

**D. A link scanner is rewriting the URL.** Mail gateway URL protection replaces links in inbound
mail with a scanner address that fetches the page first. If your filter already flagged the
message, its link protection is likely active on it too.

Check: when the blank window opens, look at the address bar. If the domain is not
`script.google.com`, the link was rewritten and the scanner is failing to render it. Fix issue 1
first, because a message that is no longer flagged usually stops being rewritten.

**E. Access is too narrow.** **Deploy > Manage deployments > pencil**. "Who has access" must be
**Anyone**. Anything narrower makes everyone but you hit a sign-in wall.

---

## 3 · The logo does not appear

You are seeing the text wordmark, which is the fallback. So `LogoURL` in **Config** is either
empty, or you set it and have not run **Advocacy > Reload settings and wording** since. Settings
are cached for five minutes.

**Do not use a Google Drive link.** Drive image links work in a browser and fail in email. Gmail,
Outlook and Apple Mail fetch images through their own proxies, and Drive frequently refuses those
requests. Any Drive URL here will show a broken image for most of your team.

Note that this is the opposite of the ImageURL column in the Content tab, where Drive links are
converted automatically. That conversion is for post images rendered inside the tool, not for the
logo in an email.

**Use a URL already hosted on your own website.** Open your site, right-click the logo in the
header, choose **Copy image address**, and paste that into `LogoURL`.

Requirements:

- Starts with `https://`
- Loads in a private browsing window with no login
- PNG or SVG, white or transparent background
- At least 48px tall, since it renders at 24px and needs to stay sharp on retina screens
- Not behind a CDN that blocks hotlinking

**Test it properly.** Paste the URL into a private window. If it loads there with no sign-in, it
will load in email.

Then: paste into `LogoURL`, run **Advocacy > Reload settings and wording**, and send a preview.

**Expect it to be hidden at first anyway.** Outlook and many corporate clients block remote images
until the reader clicks "download pictures". That is why the alt text is set to your company name,
so a blocked logo still reads as the company rather than an empty box.

---

## Order to work through

1. Paste the current `Code.gs`. Save.
2. **Deploy > Manage deployments > pencil > Version: New version > Deploy.**
3. Open the bare `/exec` URL. Confirm the status page.
4. Click the test share link on that page. Confirm LinkedIn opens.
5. Set `LogoURL` to a URL on your own site. Confirm `SenderName` is blank.
6. **Advocacy > Reload settings and wording.**
7. **Advocacy > Send me a preview.**

If the filter still flags it at step 7, the code side is clean and it is an allowlist conversation
with IT.

One caveat on step 7: a message from your account to your own account is itself a strong
impersonation signal, and that is exactly what a self-preview produces. Use
**Advocacy > Send a test to someone else** and ask a colleague before escalating.
