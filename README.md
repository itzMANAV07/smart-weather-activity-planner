# Smart Weather Activity Planner

Plan your day around the weather. Search for a city to see current conditions, air quality, forecasts, and activity suggestions.

**Live app:** [smart-weather-activity-planner.pages.dev](https://smart-weather-activity-planner.pages.dev/)

## Features

- Current weather, hourly forecast, and five-day outlook
- Air quality readings and outdoor timing suggestions
- Weather alerts and practical outfit ideas
- Gemini activity recommendations, with fallback ideas if AI is unavailable
- City search, optional location detection, and light/dark themes
- Responsive layout for desktop and mobile

## Built with

| Area | Technology |
| --- | --- |
| UI | React, TypeScript, Vite, Tailwind CSS |
| Weather | OpenWeather API |
| Activity suggestions | Gemini API |
| Hosting and API functions | Cloudflare Pages |

API keys are stored as Cloudflare Pages secrets and used by server-side Pages Functions. They are not included in the browser bundle.

## Run locally

1. Install dependencies: `npm ci`
2. Create `.dev.vars` in the project root with your API keys:

   ```text
   OPENWEATHER_API_KEY=your_openweather_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```

3. Start the local Cloudflare Pages runtime: `npm run dev:cf`
4. Open the local URL printed by Wrangler.

Use `npm run dev` for frontend-only work. The `/api` routes require the Cloudflare Pages runtime.

## Deploy

Authenticate with `npx wrangler login`, create the Pages project if needed, and add the production secrets:

```sh
npx wrangler pages project create smart-weather-activity-planner --production-branch main
npx wrangler pages secret put OPENWEATHER_API_KEY --project-name smart-weather-activity-planner
npx wrangler pages secret put GEMINI_API_KEY --project-name smart-weather-activity-planner
npm run deploy
```

The project creation command is only needed once. Wrangler prompts for each secret value; do not commit API keys.

## Checks

- `npm run build` builds the production bundle.
- `npm run lint` checks the source.

## Credits

UI review workflow: [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed under CC BY 4.0.

Built by [Manav](https://github.com/itzMANAV07) · [LinkedIn](https://www.linkedin.com/in/manav-476733385/) · myself.manav07@gmail.com
