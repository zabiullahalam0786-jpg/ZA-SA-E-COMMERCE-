# Security Summary

**Reviewed Files**: 25  
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Stale Admin Sessions | `server.ts` | 257 | Changing the Super Admin password or enabling `ADMIN_PASSCODE` did not invalidate previously issued Bearer session tokens until their 8-hour expiry elapsed. | High | Fixed | Embedded a hash-derived session version stamp (`ver`) into database-backed admin tokens, verified it in `requireSuperAdmin`, and rejected `database`-issued tokens when `ADMIN_PASSCODE` enforcement is active. |
| Email Exposure & Bypass | `server.ts` | 855 | `/api/admin/auth/status` exposed an unauthenticated admin email hint, and env-passcode sign-in needed strict timing-safe email verification whenever `ADMIN_EMAIL` is set. | Medium | Fixed | Removed `hintEmail` from the unauthenticated status endpoint and UI autofill, and enforced timing-safe email matching against `ADMIN_EMAIL` in `/api/admin/auth/login`. |
| Suspended Customer Orders | `server.ts` | 740 | `POST /api/orders` looked up matching customer IDs without blocking accounts marked as `suspended`. | Medium | Fixed | Selected customer `status` alongside `id` and returned `403 Forbidden` when an order email belongs to a suspended customer account. |
| Category Commission & Visibility | `server.ts` | 285 | Category-level commission rates were not applied during order splitting, and deactivated categories (`isActive: false`) still allowed direct `/api/products/:id` lookups and orders. | Medium | Fixed | Resolved effective commission in `computeOrderPreview` (`sellerOverride ?? categoryOverride ?? defaultRate`) and filtered inactive categories cleanly across `/api/products`, `/api/products/:id`, and `computeOrderPreview`. |
| Duplicate Category Overwrite | `server.ts` | 1195 | `POST /api/admin/categories` called upsert without checking whether a category slug already existed, allowing accidental overwrite of active categories. | Medium | Fixed | Normalized slug hyphens and rejected duplicate category creation requests with `409 Conflict`, routing updates strictly through `PATCH /api/admin/categories/:slug`. |
| Malformed Payload Errors | `server.ts` | 1425 | Invalid JSON request bodies produced default HTML stack responses instead of structured API JSON responses. | Low | Fixed | Added a global Express JSON error-handling middleware returning `400 Bad Request` for syntax errors and `500` JSON without leaking stack traces. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin Secrets & Credentials | `server.ts`, `src/pages/admin/AdminLoginPage.tsx` | `ADMIN_EMAIL`, `ADMIN_PASSCODE`, and `SESSION_SECRET` are read strictly server-side from `process.env`; built frontend bundles contain zero secret values or env lookups. |
| Password Hashing & Token Integrity | `server/db.ts`, `server.ts` | Customer and Super Admin passwords use random 16-byte salts with `scryptSync` and timing-safe comparison; session tokens use HMAC-SHA256 signatures verified via `timingSafeEqual`. |
| First-Run Admin Claim & Least Privilege | `server/db.ts`, `server.ts` | Customer self-registration hardcodes `role: 'customer'` and rejects `requestedRole: 'super_admin'` (`403`); initial Super Admin claim uses an atomic `BEGIN IMMEDIATE` transaction that locks after first setup or when `ADMIN_PASSCODE` is set. |
| Route Authorization | `server.ts` | All 20 `/api/admin/*` endpoints pass through `requireSuperAdmin`, returning `401` for missing/invalid tokens and `403` for non-admin customer sessions. |
| Database Queries | `server/db.ts` | All SQLite reads and writes use parameterized prepared statements (`?`), preventing filter or login query injection. |
| Client Token Storage | `src/context/StoreContext.tsx` | Auth tokens remain in React memory (not `localStorage` or `sessionStorage`), eliminating persistent script access across browser restarts. |

---

## PoC Verification

### 1. Stale Super Admin Token After Password Rotation or Env Override

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Session Revocation on Credential Rotation |
| Impact | High |
| Affected File | `server.ts:247`, `server.ts:257`, `server.ts:1060` |
| Test Scenario | Call `GET /api/admin/dashboard` with `Bearer <old_token>` immediately after updating password via `PATCH /api/admin/profile`, or call with a database-issued token when `ADMIN_PASSCODE` is enabled. |

