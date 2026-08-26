export type PortionOption = {
  label: string;
  price: number;
};

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  portions: PortionOption[];
  featured?: boolean;
  soldOut?: boolean;
};

export const menuCategories = [
  "All",
  "Rice Dishes",
  "Swallow",
  "Soups",
  "Protein",
  "Sides",
  "Drinks",
] as const;

export const menuItems: MenuItem[] = [
  {
    id: "jollof-rice",
    name: "Smoky Jollof Rice",
    category: "Rice Dishes",
    description:
      "A satisfying Nigerian jollof rice option served with rich, familiar flavour.",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/c/c9/A_Nigeria_Jollof_Rice_with_chicken.jpg",
    featured: true,
    portions: [
      { label: "1 Portion", price: 2500 },
      { label: "2 Portions", price: 5000 },
      { label: "3 Portions", price: 7500 },
      { label: "4 Portions", price: 10000 },
    ],
  },
  {
    id: "fried-rice",
    name: "Fried Rice",
    category: "Rice Dishes",
    description:
      "Colourful fried rice prepared with vegetables and savoury seasoning.",
    image:
      "https://commons.wikimedia.org/wiki/Special:Redirect/file/Friedrice.jpg",
    portions: [
      { label: "1 Portion", price: 2500 },
      { label: "2 Portions", price: 5000 },
      { label: "Family Bowl", price: 10500 },
    ],
  },
  {
    id: "egusi-soup",
    name: "Egusi Soup",
    category: "Soups",
    description:
      "Rich Nigerian egusi soup made to pair perfectly with your favourite swallow.",
    image:
      "https://commons.wikimedia.org/wiki/Special:Redirect/file/Egusi_soup_with_pounded_yam_and_assorted_meats.jpg",
    featured: true,
    portions: [
      { label: "Small Bowl", price: 3000 },
      { label: "Medium Bowl", price: 5000 },
      { label: "Large Bowl", price: 8000 },
    ],
  },
  {
    id: "pounded-yam",
    name: "Pounded Yam",
    category: "Swallow",
    description:
      "Smooth pounded yam served as the perfect companion to a rich Nigerian soup.",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/8/81/Pounded_Yam_and_Egusi_Soup.jpg",
    portions: [
      { label: "1 Wrap", price: 1000 },
      { label: "2 Wraps", price: 2000 },
      { label: "3 Wraps", price: 3000 },
    ],
  },
  {
    id: "grilled-chicken",
    name: "Grilled Chicken",
    category: "Protein",
    description:
      "Well-seasoned chicken with a satisfying grilled finish.",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/c/c9/A_Nigeria_Jollof_Rice_with_chicken.jpg",
    portions: [
      { label: "1 Piece", price: 1500 },
      { label: "2 Pieces", price: 3000 },
      { label: "4 Pieces", price: 6000 },
    ],
  },
  {
    id: "plantain",
    name: "Fried Plantain",
    category: "Sides",
    description:
      "Golden fried ripe plantain — a classic side for rice, protein and more.",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/4/43/Fried_Ripe_Plantain.jpg",
    portions: [
      { label: "Small Portion", price: 1000 },
      { label: "Large Portion", price: 1800 },
    ],
  },
  {
    id: "chapman",
    name: "Chapman",
    category: "Drinks",
    description:
      "A refreshing Nigerian non-alcoholic cocktail served chilled.",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/0/01/Chapman_drink.jpg",
    portions: [
      { label: "Regular", price: 1500 },
      { label: "Large", price: 2500 },
      { label: "1 Litre", price: 4500 },
    ],
  },
];
