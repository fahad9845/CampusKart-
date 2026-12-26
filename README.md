# CampusKart — Student Marketplace

A complete MVC marketplace for students to buy and sell used campus essentials. Built with Node.js, Express, EJS, Bootstrap, MongoDB/Mongoose, bcrypt and Express Session. No payment gateway, delivery tracking or AI services.

## Requirements

- Node.js **20.18.0 or newer**. Development environment checked: Node 20.18.0. Mongoose stays on version 8 and connect-mongo on version 5 for compatibility with this runtime.
- npm (bundled with Node). A supported Node LTS release is recommended for a new installation.
- Local MongoDB Community Server or MongoDB Atlas.
- Windows PowerShell and VS Code work without Unix-specific commands.

## Install and start

Open this folder in VS Code, then use the integrated terminal:

```powershell
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into `SESSION_SECRET` in `.env`. Do not use the example placeholder. Keep `.env` private; it is ignored by Git.

For local MongoDB, start its Windows service and use:

```dotenv
PORT=8080
MONGODB_URI=mongodb://127.0.0.1:27017/campuskart
SESSION_SECRET=your-generated-random-value
NODE_ENV=development
```

For Atlas, create a cluster, create a database user with read/write access to the application database, and allow your computer's IP in Network Access. Copy the driver connection string into `.env`, specifying the database:

```dotenv
MONGODB_URI=mongodb+srv://USERNAME:URL_ENCODED_PASSWORD@YOUR_CLUSTER.mongodb.net/campuskart?retryWrites=true&w=majority
```

Percent-encode reserved characters in the database password. Atlas credentials are separate from CampusKart student accounts. Avoid adding real credentials to source files or committing them.

```powershell
npm start
```

Open **http://localhost:8080**. The app connects to MongoDB before listening and fails clearly if the configuration is unavailable. `npm run dev` restarts the app when source files change.

## Sample catalogue

Set `SEED_PASSWORD` in `.env` to a password of at least 8 characters (at most 72 bytes), then run:

```powershell
npm run seed
```

This creates 16 realistic sample listings across all eight categories and three student accounts:

- `demo1@campuskart.example`
- `demo2@campuskart.example`
- `demo3@campuskart.example`

All initially use your chosen `SEED_PASSWORD`. Re-running the seed preserves existing accounts, passwords and listings; it only adds missing sample listings. It never clears your database. Sample contact numbers are deliberately nonfunctional (`0000000000`). Replace them on an owned listing when demonstrating contact functionality.

The sample catalogue uses original, bundled SVG illustrations, so no image service or internet access is required at runtime. They are clearly described as illustrations in listing descriptions. Real student uploads are validated and converted to WebP. To regenerate the bundled art, run `node scripts/assets.js`.

## Create an administrator securely

Set these values in your local `.env`:

```dotenv
ADMIN_NAME=Campus Administrator
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=choose-a-strong-unique-password
ADMIN_COLLEGE=Campus Administration
```

Run `npm run admin`, then **remove `ADMIN_PASSWORD` from `.env`**. Log in through the normal login page and select **Admin**. The script refuses to overwrite an existing account or promote an existing student. Registration always creates students, regardless of submitted role fields. There is no default admin account or published admin password.

## Features and demonstration

1. Register two students or use the seeded accounts.
2. As the seller, select **Sell a product**, complete the form and upload a JPEG, PNG or WebP image (up to 5 MB and 25 megapixels).
3. Browse or search by product name. Filter by category, college and price; sort by price or newest. Results are paginated, 12 per page. Featured seed listings appear separately.
4. In another browser/private session, log in as the buyer and send a purchase request.
5. The seller opens **My dashboard → Received requests** and accepts or rejects it.
6. An accepted buyer opens **View seller contact**. The contact number is revealed and a phone link is available. On a desktop, the phone link requires a calling app. The seller's phone is never rendered to anonymous users or unrelated buyers.
7. The seller can edit, delete or mark their products sold. Marking sold closes pending requests. Accepted requests retain contact access for arranging the handover. Multiple requests can be accepted; acceptance is permission to contact, not an exclusive reservation.
8. The admin sees student/product totals, disables or re-enables students, and removes inappropriate listings. Disabled students cannot access protected pages and their listings are hidden. Admins cannot disable other administrators through this interface.

Deleting a listing also deletes its purchase requests and uploaded image. The app intentionally uses reversible student disabling instead of deleting account history. Students can browse across colleges or use the campus filter; college membership is self-reported, not verified by institutional email.

## Project structure

```text
app.js                  Express setup, middleware, startup and errors
config/                 Database connection and shared category definitions
models/                 User, Product and PurchaseRequest schemas
controllers/            Authentication, listings, requests and dashboards
routes/                 URL routes and route-level permissions
middleware/             Sessions context, CSRF, validation and image processing
views/                  EJS pages and shared header/footer/product cards
public/css/             Responsive blue-and-white design
public/js/              Delete confirmations and upload-size feedback
public/images/          Bundled original product illustrations
public/uploads/         Validated student-uploaded WebP images
scripts/                Seed data, secure admin creation and illustration source
test/                   Integration tests against a disposable MongoDB instance
```

## Security and implementation notes

- bcrypt hashes passwords with cost 12; password fields are excluded from queries by default.
- Session IDs regenerate at login/registration. MongoDB persists sessions. Cookies are HTTP-only and SameSite=Lax; production uses Secure cookies.
- All modifying forms use a random session-bound CSRF token, compared in constant time. Multipart forms are parsed in memory before CSRF validation; files are written only after validation. Upload endpoints require authentication and have rate limits.
- Input is length/type/range validated, fields are explicitly allowlisted, and search regex input is escaped. EJS escapes user content on output.
- Ownership and admin checks run on the server. Active account status is checked on every request; disabled accounts lose authenticated access.
- Unique database indexes prevent duplicate emails and duplicate buyer/product requests.
- Uploaded images are size-limited, decoded and re-encoded using sharp; filenames are random and no user-provided file paths are trusted.
- Helmet adds security headers, including a same-origin content security policy. Bootstrap and images are served locally.
- No credentials or password hashes appear in rendered pages or logs. Login and registration attempts are rate limited.
- For production, use HTTPS and `NODE_ENV=production`. Set `TRUST_PROXY=1` only when behind one trusted reverse proxy. Persistent uploads, backups, HTTPS termination and shared rate limiting for multiple app instances are deployment responsibilities.
- This is a small single-server mini-project. Multi-document cleanup is not transactional; a large production deployment should add database transactions and reconciliation for concurrent listing deletion/request activity.

## Testing

```powershell
npm test
```

Tests use `mongodb-memory-server` to start a real, temporary MongoDB server, independent of your `.env` database. The first run downloads a MongoDB binary and requires internet access. Tests cover registration, hashing, duplicate emails, login/logout, CSRF, listing/upload validation, search/filtering, ownership, purchase acceptance/rejection, contact privacy, sold listings, student disabling and admin deletion. Test uploads and the test database are cleaned up afterward.

## Troubleshooting

- **Startup database error:** ensure the local MongoDB service is running, or check the Atlas IP allowlist, credentials, database name and network access. Prefer `127.0.0.1` for local MongoDB.
- **Session configuration error:** replace the placeholder with a random secret of at least 32 characters.
- **Port in use:** stop the process using 8080 or change `PORT` in `.env`.
- **Login does not persist:** use `NODE_ENV=development` for local HTTP. Secure production cookies require HTTPS.
- **Form expired:** reload the form after login/logout or a session expiry and submit again.
- **Image rejected:** choose a real JPEG/PNG/WebP under 5 MB; renaming another file to `.jpg` will not work.
- **npm download failure:** check network/proxy access to the npm registry; do not disable TLS validation.
- **Test binary download failure:** allow MongoDB downloads or configure `MONGOMS_SYSTEM_BINARY` with an existing compatible `mongod.exe`.

See `TESTING.md` for the actual verification results from this workspace.

## Dependency audit limitation

The final online npm audit reports **5 critical package entries** stemming from the MongoDB driver dependency (two underlying advisories: SRV host validation and OIDC host restrictions). These affect the dependency graph for Mongoose, connect-mongo and the test server. The compatible driver is pinned through an override to `^6.22.0`, which fixes the separately reported timeout advisory. The image processor is upgraded to patched `sharp@0.35.6`.

The driver releases addressing the remaining advisories require Node **20.19.0 or newer**; this machine has **20.18.0**. Unsupported engine versions were not installed. This project therefore has an unresolved dependency security limitation and should not be treated as ready for public deployment. Use a local database for the mini-project demonstration. Before public or Atlas deployment, upgrade Node to a supported LTS, migrate Mongoose and its driver/session dependencies together to patched compatible versions, remove the version-6 driver override, and rerun tests and `npm audit`. Do not use `npm audit fix --force` blindly: its suggested old Mongoose downgrade is not a valid upgrade path.

Advisories: [SRV validation](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c), [OIDC host restrictions](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).
