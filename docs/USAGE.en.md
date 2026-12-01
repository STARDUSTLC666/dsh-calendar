# dsh-calendar usage guide

[Overview](../README.en.md) · [Changelog](../CHANGELOG.md) · [Validation](VALIDATION.md)

## Current improvements

When your connection includes multiple calendars, select the ones you want to see in the left sidebar. The month, week and agenda views update together. Conflict counts cover the visible events. Select a calendar again to show its events. All events stay on your calendar service.

The calendar workbench now opens by default in the tactile **Bento** card studio layout with a compact **Today Focus Ribbon** right above the calendar canvas (showing today's date badge, next-event countdown, conflict status, and a 1-click `+ Quick event` pill). The topbar keeps 1-click switching across 4 layouts (`Native / Floating / Spotlight / Bento`), 13 visual styles, 8 curated font pairings, and a refreshed 4-step **`? Tour`** spotlight walkthrough.

For recurring series, explain the impact first and pass `scope:"series"` on `calendar_update` / `calendar_delete` after user confirmation — single-occurrence edits or deletes are not supported. Panel editing loads the original series dates, and delete confirmation covers the whole series. Series with cancelled, extra, or separately rescheduled occurrences cannot change start time, all-day mode, or recurrence rule as a whole (handle those in the original calendar app); summary, description, and location remain editable. TZID-qualified times preserve local clock time and DST semantics.

Use YYYY-MM-DD for dates and ISO datetimes with Z or a UTC offset. Invalid dates fail before remote creation or updates. Existing events are preserved.

## Installation

```bash
dsh plugin --profile web add dsh-calendar
```

After installing, restart dsh. The plugin inserts a `calendar` config line into the profile (see this package's cordis.patch.yml). The default provider is custom with no credentials filled in; the plugin still loads, but tools throw a Chinese guidance error when called, prompting you to complete the configuration.

## Uninstall

```bash
dsh plugin --profile web remove dsh-calendar
```

Then restart the web service. To clean up fully, also remove the plugin entry from your profile `cordis.patch.yml` if you overrode it.

## Configuration

**Recommended: configure it in the panel (0.6.0+)**

Open「Connection」in the panel toolbar, pick a provider, fill in the address and account, hit **Test connection** (it really lists the next 30 days) and then **Save and enable**. The tools pick the new configuration up on their next call — no restart, no YAML editing.

Harness 0.1.7 and later use the host settings service to update the profile's `calendar` entry immediately; older versions use the `dsh-calendar` namespace in `settings.yaml`. Passwords, client secrets and refresh tokens are never filled back into the browser. If the host settings service is unavailable, the plugin uses `$DSH_HOME/data/dsh-calendar/connection.json` and shows the storage location. Existing configuration and environment credentials remain available as defaults.

Use calendar service credentials here, not a DSH model API key. Google uses OAuth; iCloud uses an app-specific password. Viewing the panel and importing files do not themselves require a model call.

Per-provider notes:

- **iCloud**: enter your Apple Account and an [app-specific password](https://account.apple.com/). Select **Discover calendars**, choose a calendar, then test and save the connection.
- **Nextcloud / self-hosted**: server URL + username + calendar name (self-hosted: the full collection URL, keep the trailing slash) and an app password
- **Google**: OAuth only — Google rejects every Basic password, including app passwords; needs `clientId` / `clientSecret` / `refreshToken` / `calendarId`

## Create an event from text or a screenshot

In the calendar workbench, open **New event → Fill from text or screenshot**. Paste a notice or add a PNG, JPEG, or WebP screenshot up to 2 MiB. Select a DSH model, then choose **Generate draft**. Screenshots require a model with image input. The selected model receives the supplied material and fills times in the browser's time zone. Review the fields and select **Save** to create the event.

## Import ICS events

1. Connect the target calendar in Settings → Calendar and choose Import ICS.
2. Select an `.ics` file or paste a complete VCALENDAR. Explicitly choose an interpretation timezone for times without a TZID or UTC marker; existing timezones are preserved.
3. Preview and check titles, dates, recurrence exceptions, existing UIDs and first-occurrence overlaps. Previewing reads the target calendar without writing it.
4. Select events and confirm a batch of up to 20 series. Failed items can be retried without writing successful items again.

One UID, including its master and RECURRENCE-ID overrides, becomes one resource. RRULE, EXDATE, date-based RDATE and VTIMEZONE survive the import. Existing target UIDs are skipped, never overwritten. Previews expire after 15 minutes; changing the account, collection or credentials requires a new preview. After stopping a batch, preview again to check completed writes.

Events are imported as private copies without ATTENDEE or ORGANIZER, so no meeting invitations are sent; only DISPLAY alarms remain. Non-event components are counted and skipped. Overlap hints only cover the first occurrence, not every recurring instance.

Limits: 256 KiB, 100 UID series and 1000 VEVENTs per file; 5000 objects and 16 MiB in the target calendar. An unreadable target event blocks duplicate checking. PERIOD-based RDATE, orphan recurrence overrides, cancelled exceptions without DTSTART and METHOD:CANCEL files are unsupported. Unknown TZIDs require complete, valid VTIMEZONE definitions in the file.

## YAML configuration (advanced / headless)

The fields below mirror the panel form one-to-one; whatever the panel never set comes from here.
All configuration lives in your profile's cordis.patch.yml; override the `calendar` line by id (overriding replaces that line's config wholesale). Common fields:

- `provider`: google | icloud | nextcloud | custom
- `caldavUrl`: full calendar collection URL (required for custom / icloud; google / nextcloud can also override the preset manually)
- `authMethod`: `basic` | `oauth`; Google defaults to and requires `oauth`, other providers default to `basic`. Opt in explicitly for another OAuth server. Google credentials in the environment never switch a Basic provider to OAuth automatically.
- Basic authentication uses `username` and a password. The plugin checks `password`, then the operator's `passwordFile`, then `DSH_CALENDAR_PASSWORD`. The file must be a readable regular file of up to 4 KiB. Trailing line endings are removed. In per-user mode the owner environment is ignored. An administrator provisions the file, provider, server and proxy in the person's connection record. The person can select collections on that server. iCloud requires an app-specific password. Google CalDAV requires OAuth.
- `clientId` / `clientSecret` / `refreshToken`: required for OAuth; also read from `DSH_CALENDAR_CLIENT_ID` / `DSH_CALENDAR_CLIENT_SECRET` / `DSH_CALENDAR_REFRESH_TOKEN`. Non-empty config values take precedence over environment variables. Never commit secrets or tokens to Git.
- `tokenUrl`: also read from `DSH_CALENDAR_TOKEN_URL`; defaults to `https://oauth2.googleapis.com/token` for Google and is required for other OAuth providers. OAuth tokenUrl and caldavUrl must use HTTPS without embedded credentials, query parameters or fragments.
- `calendarId`: google-specific, the calendar ID (usually your email)
- `host` / `user` / `calendar`: nextcloud-specific
- `proxyUrl`: optional HTTP proxy (e.g. `http://127.0.0.1:7890`); both OAuth token requests and CalDAV requests use this transport

### Google example

```yaml
- id: calendar
  name: dsh-calendar
  config:
    provider: google
    calendarId: you@gmail.com
    # authMethod: oauth  # the default for Google
    # Provide clientId / clientSecret / refreshToken via environment variables
```

Google's CalDAV collection URL is assembled by the plugin: `https://apidata.googleusercontent.com/caldav/v2/<calendarId>/events`.

Set these placeholder values in the same terminal that starts source-run `pnpm dsh` or ordinary `dsh`:

```bash
export DSH_CALENDAR_CLIENT_ID='your OAuth client ID'
export DSH_CALENDAR_CLIENT_SECRET='your OAuth client secret'
export DSH_CALENDAR_REFRESH_TOKEN='your authorized refresh token'
```

These credentials come from your own Google Cloud OAuth client and a user authorization, not an email app password. Follow the [Google CalDAV setup guide](https://developers.google.com/workspace/calendar/caldav/v2/guide) to enable the API and configure OAuth. Request `https://www.googleapis.com/auth/calendar` for calendar read/write and offline access (`access_type=offline`) to obtain a refresh token; see [Google's offline authorization documentation](https://developers.google.com/identity/protocols/oauth2/web-server#offline). Supply an already authorized refresh token, or mint one with the helper below.
**Getting a refresh token (one command)**: register the client as a **Desktop app**, then:

```bash
cd <plugin directory>   # the source checkout, or node_modules/dsh-calendar
node scripts/google-oauth.mjs --client-id <your clientId> --client-secret <your clientSecret>
```

The script spins up a **one-shot local callback** (`http://127.0.0.1:<random port>/`), opens the browser for consent, exchanges the code and prints the refresh token — no hand-built URLs, no third-party playground.

Paste it into the panel’s「Connection」form (provider Google, calendarId = your Gmail address), or use the `DSH_CALENDAR_CLIENT_ID` / `DSH_CALENDAR_CLIENT_SECRET` / `DSH_CALENDAR_REFRESH_TOKEN` environment variables.

> For an external OAuth app in **Testing**, a refresh token with Calendar scopes normally expires after seven days. Follow Google's requirements for production configuration. Production status does not guarantee a permanent token: revoked access, inactivity or administrator policy can still invalidate it. See the official rules below.

**Google CalDAV scope validation (2026-09-08):** for the same account and calendar, `calendar.readonly` allowed token refresh (200) and collection PROPFIND (207), but the event REPORT returned 403. With the `calendar` scope above, REPORT returned 207; a fresh verification process also refreshed the token and read successfully. Use this CalDAV scope configuration and verify an actual `calendar_list` request: successful token acquisition or collection discovery alone does not prove events are readable. This live test performed reads only; Google write operations were not tested.

The `calendar` scope permits viewing, editing, sharing and deleting accessible calendars; review that access before granting it. See [Google's scope definitions](https://developers.google.com/workspace/calendar/api/auth). For an external OAuth app in **Testing**, a refresh token with Calendar scopes expires after 7 days. Long-term use needs reauthorization or an appropriate production configuration under Google's requirements; see [refresh token expiration](https://developers.google.com/identity/protocols/oauth2#expiration).

Access tokens are cached in memory and checked before each DAV request, with refresh before expiry. Both token and DAV requests inherit the tool call's AbortSignal. A 401 invalidates the token for the next call; **writes are never replayed automatically**. OAuth requests do not follow redirects or send Bearer tokens to cross-origin object hrefs, so configure the final calendar collection URL. Runtime tokens are not written to configuration or logs. If another OAuth provider rotates refresh tokens, supply valid credentials again when restarting.

### iCloud example

```yaml
- id: calendar
  name: dsh-calendar
  config:
    provider: icloud
    username: you@icloud.com
    caldavUrl: https://caldav.icloud.com/123456789/calendars/<calendar-id>/
    # password via DSH_CALENDAR_PASSWORD is recommended
```

Manual iCloud YAML configuration requires a full collection URL. The workbench connection page can discover your calendars and save the address you select.

### Nextcloud example

```yaml
- id: calendar
  name: dsh-calendar
  config:
    provider: nextcloud
    username: alice
    host: https://cloud.example.com
    user: alice
    calendar: personal
    # password via DSH_CALENDAR_PASSWORD is recommended
```

The plugin assembles: `https://cloud.example.com/remote.php/dav/calendars/alice/personal/`.

### Custom CalDAV example

```yaml
- id: calendar
  name: dsh-calendar
  config:
    provider: custom
    caldavUrl: https://dav.example.com/calendars/me/work/
    username: me
    # password via DSH_CALENDAR_PASSWORD is recommended
```

## Authentication troubleshooting

Google: OAuth 2.0 only. On 401/403, check OAuth authorization, calendar scope and calendar permissions. If refresh and PROPFIND succeed but REPORT returns 403, check that the granted scope is the `calendar` scope above; successful discovery with `calendar.readonly` does not prove events are readable. On refresh failure, verify clientId/clientSecret/refreshToken, re-authorize revoked or expired grants, and check the 7-day Testing lifetime. **Generating another app password cannot fix Google CalDAV authentication.**

iCloud: sign in to appleid.apple.com → Sign-In and Security → App-Specific Passwords, generate one and fill it into `password` or `DSH_CALENDAR_PASSWORD`. You cannot use your Apple ID password.

Nextcloud / custom Basic servers: check the account, password or provider-issued app token and calendar permissions. `calendar_health` checks configuration only; it neither connects nor proves authorization. Use `calendar_list` to verify the real connection.

## Proxy

If your CalDAV server is not directly reachable from your network (some regional or corporate networks block it), set `proxyUrl` in the plugin config, e.g. `http://127.0.0.1:7890`, and restart. Both token refresh and DAV requests use that HTTP proxy; it does not affect other plugins in the same process.

## Tool reference

- `calendar_health`: offline provider, endpoint and Basic/OAuth credential-completeness checks; never displays secrets or connects to the server.
- `calendar_list`: list events in a time range (start/end, ISO 8601; defaults to the next 7 days). Recurring events are expanded by default (`expand` defaults to true, `maxOccurrences` defaults to 30, clamped to 1-200): each occurrence is a separate row with `isOccurrence: true` and `seriesStart`; non-recurring events keep `isOccurrence: false`. With `expand=false`, recurring events are returned as a single original entry with `rrule`. Results are stably sorted by start time.
- `calendar_create`: create an event (summary/start/end required; description/location/allDay/rrule optional). Validates real calendar dates and `end >= start`.
- `calendar_update`: edit an event by uid (summary/start/end/description/location/allDay/rrule optional; omitted fields keep their original values, while passing an empty string `""` for `description`, `location`, or `rrule` clears the description, location, or recurrence rule; recurring series require `scope:"series"`; original properties such as ATTENDEE / ORGANIZER / VALARM are preserved).
- `calendar_delete`: delete an event by uid (recurring series require `scope:"series"`).
- `calendar_search`: search events by keyword within the `start`~`end` window (defaults to one year before/after now; client-side filter over title/description/location/UID, case-insensitive; `limit` defaults to 50, clamped to 1-200, and results are sorted by start time).
- `calendar_find_time`: find available free slots within a date window (configurable duration, working hours/days, before/after buffers, and multi-collection queries), returning candidate intervals and shareable free-slot summaries.

The stable event identifier `uid` is the CalDAV href (full object URL); `calendar_update` / `calendar_delete` use it.

## Calendar panel in Settings (0.6.0+)

Once installed, DSH grows a「Calendar」section in Settings; the chat page also gets a small 📅 button in the bottom-right that opens the same panel (non-modal, Esc closes).

- **Three views**: month (6×7 grid, today highlighted, click a cell to create), week (24-hour time grid starting at 07:00, overlapping events side by side) and agenda (grouped by day). The panel **remembers the view you used last**.
- **Drag to reschedule**: in the week view drag an event up/down to change the time, left/right to change the day (15-minute snapping), and drag its bottom edge to change the duration. A drop preview shows where it lands and turns yellow when it overlaps something (overlaps are allowed, it is only a warning). Keyboard works too: `↑/↓` 15 minutes, `Shift+↑/↓` an hour, `←/→` a day, `Esc` cancels mid-drag. Every move offers a 5-second undo and rolls back (then re-reads the server) if the request fails. **Recurring events and events longer than 24 hours cannot be dragged yet** — edit those in the details drawer.
- **Click to edit**: open any event in the right-hand drawer — time, duration, a human-readable repeat rule (`FREQ=WEEKLY;COUNT=6` → "weekly (6 times)"), location, notes, one-click uid copy — then edit or delete (deletion asks twice).
- **Create**: title, date, start/end, all-day, location, notes, repeat (daily/weekly/monthly/yearly, or a raw RRULE).
- **Conflict notice**: before saving, overlapping events are listed and you are asked whether to continue.
- **Configurable from the panel itself**: without a CalDAV account the panel shows guidance whose「Connection」button opens the form (test first, then save); a clearly labelled sample is one click away and never pretends to be your real calendar.
- **Theme and locale aware**: colours come from the host design tokens (`--dsw-*`), so light/dark themes follow automatically; copy follows Settings → General.
- **Security**: the panel talks to the plugin's host-authenticated routes under `/api/dsh-calendar/*` (`/api/dsh-calendar/settings`, `/api/dsh-calendar/draft`, `/api/dsh-calendar/import`), supporting reverse-proxy subpaths and DSH Desktop while enforcing Origin, Sec-Fetch-Site, and Content-Type checks on writes; legacy loopback routes `/_dsh/dsh-calendar/*` remain available in single-user mode, and credentials are never echoed back.

## Time and timezone

Input and output are uniformly ISO 8601. Timed events are output in UTC (e.g. `2025-01-15T01:00:00Z`); all-day events output `YYYY-MM-DD`. Input may carry a timezone offset (e.g. `2025-01-15T09:00:00+08:00`); the plugin converts to UTC internally for storage.

## Known limitations

- Recurring event expansion: calendar_list expands RRULE by default via ICAL.RecurExpansion (`expand=true`), capped by `maxOccurrences`, and raises an explicit error when the iteration budget is exhausted; calendar_search only queries the `start`~`end` window (default one year before/after now) and still returns the original series (not expanded).
- Single-instance reads vs edit/delete: calendar_list honors RECURRENCE-ID overrides when expanding (an occurrence separately rescheduled/retitled is returned with the override time and fields, including when the original instant is EXDATE-excluded); calendar_update / calendar_delete still operate on the whole recurring series (by uid) and cannot modify or delete just one occurrence.
- OAuth credentials must be obtained beforehand: refresh-token authentication is supported; there is no in-panel browser login UI (for Google Desktop OAuth clients, use the bundled `node scripts/google-oauth.mjs` one-shot local callback helper to mint a refresh token), and runtime tokens are never written back to configuration.
- Timezone rules: events with TZID (named timezone) are output converted to UTC (Z); all-day boundaries, DST, and other complex timezone rules are not handled finely.
- Calendar collections: a standard single-calendar config uses one collection (iCloud connection setup can discover and pick a calendar); multiple collections can also be configured in YAML via `calendars[]` and switched across workbench and tools (see [deployment contract](MULTIUSER.md)).
- Cancellation/timeout: tools use `timeoutMs` (60 seconds) and forward the host AbortSignal into token refresh and DAV network requests. Concurrent calls cancel independently.

## Development

```bash
pnpm install
pnpm test   # build + node --test
```

Build output in `lib/`; tests in `test/*.test.mjs` (no real account needed).
