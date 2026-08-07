# Setup and reference

The concepts and the settings. For a click-by-click walkthrough of the same process, see
[QUICKSTART.md](QUICKSTART.md).

Every Monday each person receives the week's posts with the copy already written and a green
**Share on LinkedIn** button under each one. Tapping it copies the text and opens LinkedIn.
That is the entire experience for your team.

## What each person sees

The email arrives. They read a post they like. They tap Share on LinkedIn. A page opens with
one button, they tap it, the text lands on their clipboard and LinkedIn opens. They paste and
post. Two taps from inbox to composer, on desktop or phone.

The interstitial exists for a reason worth knowing. Email clients cannot run JavaScript, so
nothing in an email can put text on a clipboard. Without that page, everyone would have to
select a paragraph by hand, which is miserable on a phone. The page also gives you the
leaderboard, since that tap is what records the share.

If you would rather have one tap and no leaderboard, set `TrackShares` to `no` in Config. The
buttons then link straight to LinkedIn and people copy the text themselves.

## Setup

1. New Google Sheet. **Extensions > Apps Script**.
2. Paste in `Code.gs`, replacing what is there.
3. **+ > HTML**, name it `Handoff`, paste in `Handoff.html`.
4. Save, reload the Sheet, then run **Advocacy > Create tabs** and approve the permissions.

Fill in three tabs.

**Content** is your weekly job. One row per post.

| Column | Notes |
|---|---|
| PostID | Any unique string. `2026-08-10-fraud` is fine. |
| Status | Blank, or `Archived` to retire it. |
| PublishDate | Anything from the last seven days goes in Monday's email. |
| Title | The headline shown above the copy. |
| LinkURL | The article being shared. Blank for a graphic-only post. |
| ImageURL | Optional. Drive links convert on their own. |
| Variant1 to Variant5 | Your copy. Fill at least one. |
| Hashtags | Appended to whichever version a person receives. |

**Roster** is `Email`, `Name`, `Role`, `Token`, `Active`. Leave Role blank for staff. Type
`exec` for anyone who should get the summary instead of the share buttons. Leave Token empty,
the script fills it. Type `no` in Active to skip someone.

**Config** holds the settings.

| Key | Default | Notes |
|---|---|---|
| CompanyName | Your Company | Wordmark used when no logo is set. |
| LogoURL | blank | Public or Drive URL. |
| BrandPrimary | `#000000` | |
| BrandAccent | `#a67d66` | Buttons and highlights. Hover states derive from it. |
| DigestSubject | New posts ready to share | Subject of the staff digest. |
| ExecSubject | Advocacy: weekly summary | Subject of the exec summary. |
| DigestDay | MONDAY | |
| DigestHour | 8 | 24-hour, script timezone. |
| TrackShares | yes | `no` removes the interstitial and the leaderboard. |
| SenderName | blank | Leave blank. See TROUBLESHOOTING.md. |
| LogoWidth / LogoHeight | 120 / 24 | Explicit px. Outlook ignores `auto`. |
| LeaderboardScope | alltime | Or `monthly`. |
| UseEmoji | yes | `no` strips medals and emoji. |
| AppURL | blank | Paste the deployed `/exec` URL here. |

## Deploy

**Deploy > New deployment > Web app.**

- Execute as: **Me**
- Who has access: **Anyone**

Copy the `/exec` URL into Config under `AppURL`, then run
**Advocacy > Reload settings and wording**.

Anonymous access is required. Employees are never asked to sign in, so Google must be allowed
to serve the page to a signed-out browser. The page only ever shows one post's copy and a
button. Nothing can be read or changed from it.

Skip this entirely if `TrackShares` is `no`. There is no web app at all in that mode.

## Schedule it

**Advocacy > Send me a preview** mails you this week's digest so you can check it first.

**Advocacy > Schedule weekly digest** installs the Monday trigger.

Workspace allows 1,500 recipients a day, so a few hundred people weekly is comfortable.
Consumer Gmail caps you at 100.

## Details worth knowing

**Everyone gets different wording.** Each person is assigned one of your variants by a hash of
their address and the post ID. Colleagues receive different versions, the same person always
gets the same one, and nobody has to choose. It also keeps LinkedIn from seeing fifty identical
posts, which it suppresses.

**Link scanners cannot inflate the numbers.** Mail gateways fetch every URL in an inbound email
to check it. If the share were recorded when the page loaded, everyone on
M365 would register a share the moment the digest arrived. It is recorded on the button press
instead, which no scanner performs.

**A share is intent, not proof.** It means someone copied the text and opened LinkedIn. Each
post counts once per person. Confirmed posting would need LinkedIn's Community Management API,
which is a partner application with no guaranteed approval.

**Forwarded emails count for the sender.** The tracking ID belongs to the recipient. Low stakes
for a leaderboard, but worth knowing.

**Executives need nothing.** Set someone's Role to `exec` and their weekly email arrives with
shares this month, employees sharing, participation rate, most-shared posts and standings. No
link to click, no account, no passcode.

## Menu reference

Everything the tool does lives under the **Advocacy** menu in the Sheet.

| Item | What it does |
|---|---|
| Create tabs | Builds the five tabs and seeds Config and Copy. Safe to re-run. |
| Add missing settings | Appends Config and Copy keys added in a later version. Existing rows are never touched. |
| Send me a preview | Mails this week's digest to you alone. |
| Send a test to someone else | Mails it to an address you type in. |
| Restore default wording | Resets the whole Copy tab to how it shipped. |
| Schedule weekly digest | Installs the weekly trigger. Re-run after changing `DigestDay` or `DigestHour`. |
| Send digest to everyone now | Sends immediately, outside the schedule. |
| Reload settings and wording | Clears the five-minute cache. Run after editing Config or Copy. |

**Upgrading from an earlier copy.** `Create tabs` only seeds Config and Copy when they are empty,
so keys added in a later version never appear for anyone who already ran setup. After pasting a
newer `Code.gs`, run **Advocacy > Add missing settings**. Anything missing falls back to its
built-in default in the meantime, so nothing breaks either way.

## Design notes

Work Sans loads from Google Fonts at 300, 400 and 600, with Helvetica falling back in clients
that block webfonts. Body copy is Light 15/20. White canvas, one accent colour, hairline borders
rather than shadows, 4px radii. Emails are table-based so Outlook renders buttons correctly.

Swap `BrandAccent` in the Config tab and hover and press states are derived from it
automatically.
