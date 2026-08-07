# Contributing

Small project, simple rules.

## Testing changes

There is no test harness. Apps Script does not run locally.

1. Paste your change into a scratch Apps Script project bound to a test Sheet
2. Run **Advocacy > Send me a preview** and check the email
3. Redeploy (**Manage deployments > pencil > New version**) and load the share page
4. Confirm the bare `/exec` status page still renders

## Style

- ES5 syntax. Apps Script runs V8, but the file stays consistent.
- Private helpers end with an underscore, matching Apps Script convention.
- User-facing strings belong in `COPY_DEFAULTS`, never inline. If you add a key, the cache
  version changes automatically because the key length is part of the cache key.
- Comments should explain why, not what. Several non-obvious constraints are documented in
  place: the link-scanner problem, the display-name impersonation issue, the cache versioning.

## Things that will break if you touch them

- **Share logging happens on button press, not page load.** Corporate link scanners fetch every
  URL in inbound mail. Logging on load registers a share for everyone the moment mail arrives.
- **Email HTML must stay table-based with inline styles.** Outlook uses the Word rendering
  engine. Flexbox, grid and `<style>` blocks do not survive.
- **The variant preselect is deterministic per person.** Removing it means everyone posts the
  first variant, which LinkedIn suppresses as duplicate content.
