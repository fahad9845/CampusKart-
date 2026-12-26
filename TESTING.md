# Verification results

Verified in this workspace using Windows PowerShell and Node.js 20.18.0.

## Passed

- `npm install`: installed successfully; package-lock.json included. No unsupported Node engine warnings.
- `node --check`: all application, script and test JavaScript files passed syntax checks.
- `npm test`: **10 tests passed, 0 failed**, against an actual disposable MongoDB server with MongoDB-backed sessions.
- Anonymous home page, local Bootstrap and bundled image routes.
- Registration, bcrypt password hashing, duplicate email rejection, invalid input rejection and role escalation prevention.
- Login, incorrect password rejection, session regeneration and logout.
- CSRF rejection for missing, malformed and invalid tokens, including empty request bodies.
- Creating and editing product listings with decoded/re-encoded image uploads.
- Rejection of fake image data, spoofed SVG images, uploads above 5 MB and invalid prices.
- Search, category/college/price filtering, sorting routes and invalid price ranges.
- Seller ownership enforcement for edits, deletes and sold actions.
- Self-request and duplicate-request prevention; accepted and rejected requests.
- Contact data hidden from anonymous and unrelated students; exposed to accepted buyers.
- Sold listings removed from public search.
- Admin role protection, admin dashboard, disabling/re-enabling students, protected access revocation, hiding disabled sellers, listing removal and request cleanup.
- Seed script created 16 listings; running it again added 0 and preserved existing data.
- Admin CLI created one administrator in the disposable database.
- Desktop page rendered and visually inspected in headless Edge at 1440 × 1200.
- Mobile home page rendered and visually inspected with device emulation at 390 × 844. Home and registration pages measured 390-pixel document width with no horizontal overflow. A preliminary screenshot used Edge's larger minimum desktop viewport and was superseded by actual device emulation.

## Remaining limits

- No user-provided Atlas cluster or persistent local MongoDB service was configured. Database integration was tested using a real temporary MongoDB process, not a mocked database. The temporary preview database is not the normal application database.
- Production HTTPS, external reverse proxies, mobile calling apps and real campus meetups were not tested.
- Browser screenshots verified home and registration layout; the full workflows were exercised by HTTP integration tests rather than browser clicks on every button.
- Sample product visuals are original illustrations, not photographs of real items. Sample contact numbers cannot be called.
- The final **online** npm audit reports **5 critical package entries** inherited from the compatible MongoDB driver. Two underlying advisories remain; the timeout advisory and image-processing advisories were fixed. See README's dependency audit limitation. Offline npm output saying “0 vulnerabilities” does not represent an online audit.
- `npm ls` may show two extraneous optional WASM artifacts installed by sharp's installation process (`@emnapi/runtime` and `@img/sharp-wasm32`). Native image conversion was tested successfully; there are no missing or invalid runtime dependencies.
