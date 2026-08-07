# Setup, click by click

About 20 minutes. Do it in one sitting. You need nothing except a Google account on your
organisation's Workspace domain.

Two browser tabs stay open the whole time: **the Sheet** and **the Script editor**. You will
bounce between them. Each step says which one it happens in.

---

## Part 1 · Create the project (5 min)

**1.** Go to `sheets.new`. A blank Google Sheet opens. This is your **Sheet tab**.

**2.** Click "Untitled spreadsheet" in the top left and name it `Advocacy Mailer`.

**3.** In the menu bar click **Extensions > Apps Script**. A new browser tab opens with a code
editor. This is your **Script tab**. Leave the Sheet tab open behind it.

**4.** In the Script tab you will see a file called `Code.gs` with about four lines of starter
code in it. Click anywhere in that code, select all of it (Ctrl+A or Cmd+A) and delete it.

**5.** Open `src/Code.gs` from this repo, copy the whole thing, paste it into the empty editor.

**6.** Press Ctrl+S or Cmd+S to save. The tab label stops showing a red dot when it saves.

**7.** On the left there is a **Files** panel with a **+** next to it. Click the **+** and
choose **HTML** (not Script).

**8.** It asks for a name. Type `Handoff` and press Enter. Do not type `.html`, it adds that
itself. If you name it anything else the tool will not work.

**9.** The new file opens with some starter HTML. Select all of it, delete it, then paste in the
whole contents of `src/Handoff.html`. Save again.

**10.** Top left of the Script tab, click "Untitled project" and name it `Advocacy Mailer`.

You now have two files in the left panel: `Code.gs` and `Handoff.html`. That is all the code
there will ever be.

---

## Part 2 · Authorize it (5 min)

This part looks alarming and is completely normal. Google shows scary warnings for any script
that sends email, including your own.

**11.** Switch to your **Sheet tab** and reload the page (Ctrl+R or Cmd+R). Wait about ten
seconds after it loads.

**12.** A new menu called **Advocacy** appears in the menu bar, to the right of Help. If it does
not, wait another ten seconds and reload again.

**13.** Click **Advocacy > Create tabs**.

**14.** A dialog says "Authorization required." Click **Continue**.

**15.** A window asks you to choose an account. Pick your work account.

**16.** You will see **"Google hasn't verified this app."** This is expected. Click **Advanced**
at the bottom left, then click **"Go to Advocacy Mailer (unsafe)"**. It is your own code. There
is no third party involved.

**17.** A permissions list appears. It asks to manage spreadsheets and send email as you. Click
**Allow**.

**18.** The window closes and probably nothing visibly happens. That is a known Apps Script
quirk: the first run after authorizing gets cancelled. Just click **Advocacy > Create tabs**
again.

**19.** This time you get a popup saying "Tabs are ready." Click OK.

Look at the bottom of your Sheet. You now have five tabs: **Content**, **Shares**, **Roster**,
**Config** and **Copy**.

---

## Part 3 · Add your people (3 min)

**20.** Click the **Roster** tab at the bottom of the Sheet. It has five column headers.

**21.** Paste your employee emails into column A, one per row, starting at row 2. Put names in
column B.

Leave **Role** blank for regular staff. Type `exec` in that column for anyone who should get the
summary email instead of the share buttons.

Leave **Token** completely empty. The script fills it in for you. Never type in that column.

Leave **Active** blank, which means yes. Type `no` for anyone you want to skip.

It should look like this:

| Email | Name | Role | Token | Active |
|---|---|---|---|---|
| you@example.com | Your Name | | | |
| jane@example.com | Jane Smith | | | |
| chris@example.com | Chris Patel | exec | | |

Start with three or four people including yourself. Add the rest of the list once you have seen
it work.

---

## Part 3b · Rewrite the wording, optional (2 min)

**21b.** Click the **Copy** tab. Every sentence the tool sends is a row here.

Column A is the name of the sentence. Do not touch it. Column B is the wording, and you can
change it to anything. Column C explains where it appears.

Anything in {braces} gets filled in when the email sends. `{first}` becomes their first name,
`{count}` the number of posts, `{month}` the current month, `{rank}` their leaderboard position.
Keep the braces and spell them exactly, or the placeholder prints literally.

