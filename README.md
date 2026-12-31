# StyleU: Fashion E-Commerce Store

A multi-page online clothing store front end with product browsing, a shopping bag, wishlist, demo checkout and an admin panel. Built with HTML, CSS, JavaScript and Bootstrap 5.

> **Demo project:** there is no backend. No payments are processed, no accounts are created and all data stays in your browser.

## Features

**Shopping**
- Homepage with new arrivals, best sellers, trending items and collections
- Search, filters (category, size, colour, price, rating, availability) and sorting
- Product pages with size and colour selection, stock status and related items
- Shopping bag with quantity controls and a wishlist

**Checkout and orders**
- Checkout form with standard or express delivery
- Demo promo codes: `WELCOME` (standard shipping offer) and `STYLEU10` (10% off)
- Order history and order status lookup

**Account and information**
- Demo sign-in form and locally saved profile preferences
- About, contact, FAQ, shipping, size guide, privacy, terms and accessibility sections

**Admin panel (`admin.html`)**
- Edit product prices and stock, and add sample products and categories
- Update order statuses and store settings
- Sample views for customers, coupons, reviews, returns, subscribers and analytics

## Built With

- HTML5, CSS3 and vanilla JavaScript
- Bootstrap 5.3.3
- Google Fonts (DM Sans and Manrope)
- `localStorage` for bag, wishlist, orders and admin changes
- Product images from Unsplash

## Getting Started

No installation or build step is needed. An internet connection is required for Bootstrap, fonts and images.

1. Download or clone the project.
2. Open `index.html` in a browser.

## Project Structure

```
├── index.html          # Homepage
├── shop.html           # Catalogue with filters
├── product.html        # Product details
├── cart.html           # Shopping bag
├── checkout.html       # Demo checkout
├── wishlist.html       # Saved items
├── orders.html         # Order history and tracking
├── account.html        # Demo sign-in and preferences
├── info.html           # About, help and policies
├── admin.html          # Admin demo
├── commerce-data.js    # Product catalogue
├── commerce-pages.js   # Logic for inner pages
├── script.js           # Homepage logic
├── styles.css          # Main styles
└── commerce-pages.css  # Inner page styles
```

## Known Limitations

- The admin panel has no login and is for demonstration only.
- Promo codes added in the admin panel do not work at checkout.
- Orders, inventory and analytics include sample data.

## Author

Haseeb
