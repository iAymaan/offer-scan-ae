# لقطة سعر | Offer Scan UAE

قارن بالدرهم الإماراتي أسعار خيارات متاحة من متاجر مدعومة. اكتب اسم المنتج والسعة بالعربي أو الإنجليزي، مثل: «ايفون ١٨ برو ٢٥٦ جيجا». كل عرض يوضح المتجر والخيار ووقت التحقق. لا تُحسب رسوم الشحن أو كوبونات الدفع ضمن السعر.

Compare exact in-stock variants in AED across supported UAE storefronts. Each offer points to the checked option. Search and purchasing checklists are available in Arabic and recognize common English product names.

## تشغيل | Run locally

1. Install **Node.js 20+** and ensure `curl` is available.
2. In the cloned repository, run `node local.mjs` (Windows: open `Start-Windows.cmd`).
3. Open **http://127.0.0.1:8787**. The server listens locally only. No npm packages are required.

The web UI needs the Node.js server and does not run on GitHub Pages alone.

```sh
node --test worker.test.mjs
```

## Coverage and verification

- 16 storefronts, including iSTYLE UAE and ECity UAE, across electronics, sports, home, fashion, beauty, toys and appliances. See `STORES` in `worker.mjs`. The app doesn't cover every store or category in the UAE.
- Amazon.ae and Noon open the same search on those platforms; their prices and seller rosters are not integrated. The Dubai Mall link opens its full official directory, separately from the price comparison.
- The API checks the storefront currency, the exact product variant, availability and price. Redirects and unverified responses do not count as price evidence. Retailer availability varies.
- On a retailer failure, an optional verified catalog may supply offers less than 24 hours old. Each is labeled with its original verification time. A contradictory response, such as confirmed unavailability or a non-AED currency, is not treated as a source outage.
- Generate an optional local catalog with `node refresh-catalog.mjs` from the repository folder. An optional category argument limits the refresh, for example `node refresh-catalog.mjs electronics`. If too few verified listings are returned, the script leaves the existing catalog unchanged. The generated snapshot is not part of the repository.

## Discount codes and shopping tips

**التخفيضات فقط** filters to variants with a higher, same-variant reference price listed by the retailer. That is not independent price history. Search discount codes by retailer (Arabic or English) or code, and filter cashback separately from checkout discounts. Coupons are separate, show official terms where available, and are removed from display when outdated. Verify that the code applies to your cart at checkout. Contextual buying tips do not assert specifications or warranties for a specific listing.

## API

- `GET /api/search?q=...&category=...&mode=deals`: omit category for all supported storefronts and omit mode to see both offers and discounts.
- `GET /api/coupons`: currently eligible coupon cards based on the saved verification dates, not checkout acceptance.

## Optional membership on hosted Sites

Anonymous visitors can search. Hosted membership uses the platform's sign-in and a per-user database for saved searches and offers. The standalone local server does not offer account synchronization. Deploy the SQL migration under `drizzle/` before using the membership endpoints.
