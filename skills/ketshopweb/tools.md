# Ketshopweb MCP tools

The server registers **104 tools**. You only see the ones your connection's scopes allow (see `connect.md`). Do not invent tools or fields.

## Where the details live

`tools/list` is deliberately short: one sentence per tool and trimmed argument notes. Every description ends with `Doc: tool:<name>`.

- **Full text of a tool** (what it does, every argument, the answer shape): `guide({ topic: "tool:<name>" })`, or the MCP resource `ket://guide/tool:<name>`. Read it before you use a tool for the first time.
- **Op shapes and worked examples:** the topics of `guide` and `element_guide`.
- **Values one field accepts:** `options_read`.
- **Order of tools per kind of job:** `guide({ topic: "workflow" })`.
- Resources: every guide topic is also a read-only resource — `ket://guide/<id>` and `ket://element-guide/<id>` — with the same text as the tool call. Use the tools when your client does not let you read resources yourself.
- Prompts (started by the **user** as a command in their client, not by you): `build-page`, `ai-section`, `edit-section`, `translate-page`, `restyle-site`, `publish`. Each is a short work order naming the tools and topics to use; all end at the draft except `publish`.

## Markers

| Marker | Meaning |
|---|---|
| `read` | Changes nothing visible. (A few create bookkeeping, noted per tool.) |
| `draft` | Changes a draft only. The live site does not change until someone publishes. Never tell the user it is published. |
| `library` | Changes the media library at once (it has no draft) but does not change any page. |
| `LIVE` | Changes, or can change, the live site (or another live system of the shop) at once. Two steps with a ticket. Always ask the person first. |

Scopes: `R` = `pages:read`, `W` = `pages:write`, `M` = `media:write`, `P` = `site:publish`.
Count by scope: R 42 · W 34 · M 10 · P 18.

## The two-step confirm with a ticket (every `LIVE` tool)

1. Call **without** `confirm`. Nothing changes. The answer is a summary of what would change, a check value where the tool has one (`seq`, `updatedAt`, or `inUseHash` for the media tools), a single-use **`ticket`**, and a `ticketNote`.
2. **Show the summary to the person and ask.** Include every line of `formRecipients` (who will receive form submissions), `notVisibleToYou`, `advancedCssPending`, `newLinkDomains` or `dropped` when the answer has them.
3. Only after an explicit yes, call again with the **same arguments** + `confirm: true` + the check value from that answer + that `ticket`.
4. Refused → nothing changed, and the ticket is spent. Start again from step 1 and ask again.

Facts about the ticket:

- Bound to the shop, your connection, the tool, the exact arguments and the check value shown. Anything different in step 2 is refused.
- Single use, valid 10 minutes. `confirm: true` without a ticket is refused.
- The tool's own guard still applies: if someone edited in between (`seq` / `updatedAt` / `baseSeq` moved), step 2 is refused.
- Limits per connection: 60 tickets per 10 minutes, 60 confirmed live changes per hour (`conversion_write`: 10 per hour). The shop as a whole has its own ceilings. Over the limit, or the ticket store unavailable = nothing changes; wait and retry.
- A ticket proves that step 1 ran and that what is written equals what was shown. It does not prove that the person saw it — that part is your job. Never send step 2 on a guess, on silence, or on an earlier "yes" for something else.

Tools with this flow: `page_publish`, `site_publish`, `styles_publish`, `component_publish`, `page_settings`, `page_delete`, `post_publish`, `post_unpublish`, `post_delete`, `blog_category_create|rename|merge|delete`, `maintenance_set`, `mail_write`, `privilege_publish`, `privilege_status`, `conversion_write`, and — only when the file is in use — `media_replace_link`, `media_delete`, `media_folder_delete`.

`post_restore`, `post_discard` and `font_remove` also take `confirm`, but touch drafts only and use no ticket.

There is no "publish everything" tool. Pages, the site-wide draft, Global CSS, shared components and blog posts are each published by their own tool. Without `site:publish`, tell the person to press "อัปเดตเว็บไซต์" (Update website) in the back office, which publishes everything pending.

