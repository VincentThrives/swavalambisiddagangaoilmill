# Swavalambi Siddaganga Oil Mill — online ordering

A new storefront and order system for <https://www.swavalambisiddagangaoilmill.com>.

- **Frontend:** Angular 18 (standalone components, signals), `frontend/`, dev port **4220**
- **Backend:** Spring Boot 3.3 / Java 21, JPA, JWT admin auth, `backend/`, port **8095**
- **Database:** MongoDB. Locally it uses a MongoDB server on this machine (`mongodb://localhost:27017/oilmill`); in production set `MONGODB_URI` to a MongoDB Atlas connection string. Products keep their sizes inside them and orders keep their items inside them; numeric ids (products, sizes, orders) come from a small `counters` collection, so the website's ids are stable.

## What customers get
- Oils on screen the moment the page opens (short hero; the product grid overlaps it).
- Each card: size toggle (5L / 15L) with per-litre price, MRP and % off, quantity stepper, **Add to cart** and **Buy now**.
- **Quick order** list view: every oil and size on one screen, for repeat customers.
- Cart drawer with a free-delivery progress bar, plus a sticky checkout bar on mobile.
- One-page checkout: no login and no OTP. Choose home delivery or pickup from the mill, then **pay online through Razorpay** (UPI, cards, net banking, wallets). There is no cash on delivery. Returning customers' details are pre-filled.
- If payment is cancelled, the cart and the unpaid order are kept. "Retry payment" reuses the same order, and the Track order page has a "Pay now" button.
- Order confirmation with order number, a status timeline and a one-tap "Send order on WhatsApp".
- Order tracking by order number + mobile number. It shows the date and time of each step and updates by itself every 30 seconds while open.
- Bulk / wholesale enquiry form, a floating WhatsApp button, Kannada oil names, story, process, reviews and FAQ.

## What the mill gets (`/admin`)
- Today's orders, open orders, revenue, litres sold, and sales by oil.
- Order list with search and status filters. Move an order from Placed to Confirmed, Packed, Out for delivery, Delivered or Cancelled. After each change, one tap opens WhatsApp with the update typed in (English and Kannada). Call or WhatsApp the customer in one tap. Export to CSV.
- Edit prices, MRP, stock (sold out per size), ribbon, description and image. Changes go live immediately.
- Enquiries inbox with a "handled" flag.

Dev login: `admin` / `Oil@12345`. **Change it in production** with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## Super admin and admins

- **Super admin (owner)**: open `/superadmin` (also `/super-admin`). It is not linked anywhere and is hidden from search engines. Username and password come from `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD`, so it can never be deleted or locked out of the database. It has every admin feature plus a **Team** tab: add admins, turn a login off or on, reset a password, remove an admin. Turning off or resetting signs that admin out immediately.
- **Admins (staff)**: sign in at `/admin/login` (the footer "Mill login" link) and manage orders, prices, stock and enquiries. They cannot see or open the Team tab or `/api/superadmin/**`. The first admin is created on first start from `ADMIN_USERNAME` / `ADMIN_PASSWORD`; after that, admins are managed in the Team tab.
- All staff logins lock for 15 minutes after 5 wrong passwords. **Set strong `SUPERADMIN_PASSWORD` and `ADMIN_PASSWORD` before going live.** This repository is public, so the development defaults are public: once a real `JWT_SECRET` is set, the server refuses to start while either password is still the default.

## Customer accounts

Customers can sign up and log in with their **mobile number + password** (header → "Log in"). Ordering without an account still works. "My account" (`/account`) has:
- **My orders**: orders placed while logged in, with full details, "Pay now" for unpaid ones and "Order again". Guest orders are not shown there (a mobile number is not verified at sign-up, so guest orders stay on Track order, which needs the order number too).
- **Addresses**: up to 10 saved addresses, one default. At checkout one tap fills the form; a newly typed address can be saved.
- **Profile**: name, email, change password. The mobile number is the login and is changed by the mill on request.

Security: passwords are BCrypt-hashed; login locks for 15 minutes after 5 wrong attempts; customer tokens last 30 days (`app.jwt.customer-ttl-days`) and carry a CUSTOMER role, so they can never open `/api/admin/**`. Forgotten passwords: the customer calls the mill (an OTP reset needs an SMS provider such as MSG91, not set up yet).

