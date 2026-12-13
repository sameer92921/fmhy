# FMHY Live

A Stremio TV add-on with **145 channels** and **204 direct HTTPS HLS feeds** in the initial catalog. One Vercel function serves the manifest, catalogs, metadata and stream lists. The player requests media directly from each feed. There is no local server, browser playback fallback, sign-in or video relay in this project.

## Install

1. Open [FMHY Live](https://fmhy-five.vercel.app/) and select **Install in Stremio**, or paste [the manifest URL](https://fmhy-five.vercel.app/manifest.json) into the Stremio add-on search.
2. In **Discover → TV**, select an FMHY catalog. Select a channel and choose a feed. If the old local guide is still installed in your Stremio account, remove that entry in My Add-ons.

Use a Stremio client with HLS playback. The add-on returns direct [Stremio stream objects](https://github.com/Stremio/stremio-addon-sdk/blob/master/docs/api/responses/stream.md). Browser clients can require a streaming service. Device codec support, location and upstream availability affect playback.

## Catalogs

| Catalog | Channels | Filters |
| --- | ---: | --- |
| Live sports | 68 | Football, motorsports, combat sports, tennis, golf and other sports |
| India | 21 | News, music, sport, culture and TV |
| Guide matches | 55 | DaddyLive, TimStreams, PPV.ST and OnDemand |
| News & weather | 28 | World news, Indian news, business and weather |
| TV & music | 49 | General TV, music, documentaries, entertainment and lifestyle |
| All channels | 145 | Genre, channel search and country search |

Catalogs overlap. The guide filters identify channel names found in those directories. All playable URLs in this release come from [IPTV-org](https://github.com/iptv-org/iptv). Read [the source report](SOURCES.md) for the original providers, matching method, tests and limits. Live event pages are excluded.

## How to check a deployment

For a separate deployment, [import this repository into Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fsameer92921%2Ffmhy). Keep the repository root, use **Other** and the default build settings. There are no required environment variables. The install page automatically uses the deployment domain.

Open these paths on the deployed domain. They should return JSON without a login prompt. If the manifest asks you to sign in, check [Vercel deployment protection](https://vercel.com/docs/deployment-protection) for the production URL.

| Route | Expected result |
| --- | --- |
| `/manifest.json` | Six TV catalogs and the deployment logo |
| `/catalog/tv/sports.json` | Sports channels with landscape artwork |
| `/catalog/tv/matches/genre=TimStreams.json` | Channels listed in the TimStreams guide |
| `/catalog/tv/all/search=DD%20Sports.json` | DD Sports |
| `/meta/tv/fmhy_ddsports_in.json` | Live channel metadata |
| `/stream/tv/fmhy_ddsports_in.json` | Direct HLS choices |

A 403 on an individual video means the media host refused that request. Try another listed feed. Vercel only serves the directory and cannot change the media host’s access rules.

## Maintain the catalog

Use Node.js 22. The add-on has no runtime package dependencies.

```sh
npm test
npm run check:feeds -- fmhy_ddsports_in
npm run check:feeds
```

The optional network check requests playlists and one recent segment's headers per feed. It reports problems without modifying data. Some providers reject HEAD even when a player can play the video. Review failures before removing feeds.

Edit [data/channels.json](data/channels.json) to update the snapshot. Each entry has a stable ID, channel information, optional guide matches and an ordered list of public streams. Use direct, shareable HTTPS playlists that require no login or special headers. Never commit private playlists, tokens or cookies. All returned URLs are visible to clients. A URL's appearance in a directory does not establish viewing or redistribution rights.

After changes, rebuild the manifest and changed artwork. PNGs are checked in, so the optional renderer is only needed when editing tiles. Use Arial or an equivalent system font.

```sh
node scripts/manifest.js
npm install --no-save --package-lock=false @resvg/resvg-js@2.6.2
node scripts/art.js fmhy_ddsports_in
npm test
```

Run the artwork command without channel IDs to regenerate every tile. Commit the data, manifest and artwork changes together. Vercel serves the updated directory on the next production deployment.
