# Better design, less defaultism

This file is the design brief missing from the first versions of the blog. It exists so the next redesign does not start from vague adjectives like “modern”, “clean”, “premium” or “creative”. Those words do not constrain anything; they let the model drift back to the average.

## The core failure: distributional convergence

When visual design is underspecified, an LLM samples the centre of its training distribution. That centre is the most common web design it has seen: generic SaaS, generic Tailwind, generic cards, generic copy. Anthropic’s term for this is **distributional convergence**.

The fix is not a cleverer prompt. The fix is to remove degrees of freedom with concrete decisions:

- exact colour roles and hex values;
- named typefaces and a fixed type scale;
- spacing, measure and layout rules;
- component rules;
- explicit things not to do;
- real content, real numbers and real imagery supplied up front.

If a number, screenshot, quote or example cannot be traced back to supplied material, it does not belong on the page.

## Known AI-default tells

The Reddit-derived research round for this session drew on the `vibecoded-design-tells` analysis (about 3.2 million posts across 47 AI/SaaS subreddits plus thousands of comments) and adjacent writeups. The strongest recurring tells were:

1. **“Screams AI / soulless / all looks the same”** — the biggest complaint category. The problem is recognition, not any single colour or font.
2. **Default shadcn/Tailwind shape language** — identical rounded cards, soft shadows, predictable spacing, stock SaaS hierarchy.
3. **AI purple** — indigo/violet primaries, especially around `#6366f1`.
4. **Purple-to-blue gradients and gradient headline text**.
5. **Inter/Geist/Roboto as unexamined defaults**.
6. **Centred hero plus badge, two buttons and three feature cards**.
7. **Emoji as icons**.
8. **Neon glow, animation spam and everything fading up on scroll**.
9. **Uniform border radius and uniform card treatment everywhere**.
10. **Invented proof** — statistics, testimonials, prices, customer logos or “trusted by” rows that were never supplied.

Patterns not supported as strong tells in that dataset included mesh/aurora backgrounds, bento grids and glassmorphism. They are not automatically bad; they become bad when they are pasted in without purpose.

## The newer trap: “tasteful default” / tasteslop

The first correction often becomes another default:

- cream or warm-paper background;
- Georgia/Charter-style serif body text;
- large italicised or condensed serif display type;
- rust, sage or forest-green accent;
- tracked-out uppercase eyebrows;
- hairline rules and editorial mannerisms;
- a self-consciously “literary” hero.

Any one of these can be appropriate. Several together now read as the machine trying to look sophisticated. The lesson is not “never use serifs” or “never use cream”. The lesson is that taste is not a palette. A design still needs decisions that come from the content and the person publishing it.

For this blog, serif type is legitimate because the site is writing-first and Bob’s interactive essay already has a broadsheet/editorial lineage. It must not become an off-the-shelf “AI editorial” costume.

## Lessons from the peer projects

### `bobdavies/news`

Useful patterns worth keeping:

- **Content-aware OpenGraph images**: the good cards are not posters; they are compressed evidence. `measured-sources` shows real strongest/weakest sources and scores. `relationships` uses the actual relationship types. The card tells you what the page contains before you open it.
- **Static-first HTML**: meaningful content is rendered at build time; JavaScript enhances rather than creates the page.
- **Stable layout**: rows/items do not jump around while rendering; media reserves dimensions; progressive rendering does not reorder the reading experience.
- **Small enhancement layers**: client code binds behaviour to existing DOM rather than rebuilding the page from scratch.
- **Readable output**: generated HTML remains inspectable rather than compressed into a meaningless single line.

### `my-links` / liked-videos

Useful patterns worth keeping:

- A strong, specific visual system rather than default SaaS: dark ink panels, red accent, 3px radius, dense ruled rows, `Bricolage Grotesque` + `Libre Franklin`.
- Real metadata everywhere: counts, dates, channel/source labels and years make the interface information-dense without needing fake decoration.
- Rows are compact and functional rather than three generic feature cards.
- The liked-videos OpenGraph image is a real collage of actual watched/channel material with the title embedded into it. It is busy, but the busyness is evidence, not ornament.
- Sticky navigation is plain and stable; interface elements use hairlines and proximity rather than heavy shadows.

Useful warning:

- Image collage works there because the page is literally about videos/channels. Do not copy that mechanism blindly onto a text-first blog. Blog post images are often charts, mockups or jokes whose meaning depends on context; cropping them for decoration can misrepresent them.

### This blog’s existing legitimate identity

Things that are actually ours and worth preserving:

- writing-first, full-text posts;
- paper/ink feel without turning into a literary costume;
- condensed editorial display type paired with readable serif body type;
- petrol accent rather than AI purple or rust;
- Bob’s avatar as a small matter-of-fact brand mark;
- the dry footer joke;
- quick picks as content navigation rather than marketing chips;
- interactive posts as first-party author-controlled documents.

