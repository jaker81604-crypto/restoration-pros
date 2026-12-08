/* Site settings.
   Change the name, domain, featured checkout link, and listing inbox here.
   This file is the source of truth for those values.

   After you change SITE_NAME, SITE_DOMAIN, SITE_ORIGIN, or FEATURED_MONTHLY_PRICE, run:

     python3 scripts/generate-og-image.py

   That refreshes the share image, sitemap.xml, robots.txt, and the
   link-preview tags in the HTML files. The pages also read this file
   in the browser, so the visible name updates even before you re-run it.
*/

const SITE_NAME = "Craft & Cornice";

/** Domain printed on the share image. No https:// and no path. */
const SITE_DOMAIN = "craftandcornice.com";

/** Public site origin, no trailing slash. Used for the sitemap and link previews. */
const SITE_ORIGIN = "https://craftandcornice.com";

const SITE_DESCRIPTION =
  "Find historic home restoration contractors in the United States. Search by city and specialty. Free for homeowners.";

/** Stripe Payment Link (or other checkout URL) for the Featured plan. */
const STRIPE_FEATURED_LINK = "#";

/** Stripe Customer Portal. The manage-subscription link is hidden while this is '#'. */
const STRIPE_PORTAL_LINK = "#";

/** FormSubmit delivers the free-listing form to this address. */
const CONTACT_EMAIL = "restorationpros.help@gmail.com";

const FEATURED_MONTHLY_PRICE = "$39/month";