Change `greeting` from `Hi {first},` to `Morning {first},` and that is what everyone reads on
Monday. Same for the button label, the standings header, the footer, and every sentence on
the share page.

**Advocacy > Restore default wording** puts it all back if you go too far.

After any edit here, run **Advocacy > Reload settings and wording**, then send yourself a
preview to check it.

---

## Part 4 · Add your first posts (5 min)

**22.** Click the **Content** tab. Add two or three rows so you have something to look at.

- **PostID**: `test-1`, `test-2`. Any unique text, never reused.
- **Status**: leave blank.
- **PublishDate**: today's date. Anything dated in the last seven days goes into Monday's email.
- **Title**: the headline shown above the copy in the email.
- **LinkURL**: the full article URL. Leave blank if it is a graphic-only post.
- **ImageURL**: optional.
- **Variant1** through **Variant5**: your written copy. Fill at least one, ideally three to five.
- **Hashtags**: optional, gets appended.

---

## Part 5 · Publish the web page (5 min)

Skip this whole part if you do not want the leaderboard. Just set `TrackShares` to `no` in the
Config tab and jump to Part 6.

**23.** Switch to your **Script tab**. Click the blue **Deploy** button in the top right, then
**New deployment**.

**24.** Next to "Select type" there is a **gear icon**. Click it and choose **Web app**.

**25.** Fill in the form:
- Description: `v1`
- Execute as: **Me**
- Who has access: **Anyone**

**Anyone** is required. Your team is never asked to sign in, so Google has to serve the page to
a signed-out browser. The page only ever shows one post's text and a button.

**26.** Click **Deploy**. Authorize again if it asks.

**27.** It shows a **Web app URL** ending in `/exec`. Copy it.

**28.** Go to your **Sheet tab**, click the **Config** tab, find the row where column A says
`AppURL`, and paste the URL into column B next to it.

**29.** Click **Advocacy > Reload settings and wording**.

While you are in Config, set `LogoURL` to a public image URL if you have one, and change
`DigestDay` or `DigestHour` if Monday at 8am is wrong.

---

## Part 6 · Test it, then turn it on (2 min)

**30.** In the Sheet tab, click **Advocacy > Send me a preview**. Check your inbox. You should
have the real email with your posts and green Share buttons.

**31.** Tap a Share button in that email. A page opens with one button. Tap it. LinkedIn should
open with the text on your clipboard. Paste it into the LinkedIn box to confirm, then close
LinkedIn without posting.

**32.** Check the **Shares** tab in your Sheet. There should be a row with your email and the
post ID. That is the leaderboard working.

**33.** Once that all works, click **Advocacy > Schedule weekly digest**. Confirm the popup.

Done. It now runs every Monday with no input from you.

---

## Your weekly routine

Open the Sheet, add rows to the **Content** tab with this week's posts and today's date. That
is the entire job. Ten minutes.

To check on it, look at the **Shares** tab, or wait for the exec summary email.

---

## When it goes wrong

**You edited the Copy tab and nothing changed.** Run **Advocacy > Reload settings and wording**.
Settings are held for five minutes to keep the tool fast.

**A placeholder prints as literal text like {frist}.** It is misspelled or not on the list.
Valid ones are {first}, {count}, {month}, {rank}, {shares}, {gap} and {n}.

**No Advocacy menu.** Reload the Sheet and wait. If it still is not there, the Code.gs paste did
not save. Go back to step 5.

**"Script function not found: onOpen".** Same cause. The code did not save.

**Preview email never arrives.** Check spam. Then confirm your own address is in the Roster tab
and Active is not set to `no`.

**Share button gives an error page.** `AppURL` in Config is empty or wrong, or you did not clear
the config cache. Redo steps 27 to 29.

**"This link has expired".** The PostID in the Content tab was changed or the row was set to
Archived after the email went out.

**Nothing appears in Shares.** Clicking the button in the email is not enough. You have to tap
the second button on the page that opens. That is deliberate, so corporate email scanners cannot
log fake shares.

**Emails stop sending.** Workspace caps you at 1,500 recipients per day, consumer Gmail at 100.
A weekly send of a few hundred will not hit it, but heavy testing can. It resets after 24 hours.

**You want it sent from a different address.** Emails come from whoever owns the Sheet. To send
from a dedicated address instead, sign in as that account and redo this from step 1.
