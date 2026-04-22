# Movie Trailer Search App

This Vite + React app searches OMDb for movie titles and plays an embeddable trailer using the YouTube Data API v3.

## Setup

1. Create a `.env` file in the project root.
2. Add your API keys:

```env
VITE_OMDB_API_KEY=your_omdb_key
VITE_YOUTUBE_API_KEY=your_youtube_key
```

3. Make sure the YouTube Data API v3 is enabled for your Google Cloud project.
4. Start the dev server:

```bash
npm run dev
```

## Notes

- Vite only exposes environment variables that start with `VITE_`.
- Because this is a client-side app, the API keys are shipped to the browser. For stricter key protection, move the API calls behind a backend service.
- YouTube API quotas and embed availability still apply.
