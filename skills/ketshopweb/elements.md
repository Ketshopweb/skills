# Elements

Elements are the pieces inside a `custom` Section (and inside the slots of an Ai section).
This file is the map. Exact settings and a worked example per kind come from the `guide` tool:
`guide({ topic: "element:<kind>" })` for the kind you are about to use (up to 5 topics per call;
`"element-kinds"` lists every kind with its box keys, cfg keys and words). Ranges, choices and
defaults of each setting come from `options_read({ target: "element:<kind>" })`, and the box keys
a kind takes from `"box:<kind>"`. When this file and `guide` disagree, `guide` wins.

## 1. The tree

- `Section.nodes` is an ordered tree. A node: `{ id, kind, name?, hidden?, hideOn?, link?, box?,
  screens?, cfg?, cfgOn?, children? }`.
- Only containers have `children`: `group`, `tabs` (children are `tab` only), `tab`, and
  `table` (children are `tcell` only — see the table row below).
- Groups nest up to **4 levels** inside a Section (the Section's own box is not counted; a `tabs`
  and its `tab` panes count as one level). Max **400 Elements per Section**.
- Ids are unique across the whole page. Pass your own `id` on `node.add` (a–z, 0–9, `_`, `-`,
  ≤ 64) to reference it later in the same batch; otherwise read it from `made`.
- `node.add` creates the Element with sensible defaults (some kinds come with starter items and
  words). `parentId` omitted = directly in the Section's box. `onlyOn` = show on that screen only.

## 2. Three places a value can live

| Where | Set with | Holds |
|---|---|---|
| `box` (+ `screens`) | `node.box` + `device` | size, spacing, fill, look, effects (`fx`) — each kind accepts only some box keys (`options_read` target `box:<kind>`) |
| `cfg` (+ `cfgOn`) | `node.cfg` + `device` | the kind's own settings. `desktop` is the base; `tablet` / `mobile` override. `null` in `patch` = back to default |
| words | `words.set` on the **Section** | all text and file references, key `"<elementId>.<word>"`; per language with `lang` |

- Some settings are **shared across screens** (item lists, sources, most behaviour). Sending them
  with any `device` writes the same single value — set them with `device: "desktop"`.
- Word kinds: plain text (with a max length), rich text, and **media** (`media:<id>` or `""`).
- List Elements keep their items in `cfg.items` as `[{ "id": "x" }, …]` (id: letters, digits,
  `_`, `-`, 1–24 chars, unique) and item words at `"<elementId>.<itemId>.<word>"`.
  To add an item: send the whole new `items` list plus the new words in the same batch.
  To reorder: resend `items` in the new order. Removing an item from `items` deletes its words in
  every language. A word for an item not in `items` is an error.

## 3. Media references

- Files are referenced as `media:<id>` — find them with `media_list`, or add one with
  `media_upload_link` (needs the `media:write` permission; otherwise ask the person to upload):
  pass `url` for an https file on the public web (the server downloads it and returns the ref),
  or call without `url` for a one-time upload link for a local / generated file.
- **Never put a URL** where a media ref is expected (rejected, including images from other sites).
  An image from the web or one you generated must be in the library first.
- A smaller rendition: `media_size({ id, size })` returns a ref like `media:<id>?s=400x300`; use
  the returned ref. Pick a size matching where it is drawn.

## 4. Links

`node.set` with `link` works on `group`, `text`, `image`, `button`, `icon`:

```
{ "to": "page" | "section" | "url" | "email" | "tel", "value": "…", "newTab"?: true, "off"?: true }
```

| `to` | `value` |
|---|---|
| `page` | a page id from `page_list` (number, or a system key such as `cart`). The URL is resolved at publish, per language — this is how to link to product-list, blog and other system pages |
| `section` | id of a Section on this page |
| `url` | `https://…`, or a library file `media:<id>` (e.g. a PDF) |
| `email` / `tel` | an address / a phone number (`+` allowed, ≥ 6 digits) |

- `newTab` only for `page` / `url`. `off: true` keeps the target but disables the link.
  `link: null` removes it.
- **No nested links**: nothing inside a linked group can carry a link, and a group cannot be
  linked if something inside already is. `faq`, `accordion`, `tabs`, `slide` cannot sit inside a
  linked group.
- `slide` and `marquee` have no node link; each item has its own `link` in `cfg.items[]`.
- Links to a category, product, blog post or blog category by id exist in **menus**
  (`menu_ops`), not as a node link. On a page, use the data Elements below (their cards link by
  themselves) or a `page` link.