## Design rules for this blog

### 1. Design from the writing outward

The strongest object on the page is the post text, not a hero, card grid or decorative shell. Typography, spacing and navigation should make long reading easier. Copy should talk about software, politics, media, design and digital culture — not describe the blog as a product.

### 2. Use boxes sparingly

Do not put every object in a bordered card. Prefer:

- whitespace and proximity for grouping;
- hairlines where separation is necessary;
- type weight/size for hierarchy;
- one structural column aligned across header, intro, controls, articles and footer.

Every border removed gains usable space twice: once as pixels, once as reduced noise.

### 3. Typography carries the hierarchy

- Keep body text around 17–20px with generous but not airy line-height.
- Keep the reading measure roughly 60–75ch for prose.
- Use a small number of type sizes with clear roles.
- Use uppercase/tracking sparingly; it becomes costume quickly.
- Do not use oversized display type just to fill space. Big type must be the content.

### 4. Colour is restrained and purposeful

- No purple/indigo default.
- No gradients as a substitute for a decision.
- One accent is enough for links, active states and small structural marks.
- Do not use colour to decorate noise; use it to identify interaction or structure.

### 5. Motion is functional or absent

No animation spam, scroll fade-ins or movement used to hide empty design. Small state transitions are fine. Layout must not jump when JavaScript runs.

### 6. Real content beats ornament

A page is distinct because its content is distinct. Use:

- actual post titles;
- actual dates and counts;
- actual tags/topics;
- actual section headings;
- actual first arguments or pull-lines;
- actual post imagery only when the image itself is content and can be represented accurately.

Do not invent proof, captions, summaries or visual metaphors.

## OpenGraph image rules

An OpenGraph card is a compressed table of contents or evidence sheet, not a marketing poster.

### Bad habits to avoid

- a giant centred title in an empty rectangle;
- decorative crops of post images whose meaning is unknown;
- generic “look, an image!” panels pasted at the side;
- huge empty whitespace caused by too little content;
- fake quotation marks or invented pull quotes;
- random topic chips;
- gradient/glow/card effects;
- every page using the same poster with only the title swapped.

### Required behaviour

- Post cards summarise the actual post: title, date, reading time, opening argument, section headings where present, tags where useful.
- Text-only posts use stronger typographic composition rather than pretending an image exists.
- Posts with meaningful images may include the image only when it is part of the evidence and the annotation/crop notes say it can survive representation. Wide charts and text-heavy mockups generally must not be cropped.
- Stream, filter and tag cards behave like indexes: show representative post titles, dates and counts for that exact page.
- Paginated cards must describe the actual slice of posts on that page.
- The standalone interactive essay gets its own structure/claim-oriented treatment.
- Every card should remain visually related to the site: editorial ruled structure, condensed display type, serif body, petrol accent, no SaaS paste-up.

### Composition guidance

Use asymmetry and information hierarchy:

- strong masthead/rule structure;
- title as editorial headline, not a billboard;
- opening argument as readable prose;
- section outline or representative post rows as evidence;
- compact metadata in mono/sans;
- density controlled by rhythm, not random decoration.

If the card could work for any other blog by changing the title, it is not finished.

## Process checklist

Before accepting a design, ask:

1. What content decision makes this page impossible to mistake for another site?
2. What did we use instead of a card/border/shadow?
3. Are all numbers, quotes, examples and images real?
4. Does anything look like Inter-plus-purple-plus-three-cards even if the palette changed?
5. Does anything look like cream-plus-serif-plus-rust “tasteful default”?
6. Does the layout hold without JavaScript?
7. Does anything move or relayout after first render?
8. Does mobile preserve measure and hierarchy rather than merely shrinking desktop?
9. Does the OpenGraph image summarise the page’s actual content?
10. Would Bob recognise this as his writing environment rather than a template?

## Sources recovered from the session research

- Anthropic/distributional-convergence discussion as summarised in Reddit design threads: exact design tokens beat adjective prompts.
- `JCarterJohnson/vibecoded-design-tells`: large-scale Reddit analysis of visual patterns people identify as AI-generated.
- DEV writeups on `DESIGN.md` / `CLAUDE.md`: write exact colours, typography, spacing, component rules and ban lists before asking an agent to build UI.
- Refactoring UI / greedy-ui style decluttering guidance: remove boxes and borders, use whitespace, proximity and typography instead.
- New Yorker / Kyle Chayka discussion of Claude’s persistent beige, serif, rusty-orange house style: banning one palette only helps if replacement decisions are deliberately varied.
- Local review of `bobdavies/news`, `my-links` and `liked-videos` in `bobbigmac.github.io`.
