# 📣 Advocacy Mailer

A free employee advocacy tool that runs entirely inside Google Workspace. No accounts, no
logins, no database, no hosting, no monthly fee.

Employee advocacy platforms cost real money, and most of what you pay for is a content library,
a share button and a leaderboard. If your team already has Google Workspace, you can have those
three things for nothing.

## ⚙️ How it works

Every Monday, each person on your roster gets an email containing this week's posts with the
copy already written. Under each post is a Share button.

Tapping it opens a page with the post text and a single button. Tapping that copies the text,
records the share, and opens LinkedIn. They paste and post.

Two taps from inbox to composer. Nobody signs into anything.

Behind it, a Google Sheet holds the content library, the roster, the share log and every
configurable string. Google Apps Script sends the mail on a weekly trigger and serves the share
page. That is the entire system.

## ✨ What you get

- 📚 **Content library** in a spreadsheet tab. Add a row, it goes out Monday.
- 🎲 **Multiple copy variants per post**, selectable on the share page. Which one is preselected
  varies per person, so fifty colleagues do not post identical text.
- 🏆 **Leaderboard**, all time or monthly, embedded in every email with the reader's own position
  pinned even when they rank below the cut.
- 📊 **Executive summary email** for anyone marked `exec`: participation rate, most-shared posts,
  standings, no share buttons.
- ✏️ **Every string editable** from a Copy tab. Greeting, button labels, encouragement lines, the
  lot. No code changes to reword anything.
- 🎨 **Brandable** from a Config tab. Logo, colors, sender name, send day.

## 🚧 What it does not do

Worth knowing before you invest an afternoon.

**It cannot post on anyone's behalf.** LinkedIn's share URL accepts a page URL and nothing else.
Prefilling text or attaching an image programmatically requires the Community Management API,
which is a partner application with no guaranteed approval. This tool copies text to the
clipboard instead.

**It counts intent, not confirmation.** A share is recorded when someone copies the text and
opens LinkedIn. Whether they actually posted is unknowable without API access. Each post counts
once per person, so repeat clicks cannot inflate the numbers.

**Images do not auto-attach.** If a post has a link, LinkedIn builds its preview card from that
page's Open Graph tags, which is the good case. Native image posts require a manual attach.

**Tracking links can trip security filters.** Enterprise mail gateways may rewrite or block
`script.google.com` links. Setting `TrackShares` to `no` removes them entirely, at the cost of
the leaderboard.

## ✅ Requirements

Google Workspace. Consumer Gmail works but caps you at 100 recipients per day, versus 1,500 on
Workspace.

## 🚀 Setup

Click-by-click walkthrough in [docs/QUICKSTART.md](docs/QUICKSTART.md). About 20 minutes.
Concepts and settings reference in [docs/SETUP.md](docs/SETUP.md).

Short version:

1. New Google Sheet, then **Extensions > Apps Script**
2. Paste `src/Code.gs` over the default file
3. Add an HTML file named exactly `Handoff`, paste in `src/Handoff.html`
4. Reload the Sheet, run **Advocacy > Create tabs**, approve permissions
5. Fill in the Roster, Content and Config tabs
6. **Deploy > New deployment > Web app**, execute as Me, access Anyone
7. Paste the `/exec` URL into Config as `AppURL`
8. **Advocacy > Schedule weekly digest**

⚠️ After any code change, redeploy with **Manage deployments > pencil > Version: New version**.
Creating another New deployment issues a different URL and is the most common way to get
confused.

## 🎛️ Configuration

All in the Config tab.

| Key | Default | Purpose |
|---|---|---|
| `CompanyName` | Your Company | Wordmark when no logo is set |
| `LogoURL` | | Public https URL. Not a Drive link, mail clients block those |
| `LogoWidth` / `LogoHeight` | 120 / 24 | Explicit px. Outlook ignores `auto` |
| `BrandPrimary` | `#000000` | Headlines and rules |
| `BrandAccent` | `#a67d66` | Buttons and highlights. Hover states derive from it |
| `SenderName` | *(blank)* | Leave blank. See deliverability below |
| `DigestSubject` | New posts ready to share | Subject of the staff digest |
| `ExecSubject` | Advocacy: weekly summary | Subject of the exec summary |
| `DigestDay` / `DigestHour` | MONDAY / 8 | |
| `TrackShares` | yes | `no` removes the share page and leaderboard |
| `LeaderboardScope` | alltime | or `monthly` |
| `UseEmoji` | yes | `no` strips medals and emoji |
| `AppURL` | | The deployed `/exec` URL |

## 📑 Sheet structure

**Content** — one row per post: `PostID`, `Status`, `PublishDate`, `Title`, `LinkURL`,
`ImageURL`, `Variant1` through `Variant5`, `Hashtags`. Anything dated in the last seven days
goes into the next digest.

**Roster** — `Email`, `Name`, `Role`, `Token`, `Active`. Set Role to `exec` for summary
recipients. Leave Token blank, the script generates it.

**Config** — `Key`, `Value`.

**Copy** — `Key`, `Text`, `What it is`. Every sentence the tool sends. `{first}`, `{count}`,
`{month}`, `{rank}`, `{gap}`, `{shares}` and `{n}` are substituted at send time.

**Shares** — append-only log. Do not edit.

## 📬 Deliverability

Two things matter more than anything else.

**Leave `SenderName` blank.** Setting a display name that differs from the sending account is
the signature pattern impersonation filters look for: a real internal address arriving under an
unfamiliar name. Mail sent without it arrives as the account's own identity and matches the
profile your filter already trusts.

**Expect to talk to IT about the links.** Gateways with URL protection may rewrite
`script.google.com` links and break them. Ask for the domain to be excluded for internal mail,
or run with `TrackShares` set to `no`.

Every message is sent with both a plain text and an HTML part, since HTML-only mail scores worse
with essentially every filter.

## 📖 Docs

- 🚀 [QUICKSTART.md](docs/QUICKSTART.md) — click-by-click, about 20 minutes
- 📘 [SETUP.md](docs/SETUP.md) — concepts and settings reference
- 🔧 [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) — deliverability, blank pages, logos
- 🖼️ [IMAGES.md](docs/IMAGES.md) — why LinkedIn will not attach your image
- 🤝 [CONTRIBUTING.md](CONTRIBUTING.md) — how to test a change

👀 Open [examples/PREVIEW.html](examples/PREVIEW.html) in a browser to see the emails.

## 📄 License

MIT. See [LICENSE](LICENSE).
