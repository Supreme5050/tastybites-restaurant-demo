export const restaurantConfig = {
  name: "Wakeez Cuisine",
  tagline: "Enjoy the Best Meals",
  description:
    "Wakeez Cuisine brings together satisfying Nigerian favourites with a simple, convenient ordering experience.",
  phoneDisplay: "0706 375 0200",
  phoneTel: "+2347063750200",
  whatsappNumber: "2347063750200",
  email: "",
  address: "",

  currency: "NGN",
  locale: "en-NG",

  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFee: 1500,
  minimumOrder: 0,

  openingHours: [
    "Opening hours available on WhatsApp",
  ],

  hero: {
    eyebrow: "WELCOME TO WAKEEZ CUISINE",
    title: "Enjoy the best meals,",
    highlightedTitle: "made for your cravings.",
    subtitle:
      "Choose your favourite meal, select your portion, and order directly on WhatsApp or pay securely online.",
  },
} as const;

export type RestaurantConfig = typeof restaurantConfig;