## Run locally
Needs MongoDB Community Server running locally (Windows service "MongoDB", port 27017). The oils are added automatically on first start.
```powershell
cd backend; .\mvnw.cmd -DskipTests package; java -jar target\siddaganga-oil-mill.jar
```
```powershell
cd frontend; npm install; npm start
```
Open http://localhost:4220. The dev server proxies `/api` to `localhost:8095`.

## Tests
Backend (116 tests): what is sent to PhonePe and Razorpay and what happens when they fail (against stand-ins), reviews, review photos and review messages (against a stand-in, nothing real is sent), order totals, payment rules (wrong amount, forged signature, webhooks, paying again), logins and lockout, super admin and admin team, customer accounts and addresses, enquiries, dashboard, product photos, and the production password guard. They need the local MongoDB running; each run uses its own throwaway database (`oilmill_test_…`) and deletes it afterwards, so your data is untouched.
```powershell
cd backend; .\mvnw.cmd test
```
Frontend (308 tests, headless Chrome): the shop assistant's answers in both languages, its window and voice, every page and service, including checkout and retrying a payment, the PhonePe return page, Razorpay, login, My account, tracking, product pages, cart, reviews, admin dashboard and team, policies, both languages, and checks that no page links to `/superadmin`.
```powershell
cd frontend; npm run test:ci
```

## Customer reviews
- **Writing**: once an order is Delivered, each oil in it gets a **Rate this oil** button (My account, or Track order for guests): 1–5 stars and an optional message. One review per oil per order, so every review is from a real buyer.
- **Approving**: a new review is hidden until someone presses **Approve** in the dashboard's **Reviews** tab, where it can also be hidden or answered. The shop shows only the first name and town.
- **On the shop**: the average, star bars and reviews are on each oil's page; cards show stars from the third approved review.
- **Asking by hand**: every delivered order in the dashboard has "Ask for a review on WhatsApp", which opens WhatsApp with the message typed in. Free, no setup.

Three switches for the super admin (Reviews tab), all **off** at first:

| Switch | When on | Needs |
|---|---|---|
| Customer photos | Up to 3 photos per review. Shrunk to about 200 KB, location data removed, stored in MongoDB. Turning it off hides the photos but keeps them. | Nothing. The free 512 MB Atlas database holds roughly 2,000 photos along with everything else. |
| WhatsApp review request | One automatic message when an order is marked Delivered | A WhatsApp Business Platform (Cloud API) account, charged per message by Meta |
| SMS review request | One automatic SMS when an order is marked Delivered | An MSG91 account with DLT registration, charged per SMS |

The WhatsApp and SMS switches stay locked until these are set on the API service:

| Variable | Where it comes from |
|---|---|
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Meta for Developers → your app → WhatsApp → API setup (use a permanent system-user token) |
| `WHATSAPP_REVIEW_TEMPLATE`, `WHATSAPP_REVIEW_LANGUAGE` | Name and language code (`en`, `en_US`, `kn`) of the approved template |
| `MSG91_AUTH_KEY`, `MSG91_REVIEW_TEMPLATE_ID` | MSG91 dashboard; the template must be DLT-approved |

Submit this text for approval. The values are always: first name, then order number. Use your live shop address in the link.
- WhatsApp: `Namaste {{1}}, thank you for buying from Swavalambi Siddaganga Oil Mill. How was your oil? Please rate order {{2}} at https://<shop-address>/track`
- SMS: `Namaste ##VAR1##, thank you for buying from Swavalambi Siddaganga Oil Mill. Please rate order ##VAR2## at https://<shop-address>/track`

## Shop assistant (chat and voice)

The "Ask us" button answers questions about oils, prices, delivery and orders in English and Kannada, typed or spoken. It can add an oil to the cart, track an order (order number and mobile number both needed) and take a bulk enquiry. It costs nothing to run and needs no keys: there is no AI service behind it.

