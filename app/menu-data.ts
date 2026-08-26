export type PortionOption = { label: string; price: number };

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
  "All", "Rice Dishes", "Swallow", "Soups", "Protein", "Sides", "Drinks",
] as const;

export const menuItems: MenuItem[] = [
  {
    id: "jollof-rice", name: "Smoky Jollof Rice", category: "Rice Dishes",
    description: "Party-style jollof rice cooked in rich tomato sauce and aromatic spices.",
    image: "https://image.okayafrica.com/?imageId=220062&width=1200",
    featured: true,
    portions: [
      { label: "1 Portion", price: 2500 }, { label: "2 Portions", price: 5000 },
      { label: "3 Portions", price: 7500 }, { label: "4 Portions", price: 10000 },
    ],
  },
  {
    id: "fried-rice", name: "Fried Rice", category: "Rice Dishes",
    description: "Colourful fried rice tossed with vegetables, herbs and savoury seasoning.",
    image: "https://wazobiaafricankitchen.com/wp-content/uploads/1606016.jpg",
    portions: [
      { label: "1 Portion", price: 2500 }, { label: "2 Portions", price: 5000 },
      { label: "Family Bowl", price: 10500 },
    ],
  },
  {
    id: "egusi-soup", name: "Egusi Soup", category: "Soups",
    description: "Rich melon-seed soup prepared with greens, peppers and assorted seasoning.",
    image: "https://alaowerri.com/images/egusi-soup.jpg",
    featured: true,
    portions: [
      { label: "Small Bowl", price: 3000 }, { label: "Medium Bowl", price: 5000 },
      { label: "Large Bowl", price: 8000 },
    ],
  },
  {
    id: "pounded-yam", name: "Pounded Yam", category: "Swallow",
    description: "Smooth, freshly prepared pounded yam — perfect with your favourite soup.",
    image: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Egusi_Soup_with_Poundo.jpg",
    portions: [
      { label: "1 Wrap", price: 1000 }, { label: "2 Wraps", price: 2000 },
      { label: "3 Wraps", price: 3000 },
    ],
  },
  {
    id: "grilled-chicken", name: "Grilled Chicken", category: "Protein",
    description: "Juicy flame-grilled chicken seasoned with a bold house spice blend.",
    image: "https://images.deliveryhero.io/image/talabat/MenuItems/20191216_Talabat_Qat_637138451339433581.jpg",
    portions: [
      { label: "1 Piece", price: 1500 }, { label: "2 Pieces", price: 3000 },
      { label: "4 Pieces", price: 6000 },
    ],
  },
  {
    id: "plantain", name: "Fried Plantain", category: "Sides",
    description: "Sweet golden plantain fried until caramelised on the edges.",
    image: "https://images.unsplash.com/photo-1598515213692-5f252f75d785?auto=format&fit=crop&w=1200&q=80",
    portions: [
      { label: "Small Portion", price: 1000 }, { label: "Large Portion", price: 1800 },
    ],
  },
  {
    id: "chapman", name: "Chapman", category: "Drinks",
    description: "A refreshing Nigerian-style fruit drink served chilled.",
    image: "https://wfg32p.s3.amazonaws.com/media/dishes/chapman_6105-reg.jpg",
    portions: [
      { label: "Regular", price: 1500 }, { label: "Large", price: 2500 },
      { label: "1 Litre", price: 4500 },
    ],
  },
  {
    id: "malt", name: "Malt Drink", category: "Drinks",
    description: "Chilled malt drink — perfect alongside a hot meal.",
    image: "https://images.unsplash.com/photo-1629203849820-fdd70d49c38e?auto=format&fit=crop&w=1200&q=80",
    soldOut: true,
    portions: [{ label: "Bottle", price: 1000 }],
  },
];