- If the target page's URL changes, the linking page must be published again.

## 5. Kinds that exist today

| `kind` | What it is | Words | Notable rules |
|---|---|---|---|
| `group` | Box that holds other Elements (row / column or grid) | — | Full layout box. Can carry a link |
| `text` | Text block | `text` (rich) | See section 6 |
| `divider` | Line | — | cfg: `style`, `thick`, `color`, `len`, `align` |
| `image` | Picture | `src`, `srcT`, `srcM` (media), `alt` | See section 8 |
| `video` | Library file, YouTube or Vimeo | `src`, `poster`, `cc` (media), `title` | `cfg.source` + `cfg.vid` = the video **id, not a URL**. Autoplay is always muted. Not drawn until it has a file / id. `cc` = a caption file (`.vtt`, kind `caption`): one file for every language, set in the main-language words only; file source only |
| `button` | Button | `text` (plain, ≤ 80) | See section 7 |
| `icon` | Icon from the built-in sets | `label` | `cfg.icon` = a name from the list in `guide` (unknown name → error with suggestions). No SVG / URL. Give linked icons a `label` |
| `faq` | Question / answer list with optional title | `title`, `sub`, `<item>.q`, `<item>.a` (rich) | List Element. Starts with items `q1`, `q2` |
| `accordion` | Collapsible list | `<item>.q`, `<item>.a` (rich) | List Element, like `faq` without title |
| `tabs` + `tab` | Tab set; each `tab` is a pane holding Elements | `<tabId>.label` | ≤ 12 tabs. `node.add` `tabs` **without** an id creates 3 filled tabs (`made` order is fixed); **with** an id creates an empty set — add `tab` children yourself. A `tab` cannot be hidden, linked or moved to another set; no `tabs` inside a `tab` |
| `slide` | Image slider | `<item>.src`, `<item>.srcT`, `<item>.srcM` (media), `<item>.alt` | List Element; per-item `link`, `tint`, `alpha`, `blur`. Slides without an image are not shown. Height via `cfg.ratio`, or `cfg.fixH` + `cfg.h`, not the box |
| `countdown` | Countdown clock | `uD`, `uH`, `uM`, `uS` (unit labels) | `cfg.at` = target time in **epoch milliseconds** (not seconds, not a date string). Not drawn until set. `cfg.to: "open"` counts to the site's reopening time instead (for the maintenance notice page; nothing drawn when no reopening time is set) |
| `marquee` | Endless scrolling strip of texts / logos | `<item>.text`, or `<item>.src` (media) + `<item>.alt` | List Element, ≥ 1 item; item `kind: "img"` = image; optional `icon`, `link` per item |
| `compare` | Before / after image with a draggable divider | `picB`, `picA` (media), `lbB`, `lbA` | Needs both images to be drawn. All settings shared across screens. Height follows `cfg.ratio` |
| `table` | Data table | `<rowId>.<colId>` (plain, ≤ 500; optional `…~doc` for inline styling) | `cfg.rows` (`{ id, h? }`) / `cfg.cols` (`{ id, w? }`) are id lists; **column ids start with `c`**. New rows / columns and their words must be in the same batch, `words.set` **before** `node.cfg`. Empty cell = no word (do not write `""`). `cfg.cells` = per-cell look and merged cells (`rs` / `cs`), sent as a whole. A cell that holds Elements is a `tcell` child (`cfg.at` = `"<rowId>.<colId>"`) with text, icon, image, button, divider or groups of those |
| `html` | Shop-supplied HTML | `code` | **JavaScript is stripped** (`<script>` shows as text, `on…` attributes and `javascript:` links removed). Prefer system Elements or an Ai section when possible |
| `facebook` | Facebook Page plugin | — | `cfg.url` = canonical page URL. Inside look belongs to Facebook; the Element takes no box look. All settings shared across screens |
| `form` | Contact form, a form from the shop's Forms menu, or an e-mail box that opens one | `submit`, `close`, `done`, `missing`, `login`, `fail`; contact mode: `<field>.label`, `<field>.warn`, `pdpa` (rich), `pdpaWarn` | `cfg.mode`: `contact` (default; fixed fields name, email, phone, subject, message) / `pick` (`cfg.formId`; questions come live from the shop) / `email`. **`cfg.emails` (who receives the submissions — customer data)** can be set only when your connection has `site:publish`; otherwise the op is refused. Ask the person first and use only addresses they gave you; the answer and the later publish list the change under `formRecipients` — show every line |
| `map` | Google map (embed, no JavaScript) | — | `cfg.place` and / or `cfg.lat` + `cfg.lng` (together), `cfg.zoom`, `cfg.h` (per screen), `cfg.still`. Needs the shop's Google Maps key, which only a person can set (back office › Google Map; no tool reads or writes it — `options_read({ target: "element:map" })` says whether one is set); no key or no place = nothing drawn — tell the person. Put the address as a Text Element nearby too; never invent an address |
| `search` | Search box + button | `hint`, `go` (empty = the storefront's own words) | Sends `?q=` to the product list page (`cfg.scope: "product"`, default) or the blog list (`"blog"`) of the page's language; the target is worked out by the system. `cfg.look`, `cfg.size`, `cfg.suggest` (`false` = plain form without suggestions) |
| `dbd` | DBD Registered trust mark | — | `cfg.script` = the code the shop received from DBD (or its param). Paste only what the shop gave you; **never write or guess a param**. Old trustmarkthai codes and non-DBD text draw nothing |
| `product` | Product Highlight: product cards from a query | — | `cfg.from` (`latest`, `cat`, `tag`, `brand`, `promo`, `random`, `pick`, …), `count`, `sort`, columns, slider. Ids from `catalog_lists` / `products_pool`; test with `products_query`. Card look = the site's product card |
| `flashsale` | Product Promotion: one deal (header, timer, its products) | `head`, `logo` (media) | `cfg.kind` (`flash` / `gift` / `coupon`) + `cfg.promo` (deal id from `catalog_lists`). A deal that applies to all products needs `cfg.all: true` or no cards are drawn |
| `coupons` | Shop coupons: coupon cards with a copy-code button | `title`, `sub` | `cfg.from`: `auto` (default: every coupon the shop marked to show that is running) / `pick` + `cfg.picked` (coupon ids **as strings**, from `catalog_lists` deals of kind coupon). `cfg.layout`, `cfg.sort`, `cfg.max`. Look follows the shop's coupon look unless `cfg.style: "own"` |
| `blog` | Blog Highlight: article cards | — | `cfg.from`: `latest` / `pick` / `cat`; ids from `blog_lists` |
| `prodcats` | Product category tiles with images | `<item>.pic` (media), `<item>.name` | `cfg.from`: `top` / `sub` / `pick`; items are `{ id, ref: <category id>, pick? }` |
| `category` | Category list / tree | `title` | Items `{ id, ref }` (`[]` = all). `cfg.of: "blog"` = blog categories |
| `ai` | AI Element: a small component written by the assistant, placed among other Elements | — | Content written with `element_guide` → `element_check` → `element_write`; cleared with `ai.build` (`build: null`); settings with `element_settings` |
| placed component | A node `{ id, kind: "use", use }` | props at `<id>.<prop>` | Added with `node.use`; only props, name, visibility and its own size change. `use.detach` to edit the inside |

Shop data (product names, prices, stock, category names and counts, deal times, article titles)
is read live on every page view. **Never copy it into words** or hard-code it.

Not available yet (shown as "coming soon" in the editor; there is no `kind` to add): AI Search,
Progress Bar Discount.

### Where kinds are refused

| Place | Refused |
|---|---|
| Slot of an Ai section | `product`, `flashsale`, `coupons`, `blog`, `slide`, `countdown`, `marquee`, `compare`, AI Elements, placed components |
| Footer and blog sidebar | `product`, `flashsale`, `coupons` (anything listing products or deals). `blog`, `category`, `prodcats`, `search` are allowed |
| Blog post body (`post_apply`) | `map`, `html`; product-type Elements are capped per post (number in `guide({ topic: "posts" })`) |
| Per page | ≤ 32 distinct product queries, ≤ 4 deals (`flashsale`), ≤ 4 Blog Highlight sets; exceeding = nothing saved |

### Slots of an Ai section

An Ai section's top-level nodes are only **slots**: groups carrying `slot: "<name>"` that match
a slot declared in the section's source. Create one with `node.add { kind: "group", slot }`.
A slot still declared in the source cannot be removed, moved or duplicated. Inside a slot use
ordinary Elements (minus the refused kinds above). Use slots when the shop wants to edit texts /
images / buttons on screen themselves. Details: `element_guide({ topic: "slots" })`.

## 6. Text

- Words: `<id>.text` = the plain text (this is what layers, translation and you read).
  Optional `<id>.text~doc` = a rich document as a **JSON string** for inline styling.
- Plain text is enough for most cases: send only `<id>.text`.
- The rich document accepts only: `doc` › `paragraph` | `bulletList` / `orderedList` ›
  `listItem` › `paragraph`; inline `text`, `hardBreak`; marks `bold`, `italic`, `underline`,
  `strike`, `textStyle` (colour, weight 400–700, font size, font family) and `link`
  (`{ "type": "link", "attrs": { to, value, newTab? } }`, same shape as a node link).
  Anything else is rejected. There are no headings inside the document.
- The document's text must spell the same words as `<id>.text`. When you rewrite the plain text
  and are not sending a matching document, clear the old one (`"<id>.text~doc": null`).
- Whole-block style lives in `cfg`: `tag` (`p`, `h1`–`h6`; shared across screens), `role`
  (`body` / `strong` / `small` — size follows the site style), `size` (px; only when you
  deliberately want a fixed size; `null` = back to the role), `weight`, `color`, `align`, `lh`,
  `font`, `lines`, …
- Use `tag` for semantic headings; use `role` before `size` so text follows the site style.
- Inside a linked group, inline links are drawn as plain text.
- Rich answers of `faq` / `accordion` follow the same rules (`<id>.<item>.a` + `…a~doc`).

## 7. Button

- `cfg.look`: `primary` (default, solid) or `secondary` (outline) — the look comes from the
  site style, so one site-level change restyles every button. A shop-defined type is
  `cfg.look: "k-xxxxxx"` (ids from `design_read` → `buttons.kinds[]`; only existing ids).
  A type that was deleted is drawn as the secondary button.
- **Custom look**: setting box `fill` / `border` / `radius` / `shadow` or `cfg.color` makes the
  button on that screen use its own look instead of the type's (unset parts = none). Return to
  the type by setting those (and `cfg.own`) to `null`. Prefer types over custom looks.
- `cfg.size`, `cfg.weight`, `cfg.font` are optional; unset = the type's values. Per screen.
- The button box accepts only `w`, `fill`, `opacity`, `radius`, `border`, `shadow`
  (`w: "fill"` = full width).
- Link via `node.set`. A button without a link is just a label.

## 8. Image

- `<id>.src` = `media:<id>` (or `""` = no image). `<id>.srcT` / `<id>.srcM` = a different file on
  tablet / mobile (unset = `src`).
- `<id>.alt` = description for this placement (empty = the file's own alt; decorative files have
  none). Translatable per language.
- `cfg.ratio` (`4:3`, `3:4`, `1:1`, `16:9`, `9:16`, `4:5`, `file`), `cfg.fit` (`cover` /
  `contain`), `cfg.big` (click to enlarge), `cfg.zoom` (zoom on hover). A linked image does not
  enlarge.
- Only when the shop itself supplies an image link: `cfg.source: "link"` + `cfg.url` (https
  only). Otherwise always the library.
- The image Element is always lazy-loaded. For the first image on screen (hero) build an Ai
  section instead — see `element_guide({ topic: "speed" })`.
- An image with no usable file is not drawn on the storefront.
- Switch image ↔ video in place with `node.kind` (keeps id, name, visibility, box, ratio / fit;
  drops the other settings and words).

## 9. Mistakes the validators reject

- A URL where `media:<id>` is expected; a video URL instead of its id.
- Words for an item / row / column that is not in the Element's list.
- A box key the kind does not accept (e.g. height on `button`, look on `facebook` or `table`),
  or `mar` on a Section / `vmar` on an Element.
- Numbers out of range, wrong types, unknown fields or op names — the whole batch is refused.
  A refused setting is reported as `<key> ไม่ถูกต้อง — accepts: … (options_read element:<kind>)`:
  read the accepted values there instead of guessing again.
- Setting `cfg.emails` of a `form` without the `site:publish` permission; anything but `tcell` directly under `table`.
- `countdown.at` in seconds or as a date string.
- Unknown icon names; language codes not in `langs`.
- A fifth level of nested groups; more than 400 Elements in a Section; nested links.
- Refused kinds in slots / footer (table above); anything but `tab` directly under `tabs`.
- `node.*` / `words.set` on a system block or on the inside of a placed component.
- Referencing a generated id in the same batch that creates it (supply your own `id` instead).
