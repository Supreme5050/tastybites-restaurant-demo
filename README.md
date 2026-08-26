# TastyBites Restaurant — Phase 1

This starter contains the first production-facing build for the approved restaurant concept:

- Responsive restaurant homepage
- Menu categories
- Food cards
- Portion / piece / wrap / bowl / size selection
- Quantity selection
- Live cart
- Delivery or pickup
- Customer details
- Automatic WhatsApp order message
- Mobile-friendly WhatsApp button

## Important before using it for a real restaurant

Open:

`app/page.tsx`

Find:

`const WHATSAPP_NUMBER = "2348000000000";`

Replace it with the restaurant owner's WhatsApp number in international format with no `+`, spaces or dashes.

Example Nigerian number:

`2348123456789`

Also replace the sample restaurant name, contact details, menu items, prices and images.

## Run on Windows CMD

From the project folder:

```cmd
npm install
npx tsc --noEmit
npm run build
npm run dev
```

Then open:

http://localhost:3000

## Phase 2

After Phase 1 is approved and verified:

- Paystack payment integration
- Payment success page
- Payment verification
- Paid-order WhatsApp flow
- Production restaurant configuration