## Guides

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `guide` | The editing guide (Thai), split into topics. No arguments = core rules + table of contents. `topic` = full text of one id or up to 5 ids. `search` = only the matching passages. | R | read |
| `element_guide` | Same form for Ai section Elements (TSX): no arguments = the steps + table of contents. Read the rules before `element_check` / `element_write`. | R | read |
| `options_read` | What a field accepts before you write it: type, range, choices, default, whether it can differ per screen, and which op / tool writes it. `target` = `element:<kind>` · `box` · `box:<kind>` · `section:<type>` · `site:<part>` (`menu`, `header`, `design`, `card`, `list`, `detail`, `blog`, `postcard`, `cookie`, `popups`, `coupon-look`, `seo`, `langs`, `social`, `words`) · `page-settings` · `ops:<op>` · `data:<kind>` (arguments of `Data.*` in an Element) · `maintenance` · `mail` · `privilege` · `conversion`. Optional `key` (one key or a prefix), `page` + `id` (a real Section / Element: adds current values and shop-specific choices). No `target` = the list of targets. | R | read |

How the guides answer:

- Neither guide can return its whole text. One answer is at most 24,000 characters; topics that do not fit are named so you can ask again.
- `guide` topic ids: `rules`, `workflow`, `options`, `translate`, `page-create`, `publish`, `footer`, `blog-sidebar`, `files`, `doc`, `posts`, `media`, `section-types`, `zones`, `element-kinds`, `ops`, `links`, `products`, `menu`, `lang-ops`, `design`, `card`, `words`, `list`, `blog`, `detail`, `seo`, `limits`, `global-css`, `shop-css`, `components`, `box`, `examples`, `cookie`, `popup`, `coupon-look`, `maintenance`, `mail`, `privilege`, `conversion`, `consent`, `languages`, plus `element:<kind>` for every Element kind and `tool:<name>` for every tool. An unknown id is an error that suggests close ids.
- `element_guide` topic ids: `steps`, `rules:fast`, `rules:products`, `rules:data`, `rules:settings`, `rules:design`, `rules:worker`, `rules:slots`, `rules:scene3d`, `rules:media`, `rules:speed`, `rules:links`, `rules:problems`, `products`, `settings`, `slots`, `motion`, `scene3d`, `media`, `speed`, `links`, `global-css`, `hardcoded-style`, `paths`, `problems`, `examples`.
- `search` takes 2–80 characters, is case-insensitive, and several words must all appear in the same passage. It returns up to 12 passages with their topic id. `topic` + `search` searches inside those topics only.
- Only `topic` and `search` are accepted; any other argument is an error.

## Pages

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `page_list` | All pages: id, name, path, group, `hasDraft`, `locked`. The `maintenance` entry also carries `maintenance { on, openAt }`. Site-wide parts follow as entries with `kind: "global"` (`footer`, `blog-sidebar`) — use their id as `pageId`. | R | read |
| `page_read` | One page draft: the document (zones + sections), `seq`, `langs`, pending change count, op summary. Always read before `page_apply`. Reading a system page by key may create its row. | R | read |
| `page_create` | New empty custom page as a draft. `name`, optional `path`, `inMenu: true` also appends it to the main menu draft. | W | draft |
| `page_copy` | Copy a custom page's draft into a new draft page (new ids, not in any menu). Not for system pages or the footer. | W | draft |
| `page_settings_read` | A page's settings: name, URL per language, SEO per language, enabled, menus, `updatedAt`. | R | read |

## Sections and Elements of a page

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `page_apply` | Apply 1–100 ops (`section.*`, `node.*`, `words.set`, shared-component and Ai ops) to the current draft. All or nothing. Returns `seq`, `made` (new ids), `previewUrl`. | W | draft |
| `section_send` | Copy a Section — or one Element (`element`, wrapped in a new custom Section) — to the end of another page's draft (`page`, `id`, `to`). New ids; words of every language, pictures, links and per-screen values go along. `move: true` also removes the original (`moved: false` in the answer = the copy exists but the original could not be removed). | W | draft |

