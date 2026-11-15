# Foodly — React frontend

React 18 + Vite frontend for the Spring Boot Food Delivery backend. Plain CSS, React Router, `fetch`, `lucide-react` icons.

## Setup

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Backend URL is read from `.env` (see `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:8080
```

The backend must allow the frontend origin in CORS (`CORS_ALLOWED_ORIGINS`, default `http://localhost:5173`).

## Backend environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | Razorpay key id (test: `rzp_test_...`) | empty → online payment disabled |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret (server only, never in frontend) | empty |
| `JWT_SECRET` | JWT signing secret, ≥ 32 chars | local dev value |
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | MySQL connection | local dev values |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173` |

## Structure

```
src/
  services/   http.js (fetch client, JWT, 401 handling) + index.js (one service per controller)
  context/    AuthContext, CartContext, ToastContext
  hooks/      useAsync, useCatalog, useRazorpay
  layouts/    MainLayout (customer), AdminLayout (sidebar)
  components/ Header, Footer, FoodCard, AddressForm, RouteGuards, ui (spinner, modal, badges...)
  pages/      Home, Menu, FoodDetails, Login, Register, Cart, Checkout, Payment, PaymentResult,
              Orders, OrderDetails, Account, Addresses, NotFound
  pages/admin Dashboard, AdminOrders, AdminFoods, AdminCategories, AdminRestaurants
  styles/     base.css, components.css, pages.css, admin.css
  utils/      format.js, images.js
```

`legacy-backup/` holds the previous version of replaced files and is not used by the build.

## Order & payment flow

1. Checkout → `POST /api/orders/create?addressId=` → order is **PLACED**, cart cleared.
2. Payment page → `POST /api/payments/razorpay/order?orderId=` (server sets the amount from the order total).
3. Razorpay Checkout opens; on success → `POST /api/payments/razorpay/verify`. The server checks the signature
   and re-fetches the payment from Razorpay (order id, amount, captured) before marking it **SUCCESS** and the
   order **CONFIRMED**.
4. Failure / dismissal → `POST /api/payments/razorpay/failure`; the order stays PLACED and can be paid later
   from *My orders*.

Only `PLACED → CONFIRMED` is used. Admins can confirm an order only if it has a verified payment.

## Storefront features

- Home: dish collage hero, category circles, top-restaurant rail, popular dishes, desserts rail,
  restaurant filters (Pure Veg / Under 30 mins / Rating 4.0+)
- Restaurant page (`/restaurant/:id`): storefront header, menu grouped by category, in-menu search,
  Pure veg toggle, dish rows with ADD → quantity stepper
- Veg / non-veg markers on every dish, floating "View cart" bar
- Restaurant ratings are computed from real customer reviews ("New" until a dish is reviewed)

Admin can set a dish's veg flag, a restaurant's cover image, cuisines and delivery time,
and a category image (nullable columns `foods.veg`, `restaurants.image_url / cuisines / delivery_time`,
`categories.image_url`).
