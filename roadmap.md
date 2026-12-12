# Mobile Unique
- [x] Persian RTL storefront and product imagery.
- [x] Cart → saved order with server-calculated prices.
- [x] Repair request, collection address and private tracking.
- [x] Admin products, orders, customers, repairs and tariff editing.
- [x] Owner-only admin activation: verified owner account explicitly assigned the sole admin role; no ordinary signup receives access.
- [x] Verified /admin with the real owner session: all five tabs and hard refresh passed; authenticated ordinary user and signed-out visitor denied. Server checks verified identity/email and database role; RLS protects all admin tables. Read admin CRUD, tariff editor and public order/repair RPCs: no alternate path grants administration. No store records changed.
- [x] Focused tests and mobile/desktop checks.
- [x] Email confirmation redirect: hosted Site URL and allowlist verified; signup now uses published /admin; routing tests, live signup request, confirmed session and published page HTTP 200 checked. Confirmation unchanged.
- [ ] Publish redirect correction and verify a fresh email link end-to-end: waits on publication and access to a real test inbox (reserved test addresses are rejected).