- **Answers** are word rules in `frontend/src/app/core/assistant.ts`. Prices and stock come from the live catalogue. It never takes payments, changes prices, cancels orders or gives health advice.
- **Voice** (`core/voice.service.ts`) uses the customer's own browser: the mic button only shows where the browser can listen, and answers are read aloud only if the device has a voice for the language. Kannada support differs between phones; typing always works. The mic needs HTTPS (or localhost).
- **Questions it could not answer** are listed in the dashboard's Assistant tab, most asked first, with phone numbers and emails hidden. They are deleted 30 days after they were last asked.
- **On/off**: the super admin's switch is in the same tab (on by default). When it is off, the WhatsApp button is shown instead.

To teach it something new, add the words and an answer (EN and KN) in `assistant.ts` and a line in `assistant.spec.ts`.

## Online payments (PhonePe, recommended)

PhonePe is shown first at checkout. Customers go to PhonePe's secure page (on a phone the UPI app opens directly), pay, and come back to `/payment/return`. There, the server asks PhonePe's Order Status API whether the payment completed for the full amount. The browser is never trusted. The webhook is a backup for customers who close the tab before coming back. If only one gateway has keys, only that one is shown.

Going live with PhonePe:
1. Sign up at PhonePe Business (business.phonepe.com) and finish KYC with the mill's PAN, bank account and GST (if any). Give the website URL; the four policy pages above must be live.
2. Test first: under Developer Settings, use the **UAT / sandbox** credentials. Set `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, `PHONEPE_CLIENT_VERSION` (usually `1`), and leave `PHONEPE_ENV=sandbox`.
3. Set `SITE_URL` to the public storefront address (for example `https://www.swavalambisiddagangaoilmill.com`). PhonePe sends customers back to `SITE_URL/payment/return`.
4. Webhook: in Developer Settings → Webhook, add `https://<api-host>/api/payments/phonepe/webhook`, choose the username/password (SHA) method, tick `checkout.order.completed` and `checkout.order.failed`, and put the same values in `PHONEPE_WEBHOOK_USERNAME` / `PHONEPE_WEBHOOK_PASSWORD`.
5. Go live: swap in the production credentials and set `PHONEPE_ENV=production`.

## Google Pay

Google Pay has no separate payment gateway for Indian websites. It is UPI, so the "Google Pay" option at checkout runs through Razorpay, and needs no extra keys or sign-up. Razorpay Checkout opens with a "Pay with Google Pay" block on top: on a phone it opens the GPay app directly (UPI intent), and on a computer it shows a QR code to scan with GPay. Cards and other methods stay below it. The payment is verified on the server exactly like any Razorpay payment. It shows only when Razorpay keys are set, and UPI must be enabled on the Razorpay account (it is by default).

## Online payments (Razorpay, second option)

How it works:
1. At checkout the server saves the order as `AWAITING_PAYMENT` and creates a Razorpay order for the exact total. The amount comes from the database, never from the browser.
2. The browser opens Razorpay Checkout. On success it sends the payment id and signature to `POST /api/orders/{no}/verify`.
3. The server checks the HMAC signature, then fetches the payment from Razorpay and confirms the order id, the amount and that the status is `captured`/`authorized`. Only then is the order marked **PAID** and set to `PLACED`.
4. Backup: the webhook at `POST /api/payments/razorpay/webhook` (`payment.captured`, `order.paid`) marks the order paid even if the customer closed the browser. It is signature-checked.

The mill cannot pack or ship an unpaid order; it can only cancel it. Revenue and order stats count paid orders only.

**Going live (the mill owner does this, about 1–2 days for Razorpay KYC):**
1. Sign up at <https://dashboard.razorpay.com> with the business PAN, GST (if any), bank account and website URL. Razorpay checks the policy pages: give them `/legal/terms`, `/legal/privacy`, `/legal/refund`, `/legal/shipping` and `/contact`. The text lives in `frontend/src/app/core/policies.ts`; the mill should confirm the delivery areas and times, the 48-hour damage-report window and the refund timelines before going live.
2. Test first: in Test Mode, copy `rzp_test_…` keys to `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` and pay with Razorpay's test UPI/cards.
3. Settings → Payment capture: keep **automatic capture** on.
4. Webhooks: add `https://<api-host>/api/payments/razorpay/webhook`, tick `payment.captured` and `order.paid`, set a secret, and put the same secret in `RAZORPAY_WEBHOOK_SECRET`.
5. After KYC approval, switch to `rzp_live_…` keys.

