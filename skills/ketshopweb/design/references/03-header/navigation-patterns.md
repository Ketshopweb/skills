# Header decision matrix
| Pattern | Use when | Avoid / verify |
|---|---|---|
| H01 simple horizontal | Small corporate/service/SaaS | labels fit at desktop; clear CTA |
| H02 commerce multi-row | Many SKUs, frequent search | visible search/category/cart; no clutter |
| H03 centered brand | Premium editorial/luxury | utility actions remain discoverable |
| H04 mega menu | Broad taxonomy, multiple groups | keyboard, clear group labels, no hover-only |
| H05 minimal campaign | Single-purpose landing page | retain necessary identity/contact/policy route |
| H06 sticky | Long content, repeat nav | not obscuring focus/content or viewport |
| H07 transparent overlay | Strong hero imagery | contrast across scroll and crop; opaque fallback |
| H08 utility bar | Real announcements/language/support | don't invent promotions; prioritize actions |
| H09 mobile drawer | Compact screens | visible label/icon, focus handling, close and scroll |
| H10 multilingual | Multiple enabled locales | native language labels, preserve equivalent page if possible |
Inventory existing pages/categories and real links. Group by user language and intent not internal org chart. Keep top-level count based on available width and comprehension, not an arbitrary rule. For large catalogs prioritize search, categories and subcategories, product discovery, cart/account only if supported. Use category names and real routes; never infer URL from a guessed slug. Design search empty/error/loading and keyboard flow. Distinguish global nav, utility links and context-specific CTA. Ensure logo returns home. Use current-page indication. On mobile expose important actions, avoid hover dependency; drawer focus return, escape, scroll, touch and nested nav. Use semantic header/nav landmarks, labelled controls, aria-expanded where appropriate, no fake links. Test long Thai/English labels and logged-in/out states if relevant.
