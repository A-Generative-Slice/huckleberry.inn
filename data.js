/**
 * Your Huckleberry (@huckleberry.inn) - Active Catalog, Delivery Zones & Corporate Data
 * Shafee Mohammed Road, Thousand Lights / Nungambakkam, Chennai 600006
 */

const HUCKLEBERRY_DATA = {
  brand: {
    name: "Your Huckleberry",
    handle: "@huckleberry.inn",
    instagramUrl: "https://www.instagram.com/huckleberry.inn",
    whatsappPhone: "+91 733 877 7927",
    whatsappNumber: "917338777927",
    address: "Shafee Mohammed Road, Nungambakkam, Chennai 600006",
    hours: "11:00 AM to 9:00 PM (Tuesday to Sunday)",
    websiteUrl: "https://yourhuckleberry.in",
    upiId: "eoteatop@okicici",
    upiPayee: "huckle berry",
    paymentQrUrl: "assets/payment-qr.jpg"
  },

  // Chennai Delivery Zones (used in checkout.html)
  deliveryZones: [
    { zone: "Free Studio Pickup, Nungambakkam", pin: "600006", fee: 0 },
    { zone: "Nungambakkam & Nearby", pin: "600034", fee: 120 },
    { zone: "Alwarpet, Gopalapuram & T. Nagar", pin: "600018", fee: 150 },
    { zone: "Anna Nagar & Kilpauk", pin: "600040", fee: 200 },
    { zone: "Adyar, Besant Nagar & ECR", pin: "600020", fee: 260 },
    { zone: "OMR, Velachery & Rest of Chennai", pin: "600096", fee: 300 }
  ],

  // Compact product thumbnail lookup for Bag & Checkout image resolution
  productImages: [
    { name: "Classic Tutti Frutti Plum Cake", image: "assets/images/menu/christmas-tutti-frutti-plum-cake.webp" },
    { name: "Premium Plum Cake", image: "assets/images/menu/christmas-premium-plum-cake.webp" },
    { name: "Christmas Hamper (₹299)", image: "assets/images/menu/christmas-hamper-collection.webp" },
    { name: "Christmas Hamper (₹499)", image: "assets/images/menu/christmas-hamper-collection.webp" },
    { name: "Christmas Hamper (₹899)", image: "assets/images/menu/christmas-hamper-collection.webp" },
    { name: "Christmas Hamper (₹1,200)", image: "assets/images/menu/christmas-hamper-collection.webp" },
    { name: "Corporate Executive Celebration Hamper", image: "assets/images/mini-couture-clean.webp" },
    { name: "Mini Cake Gift Trunk (4-Piece Set)", image: "assets/images/mini-couture-clean.webp" },
    { name: "Office Celebration Savory & Sweet Platter", image: "assets/images/atelier-kitchen-craft.webp" },
    { name: "She's The Moment", image: "assets/images/tier-two-tier-milestone.webp" },
    { name: "Mini Cake Box of 4", image: "assets/images/mini-couture-clean.webp" },
    { name: "The Pink Ruffled Ballgown", image: "assets/images/mini-pink-ballgown.webp" },
    { name: "The Love Letter Cake", image: "assets/images/tier-single-petite.webp" },
    { name: "Caramel Chocolate Tart", image: "assets/images/hero-chocolate-tart.webp" },
    { name: "Noir Gold Bento Cake", image: "assets/images/flavour-belgian-truffle.webp" },
    { name: "Bento Petite Cake", image: "assets/images/flavour-belgian-truffle.webp" },
    { name: "White Chocolate Candle Bliss", image: "assets/images/mini-white-candle.webp" },
    { name: "Floral & Feminine Rosette", image: "assets/images/mini-floral-rosette.webp" },
    { name: "Single Tier Cake", image: "assets/images/tier-single-petite.webp" },
    { name: "Two-Tier Cake", image: "assets/images/tier-two-tier-milestone.webp" },
    { name: "Three-Tier Grand Cake", image: "assets/images/tier-three-tier-grand.webp" },
    { name: "Persian Pistachio & Raspberry Rose", image: "assets/images/flavour-pistachio-raspberry.webp" },
    { name: "Belgian Dark Chocolate Truffle", image: "assets/images/flavour-belgian-truffle.webp" },
    { name: "Valrhona Noir & Salted Caramel", image: "assets/images/flavour-valrhona-noir.webp" },
    { name: "Madagascar Vanilla Bean & Strawberries", image: "assets/images/flavour-vanilla-chantilly.webp" },
    { name: "Wild Blueberry & Meyer Lemon Curd", image: "assets/images/flavour-blueberry-lemon.webp" },
    { name: "Lotus Biscoff & Roasted Hazelnut", image: "assets/images/flavour-biscoff-hazelnut.webp" }
  ],

  // Official Signature Cake Collection (38 Flavours from Huckleberry_Menu.pdf - Prices per kg)
  signatureCakeCategories: [
    { id: "classics", label: "Classics", heading: "The Classics", subtitle: "Timeless caramel, white chocolate, tiramisu & rich ganache favourites." },
    { id: "cheesecakes", label: "Cheesecakes", heading: "Cheesecakes", subtitle: "Silky baked & Basque cheesecakes crafted fresh per kg." },
    { id: "signatures", label: "Signatures", heading: "The Signature Collection", subtitle: "Huckleberry Chennai's bestselling house-crafted cake creations." },
    { id: "specialities", label: "Specialities", heading: "Signature Specialities", subtitle: "Belgian couverture, French Opera, Persian rose & ceremonial matcha." },
    { id: "reserve", label: "Reserve", heading: "The Huckleberry Reserve", subtitle: "Rare tropical, praline crunch, cloud cakes & Ferrero Rocher reserve editions." }
  ],

  signatureCakeCollection: [
    // 1. The Classics (7)
    { id: "sig-golden-caramel-white-choc", category: "classics", name: "Golden Caramel White Chocolate", pricePerKg: 1590, desc: "Mellow white chocolate with a warm, golden caramel finish.", image: "assets/images/menu/golden-caramel-white-chocolate.webp" },
    { id: "sig-sea-salt-caramel-bliss", category: "classics", name: "Sea Salt Caramel Bliss", pricePerKg: 1590, desc: "Buttery caramel with a touch of sea salt to balance the sweetness.", image: "assets/images/menu/sea-salt-caramel-bliss.webp" },
    { id: "sig-berry-kissed-blueberry", category: "classics", name: "Berry Kissed White Chocolate (Blueberry)", pricePerKg: 1690, desc: "Bright blueberry and creamy white chocolate in a sweet-tart pairing.", image: "assets/images/menu/berry-kissed-blueberry.webp" },
    { id: "sig-berry-kissed-strawberry", category: "classics", name: "Berry Kissed White Chocolate (Strawberry)", pricePerKg: 1790, desc: "Strawberry brings a fruity brightness to mellow white chocolate.", image: "assets/images/menu/berry-kissed-strawberry.webp" },
    { id: "sig-classic-chocolate-tiramisu", category: "classics", name: "Classic Chocolate Tiramisu", pricePerKg: 1790, desc: "A chocolate-led take on tiramisu with a cocoa finish.", image: "assets/images/menu/classic-chocolate-tiramisu.webp" },
    { id: "sig-silky-chocolate-ganache", category: "classics", name: "Silky Chocolate Ganache", pricePerKg: 1790, desc: "Deep chocolate flavour rounded out by a smooth, silky ganache.", image: "assets/images/menu/silky-chocolate-ganache.webp" },
    { id: "sig-espresso-dark-choc", category: "classics", name: "Espresso Dark Chocolate Decadence", pricePerKg: 1890, desc: "Bold dark chocolate with the roasty edge of espresso.", image: "assets/images/menu/espresso-dark-chocolate-decadence.webp" },

    // 2. Cheesecakes (3)
    { id: "sig-sicilian-lemon-cheesecake", category: "cheesecakes", name: "Sicilian Lemon Cheesecake", pricePerKg: 1890, desc: "Creamy cheesecake with a bright, tangy lemon finish.", image: "assets/images/menu/sicilian-lemon-cheesecake.webp" },
    { id: "sig-blueberry-cheesecake", category: "cheesecakes", name: "Blueberry Cheesecake", pricePerKg: 1990, desc: "Creamy cheesecake with the sweet-tart brightness of blueberry.", image: "assets/images/menu/blueberry-cheesecake.webp" },
    { id: "sig-san-sebastian-basque", category: "cheesecakes", name: "San Sebastián Burnt Basque Cheesecake", pricePerKg: 1990, desc: "A deeply browned top gives way to a soft, creamy centre.", image: "assets/images/menu/san-sebastian-burnt-basque.webp" },

    // 3. The Signature Collection (10)
    { id: "sig-triple-choc-temptation", category: "signatures", name: "Triple Chocolate Temptation", pricePerKg: 1990, desc: "Dark, milk and white chocolate in one cake, from bold cocoa to mellow sweetness.", image: "assets/images/menu/triple-chocolate-temptation.webp" },
    { id: "sig-brown-butter-vanilla", category: "signatures", name: "Brown Butter Vanilla Bean", pricePerKg: 1990, desc: "Toasty brown butter and fragrant vanilla bean make for a warm, nutty-tasting cake.", image: "assets/images/menu/brown-butter-vanilla-bean.webp" },
    { id: "sig-vanilla-dulce-de-leche", category: "signatures", name: "Vanilla Dulce de Leche Dream", pricePerKg: 1990, desc: "Soft vanilla flavour paired with the rich, milk-caramel notes of dulce de leche.", image: "assets/images/menu/vanilla-dulce-de-leche-dream.webp" },
    { id: "sig-milo-malted-choc", category: "signatures", name: "Milo Malted Chocolate Cake", pricePerKg: 1990, desc: "Milo-style cocoa and malt bring a familiar, malty sweetness.", image: "assets/images/menu/milo-malted-chocolate.webp" },
    { id: "sig-london-caramel", category: "signatures", name: "London Caramel Cake", pricePerKg: 2090, desc: "A caramel-forward Huckleberry signature with a rounded, buttery finish.", image: "assets/images/menu/london-caramel-cake.webp" },
    { id: "sig-mango-white-choc", category: "signatures", name: "Mango White Chocolate", pricePerKg: 2090, desc: "Sunny mango meets the mellow sweetness of white chocolate.", image: "assets/images/menu/mango-white-chocolate.webp" },
    { id: "sig-nutella-noir", category: "signatures", name: "Nutella Noir Indulgence", pricePerKg: 2090, desc: "Chocolate and hazelnut come together in a rich, Nutella-forward cake.", image: "assets/images/menu/nutella-noir-indulgence.webp" },
    { id: "sig-velvet-choc-truffle", category: "signatures", name: "Velvet Chocolate Truffle", pricePerKg: 2090, desc: "A chocolate truffle cake with a deep cocoa flavour and a smooth finish.", image: "assets/images/menu/velvet-chocolate-truffle.webp" },
    { id: "sig-lotus-vanilla-biscoff", category: "signatures", name: "Lotus Vanilla Biscoff Dream", pricePerKg: 2090, desc: "Soft vanilla balanced by the spiced caramel notes of Lotus Biscoff.", image: "assets/images/menu/lotus-vanilla-biscoff-dream.webp" },
    { id: "sig-lemon-blueberry-white-choc", category: "signatures", name: "Lemon Blueberry White Chocolate", pricePerKg: 2090, desc: "Tangy lemon and blueberry mellowed by creamy white chocolate.", image: "assets/images/menu/lemon-blueberry-white-chocolate.webp" },

    // 4. Signature Specialities (7)
    { id: "sig-hazelnut-praline-crunch", category: "specialities", name: "Hazelnut Praline Crunch", pricePerKg: 2290, desc: "Toasted hazelnut flavour with a crisp praline bite.", image: "assets/images/menu/hazelnut-praline-crunch.webp" },
    { id: "sig-belgian-choc-caramel-royale", category: "specialities", name: "Belgian Chocolate Caramel Royale", pricePerKg: 2390, desc: "Rich Belgian chocolate with a buttery caramel finish.", image: "assets/images/menu/belgian-chocolate-caramel-royale.webp" },
    { id: "sig-pure-belgian-choc", category: "specialities", name: "Pure Belgian Chocolate", pricePerKg: 2390, desc: "A cocoa-forward cake centred on the flavour of Belgian chocolate.", image: "assets/images/menu/pure-belgian-chocolate.webp" },
    { id: "sig-french-opera-cake", category: "specialities", name: "French Opera Cake", pricePerKg: 2390, desc: "A classic layered cake with thin chocolate and coffee layers.", image: "assets/images/menu/french-opera-cake.webp" },
    { id: "sig-rose-pistachio-bloom", category: "specialities", name: "Rose & Pistachio Bloom", pricePerKg: 2390, desc: "Fragrant rose and the earthy, nutty flavour of pistachio.", image: "assets/images/menu/rose-pistachio-bloom.webp" },
    { id: "sig-strawberry-choc-affair", category: "specialities", name: "Strawberry Chocolate Affair", pricePerKg: 2390, desc: "Bright strawberry and deep chocolate in a fruit-and-cocoa pairing.", image: "assets/images/menu/strawberry-chocolate-affair.webp" },
    { id: "sig-white-choc-matcha", category: "specialities", name: "White Chocolate Matcha Serenity", pricePerKg: 2390, desc: "Earthy green matcha softened by the sweetness of white chocolate.", image: "assets/images/menu/white-chocolate-matcha-serenity.webp" },

    // 5. The Huckleberry Reserve (11)
    { id: "sig-southern-hummingbird", category: "reserve", name: "Southern Hummingbird Cake", pricePerKg: 2090, desc: "A Southern-style cake with warm spice and a soft, fruity crumb.", image: "assets/images/menu/southern-hummingbird-cake.webp" },
    { id: "sig-lychee-cloud", category: "reserve", name: "Lychee Cloud Cake", pricePerKg: 2090, desc: "Light, airy and delicately flavoured with floral lychee.", image: "assets/images/menu/lychee-cloud-cake.webp" },
    { id: "sig-mango-melt", category: "reserve", name: "Mango Melt", pricePerKg: 2090, desc: "A soft mango-forward cake with a ripe, tropical finish.", image: "assets/images/menu/mango-melt.webp" },
    { id: "sig-coconut-pandan", category: "reserve", name: "Coconut Pandan Cake", pricePerKg: 2090, desc: "Fragrant pandan and mellow coconut in a tropical pairing.", image: "assets/images/menu/coconut-pandan-cake.webp" },
    { id: "sig-pecan-praline-delight", category: "reserve", name: "Pecan Praline Delight", pricePerKg: 2290, desc: "Toasty pecan flavour with a sweet, crunchy praline finish.", image: "assets/images/menu/pecan-praline-delight.webp" },
    { id: "sig-dutch-caramel-crunch", category: "reserve", name: "Dutch Caramel Crunch", pricePerKg: 2290, desc: "Deep caramel flavour with a satisfying crunch.", image: "assets/images/menu/dutch-caramel-crunch.webp" },
    { id: "sig-raspberry-white-choc-romance", category: "reserve", name: "Raspberry White Chocolate Romance", pricePerKg: 2290, desc: "Tangy raspberry paired with creamy white chocolate.", image: "assets/images/menu/raspberry-white-chocolate-romance.webp" },
    { id: "sig-lotus-biscoff-indulgence", category: "reserve", name: "Lotus Biscoff Indulgence", pricePerKg: 2290, desc: "A Biscoff-forward cake with the spiced caramel flavour of Lotus biscuits.", image: "assets/images/menu/lotus-biscoff-indulgence.webp" },
    { id: "sig-fresh-strawberry-shortcake", category: "reserve", name: "Fresh Strawberry Shortcake", pricePerKg: 2290, desc: "Fresh strawberries and soft cream in a light shortcake.", image: "assets/images/menu/fresh-strawberry-shortcake.webp" },
    { id: "sig-ferrero-rocher-luxe", category: "reserve", name: "Ferrero Rocher", pricePerKg: 2390, desc: "A Ferrero Rocher-inspired pairing of chocolate, hazelnut and crunch.", image: "assets/images/menu/ferrero-rocher-luxe.webp" },
    { id: "sig-cloud-cake-duo", category: "reserve", name: "Cloud Cake (Strawberry or Chocolate)", pricePerKg: 2390, desc: "An airy cake with a soft cream finish, available in strawberry or chocolate.", image: "assets/images/menu/cloud-cake-strawberry-chocolate.webp" }
  ],

  // Official Christmas 2026 Corporate Proposals (Synced to Christmas Proposal & Plum Cake Quotation PDFs)
  christmasCorporatePackages: [
    {
      id: "xmas-fruit-mixing-2026",
      badge: "EVENT PROPOSAL",
      theme: "burgundy",
      title: "Christmas Fruit Mixing",
      subtitle: "Three guided sessions at your venue",
      desc: "Bring your team together around the mixing bowl. Our bakers guide each group of 40 as they blend dried fruit, nuts and spices. We supply the ingredients and equipment and bring everything to your venue.",
      image: "assets/images/menu/christmas-fruit-mixing.webp",
      specs: [
        { label: "Activity kit", value: "One apron, one Christmas cap and a pair of disposable gloves" },
        { label: "Take-home gift", value: "One 100 g Huckleberry plum cake" },
        { label: "Session fee", value: "40 participants × ₹500 per person = ₹20,000" }
      ],
      totalLabel: "Total for 3 sessions",
      totalPrice: "₹60,000",
      footnote: "Please share your venue, event date and preferred session timings.",
      ctaText: "Plan the event on WhatsApp",
      whatsappNumber: "917338777927"
    },
    {
      id: "xmas-plum-cake-gifting-2026",
      badge: "GIFT QUOTATION",
      theme: "emerald",
      title: "Christmas Plum Cake",
      subtitle: "Corporate gifting / 300 g per cake",
      desc: "A festive gift for colleagues and clients, our Christmas plum cake pairs rich dried fruit and nuts with warm spices. Each 300 g cake is sized for sharing over tea or taking home for the holidays.",
      image: "assets/images/menu/christmas-plum-cake-corporate.webp",
      specs: [
        { label: "Product", value: "Huckleberry Christmas plum cake" },
        { label: "Order quantity", value: "450 cakes, each weighing 300 g (flexible bulk tiers available)" },
        { label: "Unit price", value: "₹240 per cake" }
      ],
      totalLabel: "Total for 450 cakes",
      totalPrice: "₹1,08,000",
      footnote: "This order is separate from the cakes included in the fruit-mixing sessions.",
      ctaText: "Discuss the order on WhatsApp",
      whatsappNumber: "917338777927"
    }
  ]
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = HUCKLEBERRY_DATA;
}
