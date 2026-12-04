# PIXORA AI

One product photo. An entire marketing campaign.

PIXORA AI is a seller-focused creative studio. It helps online sellers turn product photos into campaign posters and ready-to-use sales copy.

## Current MVP
- Responsive seller dashboard and mobile navigation.
- Product image upload, preview and file validation.
- Product name, price, category and product details.
- Three campaign styles.
- Browser-generated 4:5 campaign poster with downloadable PNG.
- Social caption and marketplace description generator.
- Local campaign library and brand kit using browser storage.

## Important limitation
This is a front-end MVP, not yet a connected generative-AI service. Posters are composed in the browser using the seller's original photo and text. Background removal, generated product scenes, virtual models and video generation are not yet connected. Do not market those features as working until the provider APIs and secure backend are implemented.

## Run and deploy
Open index.html in a modern browser. For GitHub Pages, open repository Settings, choose Pages, select Deploy from a branch, choose main and the root folder, then save.

## Planned production architecture
- Frontend: HTML, CSS and JavaScript.
- Authentication and database: existing Supabase project, separate px_ tables and strict Row Level Security.
- Storage: private account-scoped storage for uploads and generated assets.
- Image AI: provider API called only from a Supabase Edge Function. Never place provider API keys in browser code.
- Video AI: asynchronous Edge Function job with status tracking and usage limits.
- Billing: add after provider costs and customer demand are validated.

## Next milestones
1. Connect the existing Supabase project, authentication, user-owned campaigns and private storage.
2. Add secure image generation/editing and product-preservation workflows.
3. Add AI copy generation.
4. Add image-to-video generation with asynchronous job tracking.
5. Add credits, provider-cost controls, subscriptions and usage reporting.
6. Test with online sellers before launching paid plans.

## Privacy
Uploads and campaigns in this MVP stay in the browser and are stored in local storage. Clearing browser storage removes saved campaigns. A production release must implement account-scoped storage, consent, retention controls and deletion workflows.

## License
Copyright (c) 2026 PIXORA AI. All rights reserved.