Local testing without keys: start the API with `--app.payments.mock=true` (already set in the `oilmill-api` launch config). A "TEST MODE" confirm box replaces Razorpay. **Never set `PAYMENTS_MOCK=true` in production.**

Signature checks are unit-tested in `backend/src/test/.../RazorpayGatewayTest.java` (`.\mvnw.cmd test`).

## Production settings (env vars)
| Var | Purpose |
|---|---|
| `PORT` | HTTP port (Render sets this) |
| `JWT_SECRET` | ≥ 64 characters, required |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Mill login |
| `MONGODB_URI` | MongoDB Atlas connection string **including the database name**, e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/oilmill?retryWrites=true&w=majority` |
| `SITE_URL` | Public storefront address; PhonePe returns customers to `SITE_URL/payment/return` |
| `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, `PHONEPE_CLIENT_VERSION` | PhonePe Business dashboard → Developer Settings |
| `PHONEPE_ENV` | `sandbox` (default, no real money) or `production` |
| `PHONEPE_WEBHOOK_USERNAME`, `PHONEPE_WEBHOOK_PASSWORD` | The username/password set on the PhonePe webhook |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | From the Razorpay dashboard → API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | The secret you set on the webhook |
| `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD` | Hidden owner login at /superadmin (manages admins). Use a strong password. |
| `CORS_ORIGINS` | Comma-separated frontend origins, e.g. `https://www.swavalambisiddagangaoilmill.com` |

Frontend: set `apiBase` in `src/environments/environment.prod.ts` to the deployed API URL, then `npm run build` (output: `dist/frontend/browser`).

## Deploy on Render (Blueprint)
1. Create the MongoDB Atlas database first (next section) and copy its connection string.
2. Render dashboard → **New → Blueprint** → pick this repository (branch `main`). `render.yaml` creates:
   - **siddaganga-oil-mill-api**: the API, a Docker web service built from `backend/Dockerfile` (Singapore region).
   - **swavalambi-siddaganga-oil-mill**: the storefront, a static site built from `frontend/`, with every page address rewritten to `index.html`.
3. Render asks for the secret values: `MONGODB_URI`, `JWT_SECRET` (64+ random characters), `ADMIN_USERNAME`/`ADMIN_PASSWORD`, `SUPERADMIN_USERNAME`/`SUPERADMIN_PASSWORD`. Payment keys can stay empty until the mill has them.
4. After the first deploy, check the two addresses Render gave. If they are not `https://siddaganga-oil-mill-api.onrender.com` and `https://swavalambi-siddaganga-oil-mill.onrender.com` (names already taken), update `apiBase` in `frontend/src/environments/environment.prod.ts` and the API's `SITE_URL` / `CORS_ORIGINS`, then redeploy.
5. Free web services sleep after 15 minutes without visitors; the first request then takes about a minute. Use a paid instance for the live shop.

## MongoDB Atlas (production database)
1. At <https://cloud.mongodb.com> create a project and a cluster (the free M0 tier is enough to start). Pick the **Mumbai (ap-south-1)** region, close to Tumakuru.
2. **Database Access**: add a database user with a strong password (role: read and write to any database).
3. **Network Access**: allow the server to connect. Render's free web services have no fixed IP, so add `0.0.0.0/0` (access is still protected by the user and password), or use the outbound IPs Render lists for a paid service.
4. **Connect → Drivers**: copy the `mongodb+srv://…` string, put in the password, and add `/oilmill` before the `?`. Set it as `MONGODB_URI` on the server. The oils, indexes and first admin are created on first start.

## Pricing rules
- Prices are always calculated on the server from the database, never trusted from the browser.
- Delivery is free from ₹2,500 and ₹99 below that; pickup is free. To change this, edit `app.shop.*` in `application.properties` and `FREE_DELIVERY_ABOVE` / `DELIVERY_FEE` in `frontend/src/app/core/cart.service.ts`.
- Catalogue seeded from the live site (Dec 2026): Groundnut, Sunflower, Sesame, Safflower, Coconut and Mustard oil in 5L and 15L. Product photos are loaded from the mill's existing Cloudinary account.
