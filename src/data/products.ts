import type { Product } from "@/lib/types";

// Prototype demonstration listings — sellers and prices are fictional.
export const products: Product[] = [
  // Nakhla Home Bakery
  { id: "pr-luqaimat", businessId: "b-nakhla", name: "Saffron luqaimat box (24 pcs)", category: "Homemade food", price: 35, unit: "box", image: "/images/luqaimat.jpg", description: "Crisp golden dumplings fried to order, finished with date syrup and toasted sesame. Saffron and cardamom in the batter.", availability: "In stock", tags: ["sweets", "dates", "sharing"], leadTime: "Same day if ordered before 2pm", featured: true, views: 842, saves: 96 },
  { id: "pr-maamoul", businessId: "b-nakhla", name: "Date maamoul tin", category: "Homemade food", price: 48, unit: "tin of 20", image: "/images/maamoul.jpg", description: "Semolina shortbread filled with Liwa khalas date paste and a hint of orange blossom.", availability: "In stock", tags: ["dates", "gifts", "sweets"], views: 511, saves: 64 },
  { id: "pr-cake", businessId: "b-nakhla", name: "Cardamom & saffron cake", category: "Homemade food", price: 85, unit: "9-inch cake", image: "/images/cake.jpg", description: "Soft sponge soaked in saffron milk, topped with pistachio. Serves 10–12.", availability: "Pre-order", tags: ["celebration", "sweets"], leadTime: "48 hours notice", views: 377, saves: 41 },
  { id: "pr-khameer", businessId: "b-nakhla", name: "Khameer bread (6)", category: "Traditional food", price: 22, unit: "pack of 6", image: "/images/bread.jpg", description: "Pillowy Emirati breakfast bread with fennel and a whisper of date syrup.", availability: "Limited", tags: ["breakfast", "bread"], leadTime: "Fresh each morning", views: 298, saves: 22 },

  // Qahwat Al Dhafra
  { id: "pr-kahwa", businessId: "b-qahwa", name: "Liwa blend Emirati coffee", category: "Coffee & beverages", price: 55, unit: "250 g", image: "/images/coffeebeans.jpg", description: "Light-roasted beans pre-blended with green cardamom and saffron. Brew in a dallah or pour-over.", availability: "In stock", tags: ["coffee", "hospitality", "gifts"], featured: true, views: 1204, saves: 158 },
  { id: "pr-karak", businessId: "b-qahwa", name: "Karak spice mix", category: "Coffee & beverages", price: 28, unit: "150 g", image: "/images/karak.jpg", description: "Our house blend of cardamom, ginger, clove and saffron for proper roadside-style karak.", availability: "In stock", tags: ["tea", "spices"], views: 690, saves: 77 },
  { id: "pr-dallah", businessId: "b-qahwa", name: "Event dallah station (hire)", category: "Event rentals", price: 450, unit: "per evening", image: "/images/dallah.jpg", description: "Two brass dallahs, a host pouring for up to 150 guests, dates and finjan cups. Available for community events.", availability: "Limited", tags: ["events", "hospitality"], leadTime: "Book 1 week ahead", views: 233, saves: 31 },

  // Al Wadi Family Farm
  { id: "pr-dates", businessId: "b-wadi", name: "Khalas dates, farm-fresh", category: "Farm & fresh produce", price: 40, unit: "1 kg", image: "/images/dates.jpg", description: "This season's khalas, hand-sorted. Caramel-sweet with a soft bite.", availability: "In stock", tags: ["dates", "produce", "gifts"], featured: true, views: 1530, saves: 211 },
  { id: "pr-tomatoes", businessId: "b-wadi", name: "Greenhouse tomatoes", category: "Farm & fresh produce", price: 12, unit: "1 kg", image: "/images/tomatoes.jpg", description: "Picked the morning of delivery. Winter season only.", availability: "Seasonal", tags: ["produce", "vegetables"], views: 402, saves: 28 },
  { id: "pr-cucumbers", businessId: "b-wadi", name: "Baby cucumbers", category: "Farm & fresh produce", price: 10, unit: "1 kg", image: "/images/cucumbers.jpg", description: "Crunchy, thin-skinned and grown without pesticides.", availability: "Seasonal", tags: ["produce", "vegetables"], views: 251, saves: 14 },
  { id: "pr-eggs", businessId: "b-wadi", name: "Free-range eggs (30)", category: "Farm & fresh produce", price: 32, unit: "tray of 30", image: "/images/eggs.jpg", description: "From hens that roam under the palms. Deep orange yolks.", availability: "Limited", tags: ["produce", "breakfast"], views: 388, saves: 40 },
  { id: "pr-box", businessId: "b-wadi", name: "Weekly farm box", category: "Farm & fresh produce", price: 95, unit: "box", image: "/images/popup.jpg", description: "Seasonal vegetables, herbs, a dozen eggs and 500 g of dates. Delivered Saturdays.", availability: "In stock", tags: ["produce", "subscription"], views: 610, saves: 88 },

  // Sadu & Sand
  { id: "pr-sadu-cushion", businessId: "b-sadu", name: "Sadu cushion cover", category: "Handmade crafts", price: 180, unit: "45 × 45 cm", image: "/images/sadu.jpg", description: "Hand-woven on a ground loom in the classic Sadu pattern, in terracotta, cream and black wool.", availability: "Limited", tags: ["crafts", "heritage", "home"], leadTime: "Ships in 3 days", featured: true, views: 720, saves: 134 },
  { id: "pr-basket", businessId: "b-sadu", name: "Khoos palm-frond basket", category: "Handmade crafts", price: 95, unit: "medium", image: "/images/basket.jpg", description: "Coiled palm-leaf basket dyed with natural pigments. Perfect for dates or bread.", availability: "In stock", tags: ["crafts", "heritage", "gifts"], views: 455, saves: 62 },
  { id: "pr-workshop", businessId: "b-sadu", name: "Beginner Sadu weaving circle", category: "Local products", price: 120, unit: "per person", image: "/images/crafts.jpg", description: "A 3-hour circle in Ghayathi: learn the basics, take home your first band. Materials included.", availability: "Limited", tags: ["workshop", "heritage"], leadTime: "Next circle: Saturdays", views: 318, saves: 57 },

  // Bait Al Jadda
  { id: "pr-dibs", businessId: "b-bait", name: "Date syrup (dibs)", category: "Traditional food", price: 30, unit: "500 ml", image: "/images/datesyrup.jpg", description: "Slow-reduced from Liwa dates, nothing added. For luqaimat, porridge or coffee.", availability: "In stock", tags: ["dates", "pantry"], views: 344, saves: 39 },
  { id: "pr-regag", businessId: "b-bait", name: "Regag bread platter", category: "Traditional food", price: 45, unit: "platter for 6", image: "/images/bread.jpg", description: "Paper-thin regag with egg and cheese or sweet date fillings, made in front of you at events.", availability: "Pre-order", tags: ["catering", "breakfast"], leadTime: "24 hours notice", views: 276, saves: 33 },
  { id: "pr-spice", businessId: "b-bait", name: "Bezar spice blend", category: "Traditional food", price: 25, unit: "200 g", image: "/images/saffron.jpg", description: "The family's Emirati bezar — cumin, coriander, fennel, cinnamon, dried lime — ground weekly.", availability: "In stock", tags: ["spices", "pantry"], views: 198, saves: 18 },

  // Nahla Sidr Honey
  { id: "pr-sidr", businessId: "b-nahla", name: "Raw sidr honey", category: "Local products", price: 160, unit: "500 g", image: "/images/honey.jpg", description: "Harvested from sidr trees near Liwa in October. Thick, dark and floral.", availability: "Limited", tags: ["honey", "gifts"], featured: true, views: 980, saves: 172 },
  { id: "pr-samr", businessId: "b-nahla", name: "Samr honey", category: "Local products", price: 120, unit: "500 g", image: "/images/honey.jpg", description: "Spring harvest from samr (acacia) blossom. Robust and slightly smoky.", availability: "In stock", tags: ["honey"], views: 412, saves: 45 },

  // Bukhoor Al Dar
  { id: "pr-bakhoor", businessId: "b-dar", name: "House bakhoor blend", category: "Gifts & speciality", price: 75, unit: "100 g", image: "/images/incense.jpg", description: "Agarwood chips soaked in rose, musk and sandalwood oils. Warm and long-lasting.", availability: "In stock", tags: ["fragrance", "gifts"], views: 534, saves: 70 },
  { id: "pr-attar", businessId: "b-dar", name: "Oud attar trio", category: "Gifts & speciality", price: 140, unit: "3 × 6 ml", image: "/images/perfume.jpg", description: "Three alcohol-free oils: Dhafra Night, Palm Shade, Saffron Rose.", availability: "In stock", tags: ["fragrance", "gifts"], views: 601, saves: 81 },
  { id: "pr-talli", businessId: "b-dar", name: "Talli-trimmed scarf", category: "Clothing & accessories", price: 210, unit: "one size", image: "/images/embroidery.jpg", description: "Lightweight cotton scarf edged with hand-braided talli in gold and terracotta thread.", availability: "Limited", tags: ["clothing", "heritage", "gifts"], views: 287, saves: 49 },

  // Sahra Gear
  { id: "pr-telescope", businessId: "b-sahra", name: "Telescope hire (8-inch Dobsonian)", category: "Event rentals", price: 150, unit: "per night", image: "/images/milkyway.jpg", description: "Easy-to-use telescope with a quick guide to the winter sky. Delivered and collected.", availability: "In stock", tags: ["astronomy", "events"], views: 366, saves: 52 },
  { id: "pr-majlis", businessId: "b-sahra", name: "Majlis seating set (20 guests)", category: "Event rentals", price: 600, unit: "per day", image: "/images/camping.jpg", description: "Floor cushions, carpets and low tables for 20, with setup and pack-down.", availability: "In stock", tags: ["events", "seating"], views: 214, saves: 23 },
  { id: "pr-lights", businessId: "b-sahra", name: "Festoon lighting kit", category: "Event rentals", price: 220, unit: "per evening", image: "/images/nightmarket.jpg", description: "50 m of warm-white festoon lights with a silent generator.", availability: "In stock", tags: ["events", "lighting"], views: 188, saves: 19 },

  // Liwa Camel Dairy
  { id: "pr-camelmilk", businessId: "b-liwadairy", name: "Fresh camel milk", category: "Farm & fresh produce", price: 18, unit: "1 litre", image: "/images/camelmilk.jpg", description: "Pasteurised the same morning. Slightly salty, naturally rich.", availability: "In stock", tags: ["dairy", "produce"], views: 455, saves: 38 },

  // Noor Print
  { id: "pr-banner", businessId: "b-noor", name: "Community event banner", category: "Event rentals", price: 120, unit: "2 × 1 m", image: "/images/exhibition.jpg", description: "Weatherproof printed banner with eyelets. Youth organiser discount applied at quote.", availability: "In stock", tags: ["print", "events"], views: 142, saves: 11 },
];

export const productById = (id: string) => products.find((p) => p.id === id);
