# Craft & Cornice

A static directory of historic home restoration contractors in the United States. Homeowners browse free. Contractors get a free listing, and can pay for a Featured spot that appears first in their city.

There is no build step. GitHub Pages serves these files from the repository root.

`data/listings.json` currently has verified listings for Boston, Philadelphia, Pittsburgh, and Buffalo. None of them are featured yet.

## Update listings

Edit `data/listings.json`. It is a JSON array (no comments, no trailing commas). Each object can include:

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Business name |
| `city` | yes | Market the business serves, not always the town where the shop is based. A shareable page is `index.html?city=boston` (lowercase, hyphenated). The seed cities are `boston`, `philadelphia`, `pittsburgh`, and `buffalo`. |
| `state` | no | Shown next to the city, for example `MA` |
| `specialties` | no | Array of: `windows`, `plaster`, `masonry`, `roofing`, `carpentry/millwork`, `paint`, `general restoration`, `other` |
| `website` | no | `https://` link |
| `phone` | no | Shown as a tap-to-call link. Leave it out when the business site has no number. |
| `description` | no | Short on a basic card. Featured cards show the full text. |
| `source_url` | no | Where the listing was gathered. Not shown on the card. |
| `verified_date` | no | `YYYY-MM-DD`. Shown as “Reviewed …”. |
| `featured` | no | `true` or `false`. Defaults to not featured. |
| `featured_until` | no | `YYYY-MM-DD`. Featured through that UTC date. Omit it to leave a featured listing open-ended. A past date drops back to a basic card. |
| `photo` | no | `https://` image URL. Used on featured cards. Without it, the card shows a monogram. |
| `example` | no | `true` marks a fake sample. Those cards show an Example badge. |

Featured listings sort first, then by city and name. The seed listings all have `"featured": false`. When a city has no featured listing, the page shows a card that featured spots are available, linking to the contractors page. Set `"example": true` only for a fake card used to check layout. Those cards show an Example badge, and if every listing is an example the page says they are not real businesses.

Preview locally with a small web server. Opening the HTML file directly will not load the JSON.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Config

All of these live in `js/config.js`:

| Constant | Purpose |
| --- | --- |
| `SITE_NAME` | Site name. The pages read it when they load. |
| `SITE_DOMAIN` | Domain text on the share image. Current value: `craftandcornice.com` |
| `SITE_ORIGIN` | Public origin with no trailing slash. Current value: `https://craftandcornice.com` |
| `SITE_DESCRIPTION` | Default description for link previews |
| `STRIPE_FEATURED_LINK` | Checkout URL for the Get Featured button. Placeholder: `#`, which sends the button to the listing form. |
| `STRIPE_PORTAL_LINK` | Stripe Customer Portal URL for “Manage or cancel subscription.” Placeholder: `#`, which hides that link. |
| `CONTACT_EMAIL` | Inbox for the free-listing form. |
| `FEATURED_MONTHLY_PRICE` | Price shown on the contractors page. Default: `$39/month` |

The form posts to [FormSubmit](https://formsubmit.co/) at `CONTACT_EMAIL`. It includes a honeypot field. FormSubmit sends a one-time activation email to that address on the first submission. The owner must click the link in that email. After it is confirmed, submissions redirect to `thanks.html`.

After changing the name, domain, description, or price, refresh the share image and the tags that crawlers read (they do not run the site’s JavaScript):

```bash
python3 scripts/generate-og-image.py
```

That script needs [Pillow](https://python-pillow.org/) (`python3 -m pip install pillow`). It rewrites `assets/og-image.png` (1200×630), `assets/favicon-32.png`, `sitemap.xml`, `robots.txt`, and the link-preview tags in the HTML files. The domain line on the image comes from `SITE_DOMAIN`.

Do not put a personal name, home address, or personal phone number in the config, the listings, or the page copy.

## GitHub Pages

1. Push the site to the `main` branch.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Branch: **main**. Folder: **/ (root)**. Save.

A `.nojekyll` file is already in the root so Pages serves the folder as plain files. A project site is published at `https://<user>.github.io/<repository>/`. A user or organization site named `<user>.github.io` is published at `https://<user>.github.io/`.

## Custom domain

1. In **Settings → Pages → Custom domain**, enter the domain and save. GitHub adds a `CNAME` file. Keep that file in the repository.
2. At the DNS host, point the domain at GitHub Pages. For an apex domain, use A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`. For `www`, use a CNAME record to `<user>.github.io`.
3. After DNS updates, turn on **Enforce HTTPS**.
4. Set `SITE_DOMAIN` and `SITE_ORIGIN` in `js/config.js`, run `python3 scripts/generate-og-image.py`, and commit the result.

## Visitor count

A commented GoatCounter snippet sits just before `</body>` on each page. Instructions are in that comment. Leave it commented out until you want analytics.

## Fonts

Headings use [Fraunces](https://github.com/undercasetype/Fraunces) and body text uses [Source Sans 3](https://github.com/adobe-fonts/source-sans). Both are under the SIL Open Font License. The license files are in `assets/fonts/`.
