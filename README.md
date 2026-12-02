# Daily Bridge

Daily Bridge is a browser game for practising bidding, declarer play, and defence with Jennifer. This README describes the `bridge-min-daily` branch.

## Play a hand

- **Start auction** plays the featured deal. **New Deal** starts a random practice hand.
- You sit South. When North–South declares, you control both declarer and dummy. **Jennifer plays my cards** turns on autoplay.
- Jennifer offers bidding suggestions and volunteers strategic observations based on visible play. Use **Enable Jennifer’s Voice** to hear the commentary.
- **AR Card Distribution** shows the public card count. **Winners Analysis** helps you inspect potential winners once dummy is exposed.
- After all 13 tricks, **Post Game Review** opens automatically with the result and the 52-card chart. Select a card with the chart or the navigation buttons and choose **Replay from this card** to resume just before it.

## Deploy

Use the `bridge-min-daily` branch. For Cloudflare Pages, leave the build command blank and set the output directory to `public`. For Cloudflare Workers, run `npx wrangler deploy` from this branch. The Wrangler build stamps the deployment commit.
