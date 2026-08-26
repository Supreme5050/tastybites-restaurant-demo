TASTYBITES — CORRECT FOOD IMAGE PATCH

PURPOSE
This patch does NOT generate images.
It fixes the image URLs in the existing restaurant website so each menu
item shows the correct type of food.

ITEMS FIXED
- Smoky Jollof Rice
- Fried Rice
- Egusi Soup
- Pounded Yam
- Grilled Chicken
- Chapman

HOW TO USE
1. Extract this ZIP.
2. Copy both APPLY_FOOD_IMAGE_FIX.cmd and fix-food-images.js into:
   tastybites-restaurant-phase1
3. Double-click APPLY_FOOD_IMAGE_FIX.cmd
   OR run it from CMD:
   APPLY_FOOD_IMAGE_FIX.cmd

4. Then run:
   npx tsc --noEmit
   npm run build
   npm run dev -- -p 3002

The patch only edits app\page.tsx.
