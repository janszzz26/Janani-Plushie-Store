# Janani Plushie Store (Malaysia)

A dreamy pink-themed, zero-build web app for **Janani Plushie Store Malaysia** built with pure HTML5, CSS3, and vanilla JavaScript. Open `index.html` directly in any browser—no install or server required.

## Core Features

1. **Buy Plushies (`#shop`)**
   - Curated catalog of 6 plushies priced in **Malaysian Ringgit (`RM`)** with custom studio photography
   - Category filters, live search, and sorting (Featured, Price, Top Rated)
   - Quick-view modal with size selection (`Mini 7"`, `Classic 12"`, `Jumbo 18"`), optional complimentary gift wrap & card note, and care specs
   - Slide-over shopping bag persisted in `localStorage` with quantity steppers, free shipping meter (`RM 250+`), and promo codes (`CUDDLE10`, `JANANI15`, `FREESHIP`)

2. **Card Payment (`#checkout`)**
   - Malaysian shipping address form (city/state, 5-digit postcode, `+60` phone) + `Standard Cozy Post MY` (`RM 8.00`) / `Janani Express Courier MY` (`RM 18.00`) selector with `6% SST`
   - Interactive 3D-style live card preview in dreamy rose-gold/berry tones that detects network (`Visa`, `Mastercard`, `Amex`, `Discover`) and flips on CVV focus
   - Local validation including Luhn checksum, expiry date (`MM/YY`), and CVV length
   - **Simulated demo checkout** with a one-click **Fill test card** button (`4242 4242 4242 4242`) and instant printable receipt

3. **Track Delivery (`#track`)**
   - Search by Order ID (`JPS-...`) or Tracking Number (`JN-MY-2026-...`)
   - Pre-loaded Malaysian sample orders (`JPS-84921` in Kuala Lumpur — *In Transit*, `JPS-81204` in Penang — *Delivered*) plus every newly placed order
   - Animated SVG route map (`KL Studio → Packed → Shah Alam → Local Van → Doorstep`) and 5-step vertical timeline
   - **Simulate Next Delivery Update** button to watch a parcel progress live to doorstep delivery

## Project Structure

- `index.html` — App shell and views (Shop, Checkout, Track Delivery)
- `styles.css` — Dreamy pink boutique theme, 3D card animation, responsive grid
- `data.js` — MYR catalog, sizes, promo codes, Malaysian delivery stages, seed orders
- `app.js` — State management, cart, card validation, tracking simulator
- `images/` — Studio plushie product photography
