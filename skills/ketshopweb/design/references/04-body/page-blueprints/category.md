# category blueprint
Primary goal: product discovery.
Suggested sequence: category title -> relevant subcategories -> filter/sort/search -> products -> supporting guide.
Adaptation: Clear taxonomy, accessible filters and real counts; preserve query state.
Header/footer from shared context; body sequence is a hypothesis, not mandatory. Select only grounded sections. Define CTA, KPI, mobile order and media brief. Review against user intent and actual platform support.
On Ketshopweb the category / product list page is a system page: title, filters, sorting, paging and the product grid are one system block configured site-wide with `list_read` → `list_ops` (cards with `card_ops`), not built from Sections. Plan only what those settings offer, plus extra Sections where `page_read` shows an insertable zone.