- Ops apply on top of the current draft; people may be editing the same page. The later write of the same field wins. `lockVersion` is accepted but ignored.
- Unknown fields or wrong types are an error, never silently dropped. A refused Element setting ends with the values it accepts and a pointer to `options_read`.
- Locked system pages cannot be edited.
- `pageId` is a numeric id or a system page key (`home`, `footer`, …) from `page_list`.
- Translating = `words.set` with `lang`. Only words are per language; structure, images and links are shared.
- Images are referenced as `media:<id>` (from `media_list`), never as URLs (the one exception: an Image Element's `cfg.source: "link"` when the shop itself supplies an https image link).
- Setting `cfg.emails` of a `form` Element (who receives customer submissions) needs `site:publish` on your connection; without it the op is refused. When recipients change, the answer carries `formRecipients` — read every line to the person.
- `section_send` is refused for the same page (use `section.duplicate`), for an `element` that is a slot of an Ai section, a single `tab` or a table cell, and for target pages that take no Sections (blog post content, read-only system pages, no insertable zone).

## Ai section / Element.tsx

An Ai section (or an AI Element inside a custom Section) is TSX source you write; the server validates and compiles it.

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `element_check` | Validate + compile source without saving. Returns `ok` + `tier`, or `problems [{rule, message, line, col}]`. `warnings` / `linkWarnings` / `slotWarnings` / `workerWarnings` never block. Needs no page. | R | read |
| `element_write` | Validate, compile, store, and point an Ai section (`sectionId`) or AI Element (`nodeId`) of the draft at the build. Failing source leaves the draft untouched. | W | draft |
| `element_read` | Source, name, tier, hash of the attached Element, plus its `meta` and current settings. | R | read |
| `element_settings` | Set one declared setting (products query, text, number, toggle, select, image, link, rich text …) without rewriting the Element. Wrong values are refused, not clamped. `null` = default. | W | draft |

Usual order: `page_apply` (add a Section of type `ai`) → `element_guide` → `element_check` until it passes → `element_write` → `page_apply` again for the slot groups (headings, text, buttons and content pictures go in as slots — see `ai-section.md`).

## Agent Files (the site as a folder of files)

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `files_pull` | One link (10 min) + shell command that downloads page drafts and shared components as a folder (tar.gz) with `AGENTS.md` and schemas. `since` = incremental pull. Stores a server snapshot (the merge base). | R | read |
| `files_status` | What changed on the server since a pull (`snapshotId`). No files sent. | R | read |
| `files_push` | One-time link (10 min) + command to send the edited folder back as drafts. All or nothing. `dryRun: true` = check only. | W | draft |
| `files_read` | For agents without a shell: the same folder as file contents in the answer. Returns `snapshotId`. | R | read |
| `files_write` | For agents without a shell: send changed files (path → content, `null` = delete) on top of a `files_read` snapshot. `dryRun` supported. | W | draft |

After a pull, read `AGENTS.md` in the folder first. A snapshot belongs to the connection that made it. Conflicts with newer server edits are reported as problems and nothing is saved.

## Media library

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `media_list` | Files, newest first, 60 per page; filters `q`, `folder`, `kind` (`image`, `video`, `pdf`, `model`, `caption`); `after` for the next page. Each item has a `ref`. | R | read |
| `media_get` | One file plus `usedIn` (pages / components, draft or live) and its sizes. Check before deleting or replacing. | R | read |
| `media_folders` | All folders: id, name, parent. | R | read |
| `media_size` | Make (once) a smaller copy of an image and get its ref `media:<id>?s=<size>`. Max 16 sizes per file. | W | library |
| `media_size_delete` | Delete one smaller copy made with `media_size` (`id`, `size`). Only an unused size is deleted; a size in use answers `usedIn` and nothing happens. The full image stays. | M | library |
| `media_upload_link` | Add ONE file, two ways. With `url` (https, public web host): the server downloads and stores it in this call and returns the item (≤ 10 MB, 60 URL downloads per hour per connection). Without `url`: a one-time link (10 min) + shell command to upload a local file. | M | library |
| `media_update` | Change a file's name, alt text or decorative flag. | M | library |
| `media_move` | Move files to a folder. Refs do not change. | M | library |
| `media_folder_create` | Create a folder (max 8 levels). | M | library |
| `media_folder_rename` | Rename a folder. | M | library |
| `media_folder_move` | Move a folder with its contents. | M | library |
| `media_replace_link` | Replace a file's content, same id and ref (same kind of file). With `url` the server downloads the new content in this call; without it you get a one-time link. Published pages that use it are rebuilt at once. | M | **LIVE** — two steps when in use |
| `media_delete` | Delete files. Cannot be undone. A live page that uses the file loses it at once. | M | **LIVE** — two steps when in use |
| `media_folder_delete` | `mode: "up"` moves contents to the parent (nothing deleted). `mode: "all"` deletes the folder with every file inside. | M | **LIVE** (`all`) — two steps when in use |

The confirm of these three is conditional. If any affected file is used by a page or shared component (draft or live) and you did not send `confirm: true`, nothing happens and the answer lists where it is used (`inUse`) with `inUseHash` and a `ticket`. Show that list, ask the person, then call again with the same arguments + `confirm: true` + `inUseHash` + `ticket`. If the use changed in between, it is refused: start again. Files not in use are replaced / deleted on the first call — so still ask before deleting anything the user did not name.

## Languages and system words

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `lang_read` | Draft language list, `contentMain` (the language of words written without `lang`), languages live now, the shop's limit, `coverage: true` = translation progress per language. | R | read |
| `lang_ops` | `lang.add`, `lang.remove`, `lang.move`, `lang.set`, `lang.main`. A new language starts hidden so translations can be prepared. `dryRun` supported. | W | draft |
| `words_read` | The storefront's own words (buttons, labels, messages of member, blog, product, 404, cookie, header … spots). Without `point` = the list of spots; with `point` = its words (`id`, `default`, `now` per language, `own`), 60 per page (`offset`). | R | read |
| `words_ops` | `word.set { lang, id, text }` only, ≤ 100, all or nothing. `text` ≤ 200; `""` = back to the default word. Needs `seq` from `words_read`. `dryRun` supported. | W | draft |

Ask the person before adding, removing, showing a language or switching the main language: these reshape the live site (URLs, redirects) once published.

## Site-wide SEO defaults

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `seo_read` | Default Title / Description / Keywords per language and the default share image, what the storefront actually uses (`used`), which pages set their own SEO (`ownSeo`), `limits`, `pending`. | R | read |
| `seo_ops` | Batch of `seo.set` ops, all or nothing: per language `{ title?, desc?, keywords? }`, or `{ image: "media:<id>" \| null }` (shared by all languages). `dryRun` supported. | W | draft |

A page's own SEO (`page_settings`, live at once) wins field by field over these defaults. Canonical cannot be set yet.

## Menu, header, social links

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `menu_read` | Draft main menu, parked items, header blocks, `social` (the shop's social channels), linkable pages, languages, limits, `seq`. | R | read |
| `menu_ops` | Batch of `menu.*` / `header.*` / `social.put` ops, all or nothing. `menu.put` / `header.put` / `social.put` replace whole blocks and need `seq` from `menu_read`; granular ops need no `seq`. `dryRun` supported. | W | draft |

Links to categories, products, blog posts and blog categories must use ids that exist (`catalog_lists`, `products_pool`, `blog_lists`).

## Site design, fonts, Global CSS, Advanced CSS

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `design_read` | Site style draft: colours, radius, fonts, text sizes, brand, buttons, font library, and the table of shop variables with the class to use in Element source. | R | read |
| `design_ops` | Batch of style ops (tokens, shape, type, brand, themes, site buttons), all or nothing. `themes.put` needs `seq`. `dryRun` supported. | W | draft |
| `font_add_google` | Add a Google Fonts family to the font library by name; the server stores the files as the shop's own. | W | draft |
| `font_upload_link` | One-time link (10 min) + command to upload font files as one new family (.ttf .otf .woff .woff2). | W | draft |
| `font_update` | Rename a library font (`name`, 1–60 chars; the family itself never changes) and / or set its `thai` flag. | W | draft |
| `font_remove` | Remove a font from the draft library. If it is in use and `confirm` is not `true`, nothing is removed and the answer lists where; ask, then send `confirm: true`. Places that used it return to the default font. | W | draft — confirm when in use |
| `styles_read` | Global CSS draft (shared classes usable in Element source) + `lockVersion`, and `advancedCss`: the shop-wide Advanced CSS draft `{ seq, on, code, compiled, problems, live, changedFromLive }`. | R | read |
| `styles_write` | Replace the whole Global CSS draft. Send `lockVersion` from `styles_read`. `dryRun` supported. Write it before an Element that uses a new class. | W | draft |
| `advanced_css_write` | Save the shop-wide Advanced CSS draft: `seq` (= `advancedCss.seq` from `styles_read`) + `code` (the whole CSS, ≤ 64 KB) and / or `on`. The code is always saved, even with `problems` — read them and fix. **You can never publish it**: a person does, in the back office. | W | draft |

Write Elements with the shop's classes from `design_read` (not fixed colours) so they follow later style changes. Prefer box settings and Global CSS for single Elements; Advanced CSS restyles the whole shop.

## Product display (card, list page, detail page)

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `card_read` | Product card look + editable storefront words, presets, what cannot be set. | R | read |
| `card_ops` | `card.look`, `card.pd`, `card.badge`, `card.put` (whole card — for restoring what `card_read` returned), `word.set`. Needs `seq` from `card_read`. | W | draft |
| `list_read` | Product list page settings (filters, layout, columns, paging, order), allowed values. | R | read |
| `list_ops` | `plist.set { patch }`. Needs `seq` from `list_read`. | W | draft |
| `detail_read` | Product detail page settings (layout, gallery, info pieces), allowed values, what the storefront does not draw yet. | R | read |
| `detail_ops` | `pdetail.set { patch }`. Needs `seq` from `detail_read`. | W | draft |

All three `*_ops` are all-or-nothing, support `dryRun`, and are refused as stale when the site draft changed since the `seq` you send: read again, merge, resend.

## Products and catalog lookups

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `catalog_lists` | Category tree, tags, brands, and promotions (`deals`: flash, gift, coupon) with the ids product queries, promotion and coupon Elements need. | R | read |
| `products_pool` | Browse products to find ids (24 per page; `pool`: `all`, `featured`, `sale`; `search`, `cats`). | R | read |
| `products_query` | Run a product query exactly as the storefront would; returns the product cards (guest prices). | R | read |

Products themselves (names, prices, stock) cannot be edited through this server.

## Cookie banner, promotion popups, coupon look

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `cookie_read` | Cookie consent banner draft: `banner` (`null` = off), `effective`, text and short words per language, `choices`, `seq`. | R | read |
| `cookie_ops` | `cookie.set { set }`, `cookie.put { cfg }` (whole banner — needs `seq`), `word.set` for `cookie.*` ids. ≤ 30 ops. The main text is filtered HTML; keep its policy link. `dryRun` supported. | W | draft |
| `popup_read` | Promotion popups draft: each popup with its `status` (`live`, `later`, `ended`, `off`, `nopic`), plus the pages and member levels it can target, `seq`. | R | read |
| `popup_ops` | `popup.add`, `popup.set`, `popup.move`, `popup.del`, `popups.put` (whole list — needs `seq`). Pictures are `media:<id>`; times are epoch ms. `dryRun` supported. | W | draft |
| `coupon_look_read` | The look of every coupon card on the site (draft): `look` (`null` = defaults), `effective`, `choices`, `seq`. | R | read |
| `coupon_look_ops` | `couponLook.put { look }` (replaces the whole look). Needs `seq` from `coupon_look_read`. `dryRun` supported. | W | draft |
| `consent_read` | The cookie-consent log as **numbers only**: counts for a date range (`from` / `to` = `YYYY-MM-DD`, `act` = `all` \| `none` \| `pick`) and the banner-text versions; `trev` + `lang` = one version's text. No rows, visitor ids or IPs. Works only when the connection was authorized by an `administrator`. | R | read |

Write only what the shop really does with cookies; never invent legal claims.

## Blog look, posts, categories, tags

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `blog_lists` | Blog category tree and posts with ids for blog Elements and menu links; optional tags. | R | read |
| `blog_read` | The look of the blog pages (list / category / tag / search pages, article page, sidebar) and of the post card: what the shop set, `effective`, `choices`, `seq`. | R | read |
| `blog_ops` | `blog.set { patch }`, `postcard.set { patch }`, ≤ 20, all or nothing. Needs `seq` from `blog_read`. `dryRun` supported. | W | draft |
| `post_list` | Posts with state (shown / hidden / scheduled) and draft status. Filters: `slot`, `cat`, `status`, `q`, `page`. | R | read |
| `post_read` | One post: meta per language slot, `lockVersion`, body as one Section. Old-HTML blocks are read-only. | R | read |
| `post_check` | The publish check: blocking problems, warnings, final permalinks. | R | read |
| `post_history` | History of a post, newest first: action, who, when, `versionId` (present = it can be restored). | R | read |
| `post_create` | Create a new HIDDEN post (appears in the blog manager, not on the storefront). | W | draft |
| `post_copy` | Copy a post as a new HIDDEN post. Counts toward the same daily quota as `post_create`. | W | draft |
| `post_apply` | Edit a post draft: body ops (`node.*`, `words.set`) and/or `meta`. Needs `lockVersion` from `post_read`; refused if someone edited in between. | W | draft |
| `post_tag_create` | Create a blog tag (`names` = `{ lang1: "…" }`, a name for every language the shop shows; no duplicates — check `blog_lists` first). Returns the `id` for `post_apply` `meta.tagIds`. | W | draft |
| `post_restore` | Put an old version (`versionId` from `post_history`) back as the post draft. Replaces the whole current draft. Without `confirm` = what would be replaced; `confirm: true` + `lockVersion` = do it. | W | draft — confirm |
| `post_discard` | Throw away unpublished edits of a post (draft ← the published version). Without `confirm` = a warning; `confirm: true` + `lockVersion` = do it. Only for posts that were published before. | W | draft — confirm |

Blog categories have no draft — the four `blog_category_*` tools are in the LIVE table below.

## Shop operations (maintenance, e-mail templates, member privileges, tracking codes)

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `maintenance_read` | Is the shop closed for maintenance: `{ on, openAt, now, noticePage }`. | R | read |
| `mail_read` | The shop's e-mail templates. Without `mailId` = the list; with it = that mail's `doc`, the placeholders it may use (`vars`) and `seq`. The first read imports the shop's existing templates. | R | read |
| `mail_preview` | Draw one template with sample data (`mailId`; optional unsaved `shared` / `mail`): `subject`, `text`, `html?`, `warnings`. Saves nothing. | R | read |
| `privilege_read` | The member privilege app draft: `draft`, `status`, `issues`, `changedFromApp`, `choices`, `seq`. The first read imports what the app shows now. | R | read |
| `privilege_write` | Save the whole privilege draft (`baseSeq` from `privilege_read`, `doc`). The members app does not change. | W | draft |
| `conversion_read` | Tracking / verification codes of the shop (`ga`, `adwords`, `fbPixel`, `ttPixel`, `lineBase`, `clarity`, `gsc`, `fbMeta`), Google verification files, and whether the script fields are set (never their content). | R | read |

The writes that take effect at once (`maintenance_set`, `mail_write`, `privilege_publish`, `privilege_status`, `conversion_write`) are in the LIVE table below.

## Preview

| Tool | Purpose | Scope | Marker |
|---|---|---|---|
| `page_preview` | A link (30 min) that shows the DRAFT on the real storefront, unindexed. Reloading shows the latest draft. Optional `lang` (must be a language already live). | R | read |

`page_apply`, `element_write`, `element_settings`, `page_create` and `page_copy` return a `previewUrl` when one can be issued. While previewing, the whole site is shown as draft. Give the link to the user to review before anyone publishes.

## Publish and other LIVE actions (`site:publish`, two steps with a ticket)

Step 2 always adds `confirm: true` + the `ticket` to the same arguments, plus the check value named in the third column.

| Tool | Step 1 (no `confirm`) returns | Check value | Effect |
|---|---|---|---|
| `page_publish` (`pageId`) | `changes`, `nothingToPublish`, `formRecipients?` | `seq` | Publishes ONLY that page's draft (its Sections, Elements, words in every language, and the components it uses; `pageId` may also be `footer` or `blog-sidebar`). No menu, header, style or other site-wide part goes with it. Blog post bodies and locked pages are refused. |
| `site_publish` | `changes`, `parts` (each with `label`, `youCanRead`, `readWith`), `notVisibleToYou?`, `advancedCssPending?`, `nothingToPublish` | `seq` | Publishes the whole site-wide draft: menus, header, social links, site style (brand, colours, themes, fonts, shape, buttons), languages, product display and blog look, system words, cookie banner, promotion popups, coupon look, SEO defaults. Every page changes. Advanced CSS is never published by this tool. |
| `styles_publish` | changed classes, affected pages | `seq` (the Global CSS `lockVersion`) | Publishes Global CSS; published pages using changed classes are rebuilt. |
| `component_publish` (`key`) | live pages affected, `formRecipients?` | `seq` (the component's `lockVersion`) | Publishes a shared component; every published page using it changes. |
| `page_settings` (`pageId` + fields) | current values, `wouldBecome` | `updatedAt` | Changes name, `enabled`, URLs (`routes`), SEO. No draft — live at once. Old URLs redirect to new ones. |
| `page_delete` (`pageId`) | name, URLs, menus | `updatedAt` | Deletes a custom page from the live site. Cannot be undone. Not for system pages, home, footer. |
| `post_publish` (`postId`) | check, titles, permalinks | `seq` | Publishes (or schedules) a post draft. Blocking problems = refused; fix with `post_apply`. |
| `post_unpublish` (`postId`) | titles, permalinks | `seq` | Hides a post from the storefront. |
| `post_delete` (`postId`) | title, link per language | `seq` | Deletes a post for good. Cannot be undone. You must show the title and link and ask. |
| `blog_category_create` (`names`, `parent?`) | summary | `seq` | Creates a blog category (`parent` = 0 or a top-level category id; two levels). |
| `blog_category_rename` (`categoryId`, `names`) | summary | `seq` | Renames a blog category. |
| `blog_category_merge` (`categoryId`, `intoId`) | summary | `seq` | Moves the posts (at most 50) into `intoId`, then deletes the source category. |
| `blog_category_delete` (`categoryId`) | summary | `seq` | Deletes a category: its posts become uncategorised, its sub-categories move up. Cannot be undone. |
| `maintenance_set` (`on`, `openAt?`) | `from`, `to`, `effect` | — | Closes the shop for maintenance on every domain, or opens it again. `openAt` (epoch ms) = reopen by itself. |
| `mail_write` (`baseSeq`, `shared?`, `mails?`) | `changes`, `dropped` (what the filter removed), `newLinkDomains?` | — (`baseSeq` in the arguments) | Saves e-mail templates; the next e-mails the shop sends use them. `null` for a mail = back to the default. |
| `privilege_publish` (`baseSeq`) | `changes`, `issues` (must be fixed first), `status` | — | Updates the members app with the privilege draft; members see it at once. Can take a few minutes. |
| `privilege_status` (`status`) | `from`, `to` | — | Turns the member privilege system on or off in the members app. |
| `conversion_write` (`set?`, `files?`) | `changes [{ field, provider, from, to, verify }]`, `liveAfter` | — | Sets or removes tracking / verification codes; every storefront page changes at once. See below. |

For `page_settings`, send only the fields to change, and send the same fields in both steps.

`conversion_write`:

- `set.<field>` is the **bare code** only (for example a measurement id), never a snippet, `<script>` or `<meta>` tag; `null` removes it; fields not sent stay as they are. `files` replaces the list of Google verification file names.
- A code that belongs to someone else's account sends the shop's visitor data to that account. Use only codes the person gave you and confirmed are theirs.
- Domain-verification lines (`gsc`, `fbMeta`, `files` — `verify: true` in the table) are separate confirmations: name each in `confirmVerify` only after the person agreed to that line.
- Script fields (GTM, custom script and the like) and API tokens cannot be set through this server.

## Keys and tokens

No tool reads or writes an API key or access token. The Google Maps key is set by a person in the back office (`options_read({ target: "element:map" })` only says whether one is set), ad-platform API tokens are not stored, and `conversion_read` returns extracted ids, never pasted code. Never ask the person to paste a secret into the chat.
