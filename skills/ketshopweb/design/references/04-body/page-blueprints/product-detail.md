# product-detail blueprint
Primary goal: purchase or quote.
Suggested sequence: product title/media/price/action -> key benefits/specs -> variants/delivery -> proof -> FAQ/related.
Adaptation: Above-fold purchase essentials; actual stock/variants, accessible gallery; no fake ratings.
Header/footer from shared context; body sequence is a hypothesis, not mandatory. Select only grounded sections. Define CTA, KPI, mobile order and media brief. Review against user intent and actual platform support.
On Ketshopweb the product page is a system page: gallery, price, options and the info column are one system block configured site-wide with `detail_read` → `detail_ops`, not built from Sections; `detail_read` also says which pieces the storefront does not draw yet. Plan within those settings, plus extra Sections where `page_read` shows an insertable zone.
