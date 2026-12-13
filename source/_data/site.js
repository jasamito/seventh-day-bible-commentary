// Site-wide settings. Everything here is PUBLIC (it ends up in the built pages).
// Never put passwords, API secrets or personal email addresses in this file.

export default {
  name: "Seventh Day Bible Commentary",
  // Two words, no hyphen. Never write "Seventh-day Bible Commentary".
  tagline: "The King James Bible, with the words of Ellen G. White and the Adventist pioneers.",
  url: "https://seventhdaybiblecommentary.com",
  description:
    "A verse-by-verse King James Bible commentary made only of verbatim quotations from Ellen G. White and the early Seventh-day Adventist pioneers, each with its exact reference.",
  locale: "en",

  // Cloudflare Web Analytics site token (cookieless). Empty = no statistics script.
  // If this is ever set, add its two hosts to the CSP in source/_headers.njk and update /privacy/.
  analyticsToken: "",
};
