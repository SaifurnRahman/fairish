# Fairish

A concept lifestyle shop by [SaifurHub](https://saifurhub.com). Fairish is not a real shop: people, prices, stock, duties and dates are samples, and no payment is ever taken.

- Next.js static export, three.js for the lawn
- `lib/shop.ts`: products (shaped like Shopify's), countries, delivery dates, the bag, size matching
- `lib/world/`: the blanket (cloth simulation and folding), the grass, the stage and its cameras
- `lib/why.ts`: the notes behind "Why it's built this way"
- Works without WebGL, with a keyboard and with reduced motion

`npm install`, then `npm run dev` or `npm run build` (output in `out/`).
