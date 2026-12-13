/*
 * FB Beauty Salon — single site configuration file
 * ------------------------------------------------
 * 1. WhatsApp is intentionally set to the site owner's TEST number below.
 *    After testing, replace whatsappNumber and whatsappDisplay with the
 *    business WhatsApp number. Every booking button and the form update at once.
 * 2. analyticsId is empty by design: no Google script is loaded and no network
 *    request is made until a valid GA4 Measurement ID (G-XXXXXXXXXX) is added.
 * 3. After changing business details, prices or siteUrl, run `node scripts/sync-config.cjs`
 *    to update static SEO fallbacks, JSON-LD, sitemap.xml and robots.txt.
 */
(function (root) {
  "use strict";

  const config = {
    businessName: "FB Beauty Salon",
    businessNameLocal: "ఫ్బ బ్యూటీ సలోన్",
    tagline: "A Beautiful Touch for Your Everyday Style",

    // TEST WHATSAPP NUMBER (requested by the owner). Digits only, with country code.
    whatsappNumber: "919100527275",
    whatsappDisplay: "+91 91005 27275",
    whatsappMessage: "Hi, I'd like to book an appointment at FB Beauty Salon.",

    // Public business phone used for click-to-call and LocalBusiness schema.
    phone: "+919110732424",
    phoneDisplay: "091107 32424",
    email: "",

    // Optional GA4 ID, e.g. "G-ABC123XYZ". Leave empty to disable network loading.
    analyticsId: "",
    analyticsDebug: false,

    // Existing business website supplied in the brief. Change to the final domain.
    siteUrl: "https://fb-beauty-salon.grexa.site",

    address: {
      street: "H.No. 7-1-399/A, 1st Floor, Above Paradise & Persis Cafe, Next to SR Nagar Police Station, SR Nagar Main Road, Near Traffic Signal",
      locality: "Sanjeeva Reddy Nagar, Ameerpet",
      city: "Hyderabad",
      region: "Telangana",
      postalCode: "500038",
      country: "IN",
      plusCode: "CCRX+H6 Hyderabad, Telangana"
    },

    hours: {
      short: "Closes 8:00 PM",
      display: "Closes at 8:00 PM",
      closes: "20:00",
      note: "Please call or WhatsApp to confirm today’s opening time and weekly holiday before visiting."
    },

    maps: {
      // Replace with the exact Google Business Profile share URL when available.
      url: "https://www.google.com/maps/search/?api=1&query=FB%20Beauty%20Salon%2C%20SR%20Nagar%20Main%20Road%2C%20Ameerpet%2C%20Hyderabad%2C%20Telangana%20500038",
      directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=FB%20Beauty%20Salon%2C%20SR%20Nagar%20Main%20Road%2C%20Ameerpet%2C%20Hyderabad%2C%20Telangana%20500038",
      embedUrl: "https://www.google.com/maps?q=FB%20Beauty%20Salon%2C%20SR%20Nagar%20Main%20Road%2C%20Ameerpet%2C%20Hyderabad%2C%20Telangana%20500038&output=embed"
    },

    /*
     * BASIC SERVICE PRICE MENU
     * Keep price as null until the owner confirms the exact ₹ amount.
     * Example: { id: "haircuts", name: "Haircuts & Hair Styling", price: 399, priceMode: "fixed" }
     * Use priceMode: "starting" to display "₹X onwards". Run `npm run sync` after editing.
     */
    services: [
      { id: "haircuts", name: "Haircuts & Hair Styling", price: null, priceMode: "fixed" },
      { id: "hair-care", name: "Hair Care & Grooming", price: null, priceMode: "fixed" },
      { id: "hair-treatments", name: "Hair Treatments", price: null, priceMode: "fixed" },
      { id: "straightening", name: "Permanent Hair Straightening", price: null, priceMode: "starting" },
      { id: "facials", name: "Hydra Facial", price: null, priceMode: "fixed" },
      { id: "korean-facial", name: "Korean Glass Facial", price: null, priceMode: "fixed" },
      { id: "personal-care", name: "Beauty & Personal Care", price: null, priceMode: "fixed" },
      { id: "occasion-styling", name: "Everyday & Special-Occasion Styling", price: null, priceMode: "fixed" }
    ],

    googleRating: {
      value: "4.9",
      reviewCount: "307"
    }
  };

  if (typeof window !== "undefined") {
    window.FB_SALON_CONFIG = config;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = config;
  }
})(this);
