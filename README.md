# CampusKart — Student Marketplace

CampusKart is a React website for students to browse, buy and sell used campus essentials. It keeps the original CampusKart layout, styling and illustrations. The demo runs entirely in the browser: user accounts, listings, requests and profile changes are saved in LocalStorage.

There is no backend, external database, MongoDB installation, Atlas account or environment configuration.

## Requirements

- Node.js 20.18.0 or newer
- npm (included with Node.js)
- A modern browser with LocalStorage enabled

## Install and run

Open this project folder in VS Code, then use its terminal:

```powershell
npm install
npm run dev
```

Open the local address printed by Vite (normally **http://127.0.0.1:5173**).

Create and preview a production build:

```powershell
npm run build
npm run preview
```

## Demo accounts

Demo data is created automatically the first time the website opens in a browser.

| Role | Email | Password |
| --- | --- | --- |
| Student | `demo1@campuskart.example` | `CampusKartDemo1!` |
| Admin | `admin@campuskart.demo` | `CampusKartAdmin!` |

You can register additional student accounts from the Register page. Registration cannot create administrator accounts.

## Features

- Responsive marketplace home page, category tiles and listing cards
- Product search, category/campus/price filters, sorting and pagination
- Product detail pages with condition, seller profile and campus meetup information
- Student registration/login, logout and editable name, email and college profile
- Student dashboard with listing management and sent/received purchase requests
- Add and edit listings; uploaded images are resized in the browser before storage
- Delete listings, mark them sold, and accept/reject purchase requests
- Seller contact is shown to the seller and to buyers whose request is accepted
- Admin dashboard to disable/enable demo student accounts and remove listings
- Sample accounts and 16 sample listings seeded automatically on first visit
- Admin-only reset button restores the original sample data

CampusKart is a hackathon/demo app, not a production authentication service. Demo passwords and data are stored in browser LocalStorage and are not encrypted or shared across devices. Do not enter real passwords, private information or payment details. The app does not process payments.

## Local data and reset

Data is saved only in the current browser profile. Refreshing the page does not remove it. Different browsers or devices have separate demo data.

To restore the original sample students and listings, sign in as the admin and choose **Reset local data** on the Admin dashboard. Alternatively, in the browser developer console run:

```js
localStorage.removeItem('campuskart-demo-v1');
localStorage.removeItem('campuskart-demo-session');
location.reload();
```

The website initializes fresh demo data after those keys are removed. Browser privacy settings that block LocalStorage prevent the demo from running.

## Project structure

```text
index.html             Vite entry page
src/App.jsx            Marketplace pages, navigation and demo interactions
src/data.js            Categories and first-run sample accounts/listings
src/storage.js         Browser persistence and image resizing
src/style.css          Existing CampusKart design styles
src/layout.css         Existing responsive layout rules
src/app.css            Small styles for the added profile/reset controls
public/images/         Bundled CampusKart product illustrations
scripts/assets.js      Optional illustration generator
test/storage.test.js   LocalStorage behavior tests
```

The dependency list contains React, Vite, Bootstrap CSS and the React Vite plugin. There are no Express, Mongoose or MongoDB packages.
