# لقطة سعر | Offer Scan UAE
مقارنة حية بالدرهم الإماراتي في تسعة متاجر للإلكترونيات والرياضة والأثاث والأزياء. ليست مقارنة لكل المتاجر ولا سعر الشراء شامل الشحن. السعر المتغير حسب الخيار يظهر كنطاق، ومشكلات المصدر تظهر منفصلة عن عدم تطابق المنتج.

المصادر: incrediDeals، Clik2Buy، SkiTeck، Shokz UAE، SER Mobile، Samsung MDS، Decathlon UAE، HomeKode، Sunglass Hut UAE. تُستخدم واجهة بحث Shopify العامة؛ يتم التأكد من عملة واجهة المتجر في كل استعلام، ولن تُعرض أسعار غير مؤكدة. قائمة المتاجر ثابتة، ولا يمكن طلب عنوان خارجي من خلال الأداة.

لا يعمل البحث على GitHub Pages وحدها؛ الواجهة تحتاج خادم Node.js. مسار البيانات: GET /api/search?q=... .

## تشغيل محلي
يتطلب Node.js 20 أو أحدث وأمر curl. على Windows شغّل Start-Windows.cmd، أو شغّل node local.mjs في مجلد المشروع. افتح http://127.0.0.1:8787 في المتصفح. إبق النافذة مفتوحة أثناء استخدام الأداة. لا يتطلب تثبيت حزم npm. النسخة المحلية غير متاحة للآخرين على الإنترنت.

## Store-advertised discounts
Turn on **التخفيضات فقط** to show in-stock options whose storefront product data lists a higher reference price for that same option. The tool checks the storefront's AED currency, attaches the option ID to the product link, and omits unverified savings. A merchant reference price is not an independent record of what the item previously sold for. Coupon codes and checkout-only promotions are not covered.

Run the automated checks with `node --test worker.test.mjs`. The test scenarios are synthetic and are never shown to shoppers. An unresponsive retailer is labeled as unavailable.

## Coverage
The app compares current AED listings from nine supported stores across electronics, sports, furniture and fashion accessories. Amazon.ae and Noon UAE are direct retailer search links only, not integrated price feeds. The code does not claim full UAE coverage.
