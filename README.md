# Zakaria Foundation, USA — website and admin app

Developed and sponsored by [Cursor Studios](https://cursorstudios.net).

One Node.js app serves:

- **The public website.** Home, About, Programs (7 program pages), Active and Past Events, Donate, Contact, and the thank-you and 404 pages. The pages are the same as before, with a new design. Every text and image comes from the database and can be edited in the admin app.
- **The admin app** at `/admin/`. It installs on phones and computers as an app (PWA) and shows notifications for new donations and messages.
- **Donations:**
  - Card payments through Stripe.
  - bKash, Nagad and Zelle, with a transaction-ID form.
  - Amounts always have two decimals.
- **Emails:**
  - Every new donation and message is sent to `inquiry@zakariafoundationusa.com` and `zakariafoundationusa@gmail.com` (editable in Admin > Settings).
  - Donors get a "we received it" email, then an official receipt.

## Run it on your computer

Requires Node.js 22.13 or newer.

```sh
npm install
cp .env.example .env      # then fill it in, see below
npm start                 # http://localhost:3000, admin at http://localhost:3000/admin/
```

The first start creates the database in `data/`, creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and imports the 5 events from the old site.

To preview emails without a mail server, add `MAIL_PREVIEW_DIR=./mail-preview` to `.env`. Each email is then saved there as an HTML file.

## Settings (`.env`)

| Setting | What it is |
|---|---|
| `PUBLIC_URL` | `https://zakariafoundationusa.com`. Used in email links and notification links. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account. Used only when no account exists yet. Change the password afterwards in Admin > Settings. |
| `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY` | From Stripe > Developers > API keys. Try `pk_test_`/`sk_test_` keys first. |
| `STRIPE_WEBHOOK_SECRET` | In Stripe > Developers > Webhooks, add the endpoint `https://zakariafoundationusa.com/api/stripe/webhook` with the events `payment_intent.succeeded`, `payment_intent.payment_failed` and `payment_intent.canceled`, then copy its signing secret here. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | The mail server for outgoing email. Use the `inquiry@zakariafoundationusa.com` mailbox settings from your hosting control panel. |
| `MAIL_FROM` | The sender name and address donors see. |
| `NOTIFY_EMAILS` | Who receives the donation and message alerts at first. After that, change them in Admin > Settings. |
| `WEBMAIL_URL` | Where the footer's "Webmail Access" link goes. Defaults to `https://<domain>:2096` (cPanel). |

## Put it online

1. Upload the project, but not `node_modules`, `data` or `.env`.
2. Create `.env` on the server.
3. Run `npm install --omit=dev` and then `npm start`.
4. Keep it running with your host's Node.js app manager, or with `pm2 start server.js --node-args="--disable-warning=ExperimentalWarning"`.
5. Point the domain at it over **HTTPS**. Card payments, installing the admin app and notifications all need HTTPS.

Back up two folders: `data/`, which holds the database, and `uploads/`, which holds every image uploaded in the admin app.

## How donations work

**Card (USD, Stripe)**

1. The donor fills in the form and pays on the same page.
2. The server checks with Stripe that the payment succeeded.
3. The donation is marked approved.
4. The receipt goes to the donor, and the alert goes to the team, with a phone notification.

The Stripe webhook catches payments where the donor closes the page before it finishes.

**bKash, Nagad (BDT) and Zelle (USD)**

1. The donor sends the money, then enters the transaction ID.
2. The donation shows as **To verify**. The team gets an email and a phone notification. The donor gets a "we received your details" email.
3. An admin finds the payment in the bKash, Nagad or bank app and presses **Approve and email receipt**.

A transaction ID can't be submitted twice for the same method.

## Admin app

Open `https://zakariafoundationusa.com/admin/` and sign in.

- **Install.** On Android or desktop Chrome or Edge: Settings > "Install the admin app". On iPhone: Share > "Add to Home Screen". Then open it from the home screen.
- **Notifications.** Press "Turn on notifications" on each phone or computer that should be alerted. On iPhone this works only in the installed app (iOS 16.4 or later).
- **Donations.** Filter by status and method, search, approve or reject, re-send receipts, add notes, and download a CSV spreadsheet.
- **Events.** Create, edit or hide events, with a rich-text story, photos and a link to a program. Events dated today or later show under Active Events, older ones under Past Events.
- **Programs.** Edit each program's text, home-page slide, impact numbers, "What we provide" list, quote and photo gallery.
- **Site content.** Edit any other text or image: menu, contact details, footer, every page, payment account numbers and instructions, and the thank-you pages.
- **Settings.** Notification devices, alert email addresses, receipt wording, a test email, the email log, Stripe status, and your password.

## Project layout

```
server.js                 routes for pages, API, admin, static files
src/content-schema.js     every editable text/image, with the original wording as default
src/views/                page templates (server-rendered HTML)
src/routes/api.js         public API: donations, Stripe, contact form, events
src/routes/admin.js       admin API: sign-in, donations, events, galleries, content, uploads, settings, push
src/donations.js          donation rules, Stripe, receipts
src/mail.js               email templates and sending
src/push.js               web push notifications
public/                   site CSS, JS, fonts, images
admin/                    admin app (PWA): index.html, app.js, admin.css, sw.js, manifest
```
