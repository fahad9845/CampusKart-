# Testing CampusKart

## Verified in this workspace

- `npm test`: 2 LocalStorage tests passed (first-run seeding, persistence, reset and invalid saved data).
- `npm run build`: production build passed.
- Browser smoke tests against Vite development and production preview: registration/login/logout, profile editing, listing image upload and persistence after refresh, search, category/price filtering and sorting, listing edit/mark-sold/delete, purchase request acceptance/contact privacy, admin student toggles/listing removal/demo reset.
- Mobile viewport at 390 × 844: document width stayed within the viewport; no browser console errors were observed during the smoke tests.

To rerun the automated checks:

```powershell
npm test
npm run build
```

Manual browser smoke-test checklist:

1. Open the Vite URL and confirm sample listings appear.
2. Register a student and confirm the dashboard opens.
3. Edit the profile, add a listing, refresh, and confirm both remain.
4. Search by listing name, apply a category/price filter, and sort the results.
5. Open the listing as another student, send a request, then accept it as its seller. Confirm seller contact appears only after acceptance.
6. Edit, mark sold, and delete a listing from the seller dashboard.
7. Log in as the demo admin, disable/enable a student and remove a listing.
8. Use **Reset local data** and confirm the original sample data returns.

All application data is local to the current browser. No database or external service is contacted.