#### How It Was Fixed
Added a `ver` claim (`password_hash.slice(0, 16)`) to every database-backed Super Admin token issued at bootstrap, login, and profile update, verified via `timingSafeTextEqual` inside `requireSuperAdmin`, alongside rejecting non-`env_passcode` admin tokens whenever `ADMIN_PASSCODE` is configured.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Admin updates password at `PATCH /api/admin/profile` (`server.ts:1008`) | `updateAdminProfileRecord` generates new salt/hash in `admin_accounts` and issues fresh token (`ver` updated) |
| 2 | Caller replays previous token at `GET /api/admin/dashboard` (`server.ts:1068`) | Request enters `requireSuperAdmin` (`server.ts:213`) |
| 3 | `requireSuperAdmin` compares `payload.ver` to `dbAdmin.password_hash.slice(0, 16)` (`server.ts:257`) | Mismatch triggers `401 Super Admin session invalidated. Please sign in again.` |
| 4 | When `ADMIN_PASSCODE` is active, any database-sourced token reaches `server.ts:247` | Rejected with `401 Server ADMIN_PASSCODE enforcement active. Please sign in again.` |

#### Conclusion
**Fix Verified** - Password rotation and server `ADMIN_PASSCODE` activation both immediately revoke prior database-backed Super Admin tokens.

---

### 2. Suspended Customer Bypass via Guest-Style Order Checkout

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Account Status Check on Order Placement |
| Impact | Medium |
| Affected File | `server.ts:735` |
| Test Scenario | Suspend customer `audit.customer@example.com` via `PATCH /api/admin/customers/:id`, then send `POST /api/orders` using that customer's email address. |

#### How It Was Fixed
Extended the customer lookup inside `POST /api/orders` to fetch `status` alongside `id` and reject any submission matching a `suspended` customer record before starting the database order transaction.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Suspended customer email submitted to `POST /api/orders` (`server.ts:714`) | Normalized `customerEmail` is looked up in `customers` |
| 2 | `SELECT id, status FROM customers WHERE email = ?` returns `status: 'suspended'` (`server.ts:735`) | Account status check reached at `server.ts:739` |
| 3 | `matchedCust.status === 'suspended'` matches before `BEGIN IMMEDIATE` | Returns `403` and aborts order insertion |

#### Conclusion
**Fix Verified** - Suspended customers are blocked from logging in, refreshing sessions, and placing orders.

---

### 3. Duplicate Category Creation Overwrite & Disabled Category Bypass

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Uniqueness Check & Inconsistent Category Filter |
| Impact | Medium |
| Affected File | `server.ts:285`, `server.ts:479`, `server.ts:1190` |
| Test Scenario | Send `POST /api/admin/categories` with `{ slug: "electronics", name: "Overwrite Attempt" }`, and request `GET /api/products/zasa-electronics-01` after setting `electronics` `isActive: false`. |

#### How It Was Fixed
Added an existence check returning `409 Conflict` on `POST /api/admin/categories` for existing normalized slugs, and aligned `computeOrderPreview` and `GET /api/products/:id` with `queryStorefrontProducts` so inactive categories are excluded consistently and active category commission rates participate in order previews.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Duplicate slug `electronics` sent to `POST /api/admin/categories` (`server.ts:1166`) | Normalized slug checked against `listCategories(true)` at `server.ts:1190` |
| 2 | Match found in existing categories | Returns `409 Conflict` without modifying existing category row |
| 3 | Product `zasa-electronics-01` requested at `GET /api/products/:id` while category inactive (`server.ts:477`) | `activeCatSlugs.has(found.product.category)` evaluates `false` at `server.ts:482` and returns `404` |

#### Conclusion
**Fix Verified** - Duplicate slugs cannot overwrite existing categories, and inactive categories consistently hide their products across search, detail lookups, and order previews.

---

### 4. Unauthenticated Email Exposure & Passcode Auth Enforcement

#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Field Exposure in Unauthenticated Status Endpoint |
| Impact | Medium |
| Affected File | `server.ts:850`, `server.ts:930`, `src/pages/admin/AdminLoginPage.tsx` |
| Test Scenario | Call `GET /api/admin/auth/status` unauthenticated and attempt `POST /api/admin/auth/login` with mismatched email while `ADMIN_EMAIL` and `ADMIN_PASSCODE` are set. |

#### How It Was Fixed
Removed `hintEmail` and any admin personal placeholder/autofill from both `/api/admin/auth/status` and `AdminLoginPage.tsx`, and enforced timing-safe verification of both `ADMIN_EMAIL` (when configured) and `ADMIN_PASSCODE` before issuing an `env_passcode` session token.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `GET /api/admin/auth/status` (`server.ts:850`) | Returns only boolean readiness flags (`bootstrapRequired`, `envPasscodeActive`, `envEmailConfigured`, `claimedAdminExists`) |
| 2 | Login submitted with `email: "wrong-admin@zasa.local"` while `ADMIN_EMAIL="audit-owner@zasa.local"` | `timingSafeTextEqual(email, expectedEmail)` fails at `server.ts:935` |
| 3 | Login handler responds immediately | Returns `401 Invalid Super Admin credentials.` without issuing a token |

#### Conclusion
**Fix Verified** - Unauthenticated callers receive no admin email hint, and `ADMIN_PASSCODE` authentication strictly validates `ADMIN_EMAIL` via timing-safe comparison.
