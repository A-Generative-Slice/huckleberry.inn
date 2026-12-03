/**
 * Your Huckleberry (@huckleberry.inn) - Catalog & Atelier Data
 * Shafee Mohammed Road, Thousand Lights / Nungambakkam, Chennai
 */

const HUCKLEBERRY_DATA = {
  brand: {
    name: "Your Huckleberry",
    handle: "@huckleberry.inn",
    instagramUrl: "https://www.instagram.com/huckleberry.inn",
    whatsappPhone: "+91 8511839668",
    whatsappDisplay: "+91 8511839668",
    tagline: "Luxury cakes made for sweet moments.",
    address: "Shafee Mohammed Road, Nungambakkam, Chennai 600006",
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Shafee+Mohammed+Road,+Thousand+Lights+West,+Nungambakkam,+Chennai+600006",
    hours: "11:00 AM  to  9:00 PM (Tuesday  to  Sunday)",
    headlineProof: "Automated Cake Booking Engine for Your Huckleberry",
    quote: "Made to be admired. Made to be savoured slowly.",
    secondaryQuote: "Every swirl, pearl and ribbon is placed with care to turn moments into memories.",
    phone: "+91 8511839668",
    whatsappNumber: "918511839668",
    secondaryPhone: "+91 7338777927",
    secondaryAddress: "13/5 Gulam Abbas Ali Khan 4th Street, Thousand Lights, Chennai",
    flyerPromo: "GET 10% OFF ON ALL ORDERS • Sweet Moments For A Sweeter You",
    websiteUrl: "https://yourhuckleberry.in",
    websiteDisplay: "yourhuckleberry.in",
    specialOffer: "Buy 3 mini cakes and receive a complimentary signature mini. 10% OFF on all everyday desserts.",
    upiId: "eoteatop@okicici",
    upiPayee: "huckle berry",
    paymentQrUrl: "assets/payment-qr.jpg",
    upiDeepLink: "upi://pay?pa=eoteatop@okicici&pn=huckle%20berry&cu=INR"
  },

  get bakery() {
    return this.brand;
  },

  // The 5 Core Architectural Form Factors
  tiers: [
    {
      id: "mini-couture",
      name: "Mini Couture Box",
      tag: "Gift Set (4 Pcs)",
      servings: "4 Individual Cakes",
      weightKg: "0.6 kg",
      weightGrams: "600g",
      basePrice: 1200,
      image: "assets/images/tier-mini-couture.jpg",
      description: "Individual designer cakes presented in luxury display boxes with satin silk ribbons.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled at 4°C to 8°C. Best enjoyed within 48 hours.",
      popular: true
    },
    {
      id: "bento-noir",
      name: "Bento Petite Cake",
      tag: "For 2 to 4 guests",
      servings: "2 to 4 guests",
      weightKg: "0.5 kg",
      weightGrams: "500g",
      basePrice: 850,
      image: "assets/images/bento-noir-clean.jpg",
      description: "Chic minimalist bento cake with custom golden calligraphy and constellation stars.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep refrigerated. Rest 15 mins at room temperature before slicing.",
      popular: false
    },
    {
      id: "tier-1",
      name: "Single Tier Cake",
      tag: "For 6 to 8 guests",
      servings: "6 to 8 guests",
      weightKg: "1.0 kg",
      weightGrams: "1000g",
      basePrice: 1650,
      image: "assets/images/tier-single-petite.jpg",
      description: "Silk buttercream spirals crowned with hand-piped rosettes and delicate foliage.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep refrigerated. Rest 15 mins at room temperature before cake-cutting.",
      popular: false
    },
    {
      id: "tier-2",
      name: "Two-Tier Cake",
      tag: "Most Popular (18 to 24 guests)",
      servings: "18 to 24 guests",
      weightKg: "2.5 kg",
      weightGrams: "2500g",
      basePrice: 3950,
      image: "assets/images/tier-two-tier-milestone.jpg",
      description: "Vintage Lambeth Victorian ruffles, draped garlands, blush buttercream roses and pearls.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled in celebratory case. Bring to room temperature 20 mins prior to presentation.",
      popular: true
    },
    {
      id: "tier-3",
      name: "Three-Tier Grand Cake",
      tag: "Grand Wedding (35 to 45 guests)",
      servings: "35 to 45 guests",
      weightKg: "4.5 kg",
      weightGrams: "4500g",
      basePrice: 6500,
      image: "assets/images/tier-three-tier-grand.jpg",
      description: "Victorian Lambeth royal icing architecture with intricate baroque lace and 24K edible gold leaf.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled in temperature-controlled display. Rest 25 mins prior to cutting.",
      popular: false
    }
  ],

  // Flavor profiles with photography
  flavors: [
    {
      id: "lychee-rose",
      name: "Persian Pistachio & Raspberry Rose",
      notes: "Persian rosewater infusion, wild raspberry coulis, natural pistachio crumb",
      priceAdd: 200,
      colorHex: "#9CB081",
      frostingHex: "#FCECEF",
      image: "assets/images/flavour-pistachio-raspberry.jpg",
      badge: "Signature"
    },
    {
      id: "belgian-truffle",
      name: "Belgian Dark Chocolate Truffle",
      notes: "70% Callebaut dark ganache, Valrhona cocoa sponge, crunchy praline feuilletine",
      priceAdd: 0,
      colorHex: "#2E1B17",
      frostingHex: "#452620",
      image: "assets/images/flavour-belgian-truffle.jpg",
      badge: "Classic"
    },
    {
      id: "salted-caramel",
      name: "Valrhona Noir & Salted Caramel",
      notes: "Decadent dark chocolate layers with molten golden fleur de sel caramel center",
      priceAdd: 250,
      colorHex: "#A87038",
      frostingHex: "#EBD0AC",
      image: "assets/images/flavour-valrhona-noir.jpg",
      badge: "Chef's Special"
    },
    {
      id: "white-choc-candle",
      name: "Madagascar Vanilla Bean & Strawberries",
      notes: "Real vanilla bean caviar sponge with whipped Chantilly and sliced ruby strawberries",
      priceAdd: 150,
      colorHex: "#EAD69A",
      frostingHex: "#FFF9E6",
      image: "assets/images/flavour-vanilla-chantilly.jpg",
      badge: "Artisanal"
    },
    {
      id: "sicilian-lemon",
      name: "Wild Blueberry & Meyer Lemon Curd",
      notes: "Zesty lemon sponge with vivid simmered wild blueberry compote and mascarpone frosting",
      priceAdd: 150,
      colorHex: "#5B4468",
      frostingHex: "#FFFBEB",
      image: "assets/images/flavour-blueberry-lemon.jpg",
      badge: "Fresh"
    },
    {
      id: "biscoff-hazelnut",
      name: "Lotus Biscoff & Roasted Hazelnut",
      notes: "Spiced speculoos biscuit layers, caramelized Biscoff spread, and roasted Piedmont hazelnuts",
      priceAdd: 220,
      colorHex: "#C47C3E",
      frostingHex: "#F7E6D0",
      image: "assets/images/flavour-biscoff-hazelnut.jpg",
      badge: "Gourmet"
    }
  ],

  // Artisanal Finishes
  finishes: [
    {
      id: "vintage-lambeth",
      name: "Vintage Lambeth (Ruffles & Pearls)",
      desc: "Victorian ruffled garlands, shell borders, and delicate luster pearls",
      priceAdd: 350
    },
    {
      id: "love-letter-swirls",
      name: "Rose Petal Swirls (Silky Rosettes)",
      desc: "Silky top spiral with piped rosebud clusters and botanical leaves",
      priceAdd: 200
    },
    {
      id: "celestial-noir",
      name: "Dark Velvet & Edible Gold",
      desc: "Matte noir frosting with hand-painted 24K edible gold lettering and stars",
      priceAdd: 300
    },
    {
      id: "pure-drip",
      name: "Berry Glaze Drip",
      desc: "Warm ivory or strawberry drip with fresh berries and organic blossoms",
      priceAdd: 200
    }
  ],

  // Chennai Delivery Zones
  deliveryZones: [
    { zone: "Free Studio Pickup, Nungambakkam", pin: "600006", fee: 0 },
    { zone: "Nungambakkam & Nearby", pin: "600034", fee: 120 },
    { zone: "Alwarpet, Gopalapuram & T. Nagar", pin: "600018", fee: 150 },
    { zone: "Anna Nagar & Kilpauk", pin: "600040", fee: 200 },
    { zone: "Adyar, Besant Nagar & ECR", pin: "600020", fee: 260 },
    { zone: "OMR, Velachery & Rest of Chennai", pin: "600096", fee: 300 }
  ],

  // The 8 Signature Creations with haute pâtisserie styling & Theobroma retail specs
  showcaseCreations: [
    {
      id: "showcase-moment",
      title: "She’s The Moment",
      subtitle: "Vintage Lambeth Celebration Tier",
      category: "tiered",
      weight: "2.5 kg (Two-Tier)",
      weightGrams: "2500g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep refrigerated at 4°C to 8°C. Bring to room temperature 20 mins prior to cake-cutting.",
      flavor: "Persian Lychee Rose & Raspberry",
      price: "₹3,950",
      image: "assets/images/tier-two-tier-milestone.jpg",
      quote: "Graceful Victorian garlands, hand-piped pink roses, and soft heirloom pearls.",
      highlight: "Instagram Showcase"
    },
    {
      id: "showcase-mini-couture",
      title: "The Mini Couture Collection",
      subtitle: "Haute Pâtisserie in Miniature",
      category: "miniature",
      weight: "Box of 4 • 600g",
      weightGrams: "600g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled in presentation case. Consume within 48 hours.",
      flavor: "Assorted Pastry Chef Creations",
      price: "₹1,200",
      image: "assets/images/mini-couture-collection.jpg",
      quote: "Made to be admired. Made to be savoured slowly.",
      highlight: "Signature Collection"
    },
    {
      id: "showcase-ballgown",
      title: "The Pink Ruffled Ballgown",
      subtitle: "Miniature Couture Edition",
      category: "miniature",
      weight: "Individual Petite (150g)",
      weightGrams: "150g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep refrigerated. Best enjoyed cold or slightly tempered.",
      flavor: "Raspberry Cream & Silk Buttercream",
      price: "₹350",
      image: "assets/images/mini-pink-ballgown.jpg",
      quote: "Every swirl, pearl and ribbon is placed with care to turn moments into memories.",
      highlight: "Mini Couture"
    },
    {
      id: "showcase-love-letter",
      title: "The Love Letter Cake",
      subtitle: "Silky Buttercream & Rosettes",
      category: "tiered",
      weight: "1.0 kg (Single Tier)",
      weightGrams: "1000g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep refrigerated at 4°C to 8°C. Best enjoyed within 48 hours.",
      flavor: "Sicilian Lemon & Rose Wild Berry",
      price: "₹1,850",
      image: "assets/images/couture-lambeth-clean.jpg",
      quote: "Soft swirls, tiny roses and a cake that feels like a handwritten love letter.",
      highlight: "Best Seller"
    },
    {
      id: "showcase-caramel-tart",
      title: "Caramel Chocolate Tart",
      subtitle: "Valrhona Sablé & Molten Caramel",
      category: "specialty",
      weight: "Petite Tart (220g)",
      weightGrams: "220g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled. Enjoy cool for optimal crispness of sablé pastry.",
      flavor: "70% Dark Ganache & Salted Caramel",
      price: "₹420",
      image: "assets/images/caramel-chocolate-tart.jpg",
      quote: "We don’t do guilt here. We do caramel, chocolate, and absolutely no self-control.",
      highlight: "Chef's Special"
    },
    {
      id: "showcase-bento-noir",
      title: "Noir Gold Bento Cake",
      subtitle: "Velvet Noir Gold Edition",
      category: "miniature",
      weight: "Bento Box (500g)",
      weightGrams: "500g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled. Rest 15 mins at room temperature for velvety ganache bloom.",
      flavor: "Belgian Noir Chocolate Fudge",
      price: "₹850",
      image: "assets/images/bento-noir-clean.jpg",
      quote: "Velvet midnight frosting with hand-painted golden constellations and custom lettering.",
      highlight: "Bento Edition"
    },
    {
      id: "showcase-white-candle",
      title: "White Chocolate Candle Bliss",
      subtitle: "Miniature Couture Edition",
      category: "miniature",
      weight: "Individual Petite (150g)",
      weightGrams: "150g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep refrigerated until candle lighting moment.",
      flavor: "Ivory White Chocolate Drip",
      price: "₹350",
      image: "assets/images/mini-white-candle.jpg",
      quote: "Sweetly minimal. Perfectly luxurious. Made to melt hearts.",
      highlight: "Mini Couture"
    },
    {
      id: "showcase-floral-rosette",
      title: "Floral & Feminine Rosette",
      subtitle: "Miniature Couture Edition",
      category: "miniature",
      weight: "Individual Petite (150g)",
      weightGrams: "150g",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep chilled at 4°C to 8°C.",
      flavor: "Strawberry Vanilla Bean Chiffon",
      price: "₹350",
      image: "assets/images/mini-floral-rosette.jpg",
      quote: "A bloom of buttercream beauty in every little bite.",
      highlight: "Mini Couture"
    }
  ],

  // 15 Gourmet Everyday Desserts (From Official Menu Flyer • 10% Off)
  everydayDesserts: [
    {
      id: "dessert-ferrero-rocher",
      name: "Ferrero Rocher Pastry",
      category: "everyday",
      subCategory: "pastry",
      portion: "1 pc",
      weight: "160g Individual Cut",
      basePrice: 240,
      price: "₹240",
      discountedPrice: "₹216",
      image: "assets/images/item-ferrero-rocher.jpg",
      quote: "Layered gianduja hazelnut mousse, crispy praline wafer, and whole Ferrero Rocher.",
      desc: "Decadent square-cut hazelnut pastry layered with 70% Callebaut dark ganache, crunchy wafer feuilletine, and roasted hazelnuts, crowned with an artisan Ferrero Rocher truffle orb.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy", "Tree Nuts (Hazelnut)"],
      storage: "Keep refrigerated at 4°C to 8°C. Best enjoyed within 48 hours.",
      highlight: "Chef's Signature"
    },
    {
      id: "dessert-cheesecake",
      name: "Classic Baked Cheesecake",
      category: "everyday",
      subCategory: "cheesecake",
      portion: "1 pc",
      weight: "150g Generous Slice",
      basePrice: 220,
      price: "₹220",
      discountedPrice: "₹198",
      image: "assets/images/item-cheesecake.jpg",
      quote: "Caramelized golden top, dense velvety custard center, and buttery graham crust.",
      desc: "Pure eggless New York style baked cheesecake crafted with rich Philadelphia cream cheese, Madagascar vanilla bean, and a slow-baked caramelized top.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep chilled at 4°C to 8°C. Rest 10 mins at room temperature before savoring.",
      highlight: "Bestseller"
    },
    {
      id: "dessert-raspberry-cake",
      name: "Raspberry Layered Cake",
      category: "everyday",
      subCategory: "pastry",
      portion: "1 pc",
      weight: "140g Pastry Slice",
      basePrice: 200,
      price: "₹200",
      discountedPrice: "₹180",
      image: "assets/images/item-raspberry-cake.jpg",
      quote: "Vibrant ruby raspberry coulis, light almond sponge, and fresh wild berries.",
      desc: "Artisan layered gateau featuring light vanilla almond genois sponge, tangy wild raspberry compote, whipped mascarpone cream, and fresh whole raspberries.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Tree Nuts (Almond)"],
      storage: "Keep refrigerated. Best enjoyed chilled.",
      highlight: "Berry Bliss"
    },
    {
      id: "dessert-crunch-tub",
      name: "Crunch Parfait Tub",
      category: "everyday",
      subCategory: "tubs",
      portion: "1 nos",
      weight: "200g Parfait Tub",
      basePrice: 200,
      price: "₹200",
      discountedPrice: "₹180",
      image: "assets/images/item-crunch-tub.jpg",
      quote: "Layers of velvety chocolate mousse, butter biscuit crunch, and praline pearls.",
      desc: "Crystal dessert tub loaded with alternating layers of whipped Belgian chocolate mousse, toasted sablé crumble, salted caramel drizzle, and golden crunchy pearls.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled in airtight dessert tub. Ready to spoon-dive.",
      highlight: "Popular Tub"
    },
    {
      id: "dessert-milo-tres-leches",
      name: "Milo Tres Leches Tub",
      category: "everyday",
      subCategory: "tubs",
      portion: "1 nos",
      weight: "180g Milk Tub",
      basePrice: 180,
      price: "₹180",
      discountedPrice: "₹162",
      image: "assets/images/item-milo-tres-leches.jpg",
      quote: "Slow-soaked malt milk sponge drenched in Milo cream and rich cocoa dust.",
      desc: "Ultra-moist Mexican tres leches sponge soaked in creamy evaporated and condensed milk infused with malt chocolate Milo, topped with velvet cream and heavy Milo dusting.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Malt (Barley)"],
      storage: "Serve ice-cold directly from refrigerator.",
      highlight: "Comfort Classic"
    },
    {
      id: "dessert-swiss-roll-chocolate",
      name: "Swiss Roll Chocolate",
      category: "everyday",
      subCategory: "swiss-rolls",
      portion: "1 pc",
      weight: "120g Roll Cut",
      basePrice: 120,
      price: "₹120",
      discountedPrice: "₹108",
      image: "assets/images/item-swiss-roll-chocolate.jpg",
      quote: "Soft dark cocoa roll with a spiral swirl of silky vanilla Chantilly cream.",
      desc: "Tender dark chocolate chiffon cake tightly rolled around fresh whipped vanilla cream, glazed with dark chocolate ganache lines and cocoa crisp nibs.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep chilled. Consume within 48 hours.",
      highlight: "Teatime Favorite"
    },
    {
      id: "dessert-swiss-roll-strawberry",
      name: "Swiss Roll Strawberry",
      category: "everyday",
      subCategory: "swiss-rolls",
      portion: "1 pc",
      weight: "120g Roll Cut",
      basePrice: 120,
      price: "₹120",
      discountedPrice: "₹108",
      image: "assets/images/item-swiss-roll-strawberry.jpg",
      quote: "Polka-dot pink strawberry roll with fresh whipped berry Chantilly cream.",
      desc: "Delicate pink sponge patterned with natural strawberry puree, rolled with whipped strawberry cream and topped with fresh sliced strawberries and glaze.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep refrigerated at 4°C to 8°C.",
      highlight: "Feminine Classic"
    },
    {
      id: "dessert-lava-cake",
      name: "Molten Chocolate Lava Cake",
      category: "everyday",
      subCategory: "warm-bakes",
      portion: "1 nos",
      weight: "110g Individual Cake",
      basePrice: 70,
      price: "₹70",
      discountedPrice: "₹63",
      image: "assets/images/item-lava-cake.jpg",
      quote: "Warm chocolate bundt cake with an oozing molten Belgian chocolate ganache river.",
      desc: "Warm for 15 seconds in the microwave to release an irresistible, warm, flowing center of liquid dark chocolate ganache. Pure heaven for chocolate lovers.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Refrigerate. Microwave for 15 to 20 seconds before serving warm.",
      highlight: "Top Value"
    },
    {
      id: "dessert-london-caramel",
      name: "London Caramel Gateau",
      category: "everyday",
      subCategory: "pastry",
      portion: "1 pc",
      weight: "150g Gateau Slice",
      basePrice: 220,
      price: "₹220",
      discountedPrice: "₹198",
      image: "assets/images/item-london-caramel.jpg",
      quote: "Buttery sablé layers, rich dulce de leche caramel, and glossy mirror ganache.",
      desc: "Luxurious London-style layered caramel gateau with crisp French butter sablé, slow-cooked dulce de leche, and mirror-finish Valrhona dark chocolate glaze with chocolate pearls.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Keep refrigerated. Rest 10 mins before enjoying.",
      highlight: "Luxury Caramel"
    },
    {
      id: "dessert-brownie-tub-mini",
      name: "Brownie Tub Mini",
      category: "everyday",
      subCategory: "tubs",
      portion: "1 nos",
      weight: "180g Mini Tub",
      basePrice: 220,
      price: "₹220",
      discountedPrice: "₹198",
      image: "assets/images/item-brownie-tub-mini.jpg",
      quote: "Bite-sized fudgy dark brownie cubes smothered in rich chocolate fudge sauce.",
      desc: "Heaped tub of moist, fudgy, crackly-crust dark chocolate brownie bites drenched in warm Belgian fudge sauce and sprinkled with dark chocolate chips.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Enjoy at room temperature or warm slightly for molten fudge bliss.",
      highlight: "Chocoholic"
    },
    {
      id: "dessert-brownie-tub-big",
      name: "Large Sharing Brownie Tub",
      category: "everyday",
      subCategory: "tubs",
      portion: "1 nos",
      weight: "450g Sharing Tub",
      basePrice: 550,
      price: "₹550",
      discountedPrice: "₹495",
      image: "assets/images/item-brownie-tub-big.jpg",
      quote: "Abundant sharing tub of fudgy brownies, roasted nuts, and chocolate ganache.",
      desc: "The ultimate party dessert tub loaded with over 450g of rich dark chocolate fudge brownies, toasted walnuts and hazelnuts, and double chocolate drizzle.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy", "Tree Nuts (Walnut, Hazelnut)"],
      storage: "Keep sealed at room temperature or refrigerated.",
      highlight: "Party Size"
    },
    {
      id: "dessert-cupcakes",
      name: "Dark Chocolate Fudge Cupcake",
      category: "everyday",
      subCategory: "cupcakes",
      portion: "1 pc",
      weight: "90g Cupcake",
      basePrice: 65,
      price: "₹65",
      discountedPrice: "₹58",
      image: "assets/images/item-cupcake.jpg",
      quote: "Velvety cocoa sponge crowned with a sky-high swirl of chocolate fudge buttercream.",
      desc: "Classic dark cocoa cupcake in fluted paper casing, piped with an indulgent tower of whipped chocolate buttercream and delicate chocolate vermicelli.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Soy"],
      storage: "Store at cool room temperature. Best fresh.",
      highlight: "Everyday Sweet"
    },
    {
      id: "dessert-nutella-cookies",
      name: "Gourmet Nutella Cookie",
      category: "everyday",
      subCategory: "cookies",
      portion: "1 nos",
      weight: "110g Giant Cookie",
      basePrice: 99,
      price: "₹99",
      discountedPrice: "₹89",
      image: "assets/images/item-nutella-cookie.jpg",
      quote: "Chunky Levain-style artisan cookie with roasted hazelnuts and molten Nutella core.",
      desc: "Thick, chewy, golden-brown cookie loaded with chocolate chips and roasted hazelnuts, baked with a gooey heart of pure Nutella that oozes when broken open.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Tree Nuts (Hazelnut)", "Soy"],
      storage: "Warm in oven or microwave for 10 seconds for gooey molten center.",
      highlight: "Staff Pick"
    },
    {
      id: "dessert-tiramisu",
      name: "Classic Italian Tiramisu Tub",
      category: "everyday",
      subCategory: "tubs",
      portion: "1 nos",
      weight: "200g Tub",
      basePrice: 250,
      price: "₹250",
      discountedPrice: "₹225",
      image: "assets/images/item-tiramisu-tub.jpg",
      quote: "Espresso-soaked savoiardi ladyfingers, whipped mascarpone cream, and Dutch cocoa.",
      desc: "Authentic eggless Venetian recipe crafted with freshly pulled espresso-soaked biscuits, fluffy Italian mascarpone cream, and a rich velvet blanket of dark cocoa powder.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Coffee"],
      storage: "Keep chilled at 4°C. Serve cold.",
      highlight: "Italian Classic"
    },
    {
      id: "dessert-cake-pops",
      name: "Vanilla Cake Pops Duo",
      category: "everyday",
      subCategory: "more",
      portion: "1 pc",
      weight: "Duo Set (80g)",
      basePrice: 50,
      price: "₹50",
      discountedPrice: "₹45",
      image: "assets/images/item-cake-pops-vanilla.jpg",
      quote: "Festive duo of pink and white glazed vanilla cake pops tied with satin ribbon.",
      desc: "Two artisanal spherical vanilla sponge cake pops coated in glossy pastel raspberry and white chocolate candy shells with sprinkles, hand-tied with a lovely satin ribbon.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      storage: "Keep chilled in cool dry place.",
      highlight: "Kids & Gifting"
    }
  ],

  // 2026 Christmas & New Year Corporate & Festive Hampers
  festiveHampers: [
    {
      id: "hamper-plum-cake-tin",
      title: "Traditional Christmas Plum Cake (Vintage Tin)",
      subtitle: "Aged Spiced Fruit & Nut Plum Cake",
      category: "festive",
      weight: "500g / 1.0kg",
      price: "₹650",
      basePrice: 650,
      image: "assets/images/love-letter-swirls.jpg",
      quote: "Macerated spiced fruit, roasted cashews, candied citrus, and warm holiday aroma.",
      desc: "Authentic holiday recipe loaded with black currants, raisins, candied peels, and warming winter spices. Presented in a collectible matte gold tin with holiday ribbon.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Tree Nuts"],
      moq: "1 Box (Retail) / 10 Boxes (Corporate)",
      highlight: "Christmas Classic"
    },
    {
      id: "hamper-executive-corporate",
      title: "Corporate Executive Celebration Hamper",
      subtitle: "Grand Office & Client Festive Box",
      category: "festive",
      weight: "Curated 6-Item Luxury Box",
      price: "₹1,450",
      basePrice: 1450,
      image: "assets/images/tier-mini-couture.jpg",
      quote: "The definitive corporate holiday gifting hamper designed for Chennai's premier teams.",
      desc: "Includes 1 Rich Plum Cake (350g), 2 Fudgy Belgian Chocolate Brownies, 4 Savory Herb Puff Crisps, 1 Artisanal Spiced Hot Chocolate Jar, and custom corporate greeting cards.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)", "Tree Nuts"],
      moq: "Minimum 10 Boxes for Corporate Discount",
      highlight: "B2B Bestseller"
    },
    {
      id: "hamper-mini-couture-trunk",
      title: "Miniature Couture Luxe Gifting Set",
      subtitle: "Four Individual Designer Cakes",
      category: "festive",
      weight: "Box of 4 • 600g",
      price: "₹1,200",
      basePrice: 1200,
      image: "assets/images/mini-couture-collection.jpg",
      quote: "Bespoke miniature haute pâtisserie presented in crystal display cases.",
      desc: "Four miniature couture cakes (Pink Ballgown, Ivory Candle Bliss, Rose Rosette, and Noir Star Petite) presented in clear individual display capsules with satin ribbon bows.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      moq: "1 Box (Retail) / 5 Boxes (Corporate)",
      highlight: "Signature Luxury"
    },
    {
      id: "hamper-office-party-platter",
      title: "Office Celebration Savory & Sweet Platter",
      subtitle: "Party Snack Platter (Serves 15 to 20)",
      category: "festive",
      weight: "Party Box (1.8kg)",
      price: "₹2,200",
      basePrice: 2200,
      image: "assets/images/atelier-kitchen-craft.jpg",
      quote: "Flaky artisanal puffs and tea cake slices for office year-end parties.",
      desc: "Generous party sharing box containing 15 flaky herb & paneer savory puffs, 10 Belgian brownie squares, and 10 sliced lemon tea cake bites. Zero mess, ready to serve.",
      isEggless: true,
      allergens: ["Wheat (Gluten)", "Dairy (Milk)"],
      moq: "Pre-order 24h in advance",
      highlight: "Office Party Essential"
    }
  ],

  // Structured Consumer Trust FAQ Accordion (Theobroma best practice)
  faqs: [
    {
      question: "Are all creations at Your Huckleberry 100% vegetarian / eggless?",
      answer: "Yes, absolutely. Every creation at Your Huckleberry is handcrafted with a 100% pure eggless vegetarian recipe. We use premium French dairy, high-fat cultured butter, and Belgian couverture chocolate to ensure our sponge retains supreme moisture, velvety crumb, and rich mouthfeel without ever using egg."
    },
    {
      question: "How far in advance should I place my cake order?",
      answer: "For our Mini Couture boxes and signature slices, same-day and next-day pickup or dispatch are often available based on daily kitchen batches. For custom celebration tiers (Single Tier Classic and Two-Tier Grand Milestone), we recommend locking your slot 24 to 48 hours in advance to allow our pastry chefs ample time for delicate Lambeth piping and stabilization."
    },
    {
      question: "How should I store and serve my cake in Chennai's climate?",
      answer: "Chennai's tropical climate requires care with high-grade buttercream and ganache. Keep your cake refrigerated at 4°C to 8°C immediately upon arrival. For the finest flavor bloom and silky texture, remove the cake from the refrigerator approximately 15 to 20 minutes before cutting and serving."
    },
    {
      question: "What delivery options and service areas are available across Chennai?",
      answer: "We offer direct temperature-controlled doorstep dispatches across Nungambakkam, Thousand Lights, Alwarpet, T. Nagar, Gopalapuram, Kilpauk, Anna Nagar, Adyar, Besant Nagar, ECR, and OMR. You are also welcome to schedule complimentary direct pickup at our Shafee Mohammed Road atelier."
    },
    {
      question: "How does Direct UPI payment work for menu orders vs custom wedding cakes?",
      answer: "Online menu treats, Signature Cakes, festive hampers, ₹39 Trial treats, and 7 PM Surplus boxes confirm directly via full UPI checkout with zero gateway fees. Custom wedding and multi-tier centerpieces planned on Chef Ridha's call lock your oven slot with a 50% UPI advance."
    },
    {
      question: "Can I customize the color palette, piped plaque inscription, or dietary needs?",
      answer: "Yes! Book a quick 10-minute voice call with Chef Ridha on our Custom & Wedding Cakes page and attach up to 3 inspiration photos. Chef Ridha will personally finalize custom pastel tint matching, ribbon colors, inscriptions, or special allergen notes."
    }
  ],

  // The 5-Stage Business & Cloud Kitchen Creation Pipeline
  pipelineStages: [
    {
      step: "01",
      name: "Bespoke Consultation & Architecture Curation",
      tagline: "Portion Precision & Sketches",
      desc: "Select scale from Mini Couture Quad (600g) to Three-Tier Grand Cake (4.5kg). Sketch review and Pantone tint matching.",
      detail: "Eliminates portion ambiguity. Every scale is calibrated for intimate celebrations or 45-guest royal gatherings.",
      image: "assets/images/pipeline-step1-consult.jpg",
      icon: "01"
    },
    {
      step: "02",
      name: "Flavour & Pure Veg Eggless Haute Baking",
      tagline: "Ingredient Provenance",
      desc: "100% Eggless Genois sponge crafted with Belgian Callebaut, Madagascar vanilla beans, and French cultured butter.",
      detail: "Clean-label ingredients. Strictly zero gelatine, zero egg wash, and zero artificial stabilizers.",
      image: "assets/images/caramel-chocolate-slice.jpg",
      icon: "02"
    },
    {
      step: "03",
      name: "Atelier Lambeth Hand-Piping & Pearls",
      tagline: "Artisanal Haute Pâtisserie",
      desc: "Intricate Victorian Lambeth swags, heirloom luster pearls, and hand-piped plaque calligraphy.",
      detail: "Unrushed piping precision executed by specialized pastry chefs in our Nungambakkam kitchen.",
      image: "assets/images/atelier-kitchen-craft.jpg",
      icon: "03"
    },
    {
      step: "04",
      name: "Direct UPI QR & Slot Reservation",
      tagline: "Real-Time Slot Lock",
      desc: "Instant booking slip generated for direct WhatsApp kitchen verification with token #HK-XXXX and instant UPI QR scan.",
      detail: "Guarantees dedicated oven time and scratch baking on your celebration morning. UPI ID: eoteatop@okicici",
      image: "assets/payment-qr.jpg",
      icon: "04"
    },
    {
      step: "05",
      name: "Cold-Chain Dispatch & Thermal Transit",
      tagline: "Zero-Melt Delivery",
      desc: "Specialized temperature-controlled delivery across Chennai or complimentary atelier pickup.",
      detail: "Delivered in reinforced display cases with satin silk ribbons, ready to centerpiece your event.",
      image: "assets/images/tier-mini-couture.jpg",
      icon: "05"
    }
  ],

  // Official Signature Cake Collection (38 Flavours from Huckleberry_Menu.pdf — Prices per kg)
  signatureCakeCategories: [
    { id: "classics", label: "Classics", heading: "The Classics", subtitle: "Timeless caramel, white chocolate, tiramisu & rich ganache favourites." },
    { id: "cheesecakes", label: "Cheesecakes", heading: "Cheesecakes", subtitle: "Velvety baked & Basque cheesecakes crafted fresh per kg." },
    { id: "signatures", label: "Signatures", heading: "The Signature Collection", subtitle: "Huckleberry Chennai's bestselling house-crafted cake creations." },
    { id: "specialities", label: "Specialities", heading: "Signature Specialities", subtitle: "Belgian couverture, French Opera, Persian rose & ceremonial matcha." },
    { id: "reserve", label: "Reserve", heading: "The Huckleberry Reserve", subtitle: "Rare tropical, praline crunch, cloud cakes & Ferrero Rocher luxe editions." }
  ],

  signatureCakeCollection: [
    // 1. The Classics (7)
    { id: "sig-golden-caramel-white-choc", category: "classics", name: "Golden Caramel White Chocolate", pricePerKg: 1590, desc: "Mellow white chocolate with a warm, golden caramel finish.", image: "assets/images/menu/golden-caramel-white-chocolate.jpg" },
    { id: "sig-sea-salt-caramel-bliss", category: "classics", name: "Sea Salt Caramel Bliss", pricePerKg: 1590, desc: "Buttery caramel with a touch of sea salt to balance the sweetness.", image: "assets/images/menu/sea-salt-caramel-bliss.jpg" },
    { id: "sig-berry-kissed-blueberry", category: "classics", name: "Berry Kissed White Chocolate (Blueberry)", pricePerKg: 1690, desc: "Bright blueberry and creamy white chocolate in a sweet-tart pairing.", image: "assets/images/menu/berry-kissed-blueberry.jpg" },
    { id: "sig-berry-kissed-strawberry", category: "classics", name: "Berry Kissed White Chocolate (Strawberry)", pricePerKg: 1790, desc: "Strawberry brings a fruity brightness to mellow white chocolate.", image: "assets/images/menu/berry-kissed-strawberry.jpg" },
    { id: "sig-classic-chocolate-tiramisu", category: "classics", name: "Classic Chocolate Tiramisu", pricePerKg: 1790, desc: "A chocolate-led take on tiramisu with a cocoa finish.", image: "assets/images/menu/classic-chocolate-tiramisu.jpg" },
    { id: "sig-silky-chocolate-ganache", category: "classics", name: "Silky Chocolate Ganache", pricePerKg: 1790, desc: "Deep chocolate flavour rounded out by a smooth, silky ganache.", image: "assets/images/menu/silky-chocolate-ganache.jpg" },
    { id: "sig-espresso-dark-choc", category: "classics", name: "Espresso Dark Chocolate Decadence", pricePerKg: 1890, desc: "Bold dark chocolate with the roasty edge of espresso.", image: "assets/images/menu/espresso-dark-chocolate-decadence.jpg" },

    // 2. Cheesecakes (3)
    { id: "sig-sicilian-lemon-cheesecake", category: "cheesecakes", name: "Sicilian Lemon Cheesecake", pricePerKg: 1890, desc: "Creamy cheesecake with a bright, tangy lemon finish.", image: "assets/images/menu/sicilian-lemon-cheesecake.jpg" },
    { id: "sig-blueberry-cheesecake", category: "cheesecakes", name: "Blueberry Cheesecake", pricePerKg: 1990, desc: "Creamy cheesecake with the sweet-tart brightness of blueberry.", image: "assets/images/menu/blueberry-cheesecake.jpg" },
    { id: "sig-san-sebastian-basque", category: "cheesecakes", name: "San Sebastián Burnt Basque Cheesecake", pricePerKg: 1990, desc: "A deeply browned top gives way to a soft, creamy centre.", image: "assets/images/menu/san-sebastian-burnt-basque.jpg" },

    // 3. The Signature Collection (10)
    { id: "sig-triple-choc-temptation", category: "signatures", name: "Triple Chocolate Temptation", pricePerKg: 1990, desc: "Dark, milk and white chocolate in one cake, from bold cocoa to mellow sweetness.", image: "assets/images/menu/triple-chocolate-temptation.jpg" },
    { id: "sig-brown-butter-vanilla", category: "signatures", name: "Brown Butter Vanilla Bean", pricePerKg: 1990, desc: "Toasty brown butter and fragrant vanilla bean make for a warm, nutty-tasting cake.", image: "assets/images/menu/brown-butter-vanilla-bean.jpg" },
    { id: "sig-vanilla-dulce-de-leche", category: "signatures", name: "Vanilla Dulce de Leche Dream", pricePerKg: 1990, desc: "Soft vanilla flavour paired with the rich, milk-caramel notes of dulce de leche.", image: "assets/images/menu/vanilla-dulce-de-leche-dream.jpg" },
    { id: "sig-milo-malted-choc", category: "signatures", name: "Milo Malted Chocolate Cake", pricePerKg: 1990, desc: "Milo-style cocoa and malt bring a familiar, malty sweetness.", image: "assets/images/menu/milo-malted-chocolate.jpg" },
    { id: "sig-london-caramel", category: "signatures", name: "London Caramel Cake", pricePerKg: 2090, desc: "A caramel-forward Huckleberry signature with a rounded, buttery finish.", image: "assets/images/menu/london-caramel-cake.jpg" },
    { id: "sig-mango-white-choc", category: "signatures", name: "Mango White Chocolate", pricePerKg: 2090, desc: "Sunny mango meets the mellow sweetness of white chocolate.", image: "assets/images/menu/mango-white-chocolate.jpg" },
    { id: "sig-nutella-noir", category: "signatures", name: "Nutella Noir Indulgence", pricePerKg: 2090, desc: "Chocolate and hazelnut come together in a rich, Nutella-forward cake.", image: "assets/images/menu/nutella-noir-indulgence.jpg" },
    { id: "sig-velvet-choc-truffle", category: "signatures", name: "Velvet Chocolate Truffle", pricePerKg: 2090, desc: "A chocolate truffle cake with a deep cocoa flavour and a velvety finish.", image: "assets/images/menu/velvet-chocolate-truffle.jpg" },
    { id: "sig-lotus-vanilla-biscoff", category: "signatures", name: "Lotus Vanilla Biscoff Dream", pricePerKg: 2090, desc: "Soft vanilla balanced by the spiced caramel notes of Lotus Biscoff.", image: "assets/images/menu/lotus-vanilla-biscoff-dream.jpg" },
    { id: "sig-lemon-blueberry-white-choc", category: "signatures", name: "Lemon Blueberry White Chocolate", pricePerKg: 2090, desc: "Tangy lemon and blueberry mellowed by creamy white chocolate.", image: "assets/images/menu/lemon-blueberry-white-chocolate.jpg" },

    // 4. Signature Specialities (7)
    { id: "sig-hazelnut-praline-crunch", category: "specialities", name: "Hazelnut Praline Crunch", pricePerKg: 2290, desc: "Toasted hazelnut flavour with a crisp praline bite.", image: "assets/images/menu/hazelnut-praline-crunch.jpg" },
    { id: "sig-belgian-choc-caramel-royale", category: "specialities", name: "Belgian Chocolate Caramel Royale", pricePerKg: 2390, desc: "Rich Belgian chocolate with a buttery caramel finish.", image: "assets/images/menu/belgian-chocolate-caramel-royale.jpg" },
    { id: "sig-pure-belgian-choc", category: "specialities", name: "Pure Belgian Chocolate", pricePerKg: 2390, desc: "A cocoa-forward cake centred on the flavour of Belgian chocolate.", image: "assets/images/menu/pure-belgian-chocolate.jpg" },
    { id: "sig-french-opera-cake", category: "specialities", name: "French Opera Cake", pricePerKg: 2390, desc: "A French patisserie classic with thin chocolate and coffee layers.", image: "assets/images/menu/french-opera-cake.jpg" },
    { id: "sig-rose-pistachio-bloom", category: "specialities", name: "Rose & Pistachio Bloom", pricePerKg: 2390, desc: "Fragrant rose and the earthy, nutty flavour of pistachio.", image: "assets/images/menu/rose-pistachio-bloom.jpg" },
    { id: "sig-strawberry-choc-affair", category: "specialities", name: "Strawberry Chocolate Affair", pricePerKg: 2390, desc: "Bright strawberry and deep chocolate in a fruit-and-cocoa pairing.", image: "assets/images/menu/strawberry-chocolate-affair.jpg" },
    { id: "sig-white-choc-matcha", category: "specialities", name: "White Chocolate Matcha Serenity", pricePerKg: 2390, desc: "Earthy green matcha softened by the sweetness of white chocolate.", image: "assets/images/menu/white-chocolate-matcha-serenity.jpg" },

    // 5. The Huckleberry Reserve (11)
    { id: "sig-southern-hummingbird", category: "reserve", name: "Southern Hummingbird Cake", pricePerKg: 2090, desc: "A Southern-style cake with warm spice and a soft, fruity crumb.", image: "assets/images/menu/southern-hummingbird-cake.jpg" },
    { id: "sig-lychee-cloud", category: "reserve", name: "Lychee Cloud Cake", pricePerKg: 2090, desc: "Light, airy and delicately flavoured with floral lychee.", image: "assets/images/menu/lychee-cloud-cake.jpg" },
    { id: "sig-mango-melt", category: "reserve", name: "Mango Melt", pricePerKg: 2090, desc: "A soft mango-forward cake with a ripe, tropical finish.", image: "assets/images/menu/mango-melt.jpg" },
    { id: "sig-coconut-pandan", category: "reserve", name: "Coconut Pandan Cake", pricePerKg: 2090, desc: "Fragrant pandan and mellow coconut in a tropical pairing.", image: "assets/images/menu/coconut-pandan-cake.jpg" },
    { id: "sig-pecan-praline-delight", category: "reserve", name: "Pecan Praline Delight", pricePerKg: 2290, desc: "Toasty pecan flavour with a sweet, crunchy praline finish.", image: "assets/images/menu/pecan-praline-delight.jpg" },
    { id: "sig-dutch-caramel-crunch", category: "reserve", name: "Dutch Caramel Crunch", pricePerKg: 2290, desc: "Deep caramel flavour with a satisfying crunch.", image: "assets/images/menu/dutch-caramel-crunch.jpg" },
    { id: "sig-raspberry-white-choc-romance", category: "reserve", name: "Raspberry White Chocolate Romance", pricePerKg: 2290, desc: "Tangy raspberry paired with creamy white chocolate.", image: "assets/images/menu/raspberry-white-chocolate-romance.jpg" },
    { id: "sig-lotus-biscoff-indulgence", category: "reserve", name: "Lotus Biscoff Indulgence", pricePerKg: 2290, desc: "A Biscoff-forward cake with the spiced caramel flavour of Lotus biscuits.", image: "assets/images/menu/lotus-biscoff-indulgence.jpg" },
    { id: "sig-fresh-strawberry-shortcake", category: "reserve", name: "Fresh Strawberry Shortcake", pricePerKg: 2290, desc: "Fresh strawberries and soft cream in a light shortcake.", image: "assets/images/menu/fresh-strawberry-shortcake.jpg" },
    { id: "sig-ferrero-rocher-luxe", category: "reserve", name: "Ferrero Rocher Luxe", pricePerKg: 2390, desc: "A Ferrero Rocher-inspired pairing of chocolate, hazelnut and crunch.", image: "assets/images/menu/ferrero-rocher-luxe.jpg" },
    { id: "sig-cloud-cake-duo", category: "reserve", name: "Cloud Cake (Strawberry or Chocolate)", pricePerKg: 2390, desc: "An airy cake with a soft cream finish, available in strawberry or chocolate.", image: "assets/images/menu/cloud-cake-strawberry-chocolate.jpg" }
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
      image: "assets/images/menu/christmas-fruit-mixing.jpg",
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
      image: "assets/images/menu/christmas-plum-cake-corporate.jpg",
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HUCKLEBERRY_DATA;
}
