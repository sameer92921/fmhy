# Source report

Checked on 13 December 2026. The source list follows the [FMHY sports directory](https://github.com/fmhy/FMHY/wiki/Streaming#-live-sports) and the supplied screenshot. Alternate domains are listed for identification. A listing here does not mean each mirror was tested independently.

The [channel file](data/channels.json) contains every playable URL under `feeds[].url`. The separate `listings` field records channel names from the original guides. **None of the reviewed sites provided a stable direct feed that passed the checks for this release.** The playable feeds are independent alternatives from the [IPTV-org streams index](https://iptv-org.github.io/api/streams.json) with [channel metadata](https://iptv-org.github.io/api/channels.json).

## What the original sites provided

| Site and directory references | Public results and use in this release |
| --- | --- |
| [Sports calendars and resources](https://www.reddit.com/r/FREEMEDIAHECKYEAH/wiki/misc#wiki_.25BA_sports) | Scheduling reference. A fixture by itself does not identify a channel feed. |
| [TimStreams](https://tim-streams.com/) · [2](https://timstreams.co.rw/) | The [channels endpoint](https://tim-streams.com/api/channels) listed 218 channels and 223 extensionless player links. No direct M3U8 appeared in that response. A sampled player link returned HTTP 403. The playlist export is account-specific. Used 17 channel-name matches. |
| [StreamCorner](https://strmcrnr.st/) · [2](https://streamcorner.foo/) · [3](https://streamcorner.cloud/) · [4](https://streamcorner.fun/) · [status](https://beacons.ai/streamcorner) | The primary site returned HTTP 451 from the checking network. No direct source verified. |
| [StreamFree](https://strmfree.pk/) · [2](https://strmfree.st/) · [3](https://streamfree.top/) · [mirrors](https://strmfree.link/) | The [API documentation](https://strmfree.pk/api) and [event list](https://strmfree.pk/api/v1/streams) provide embeds. The sample included 45 fixtures. Its player constructs temporary HLS requests. No reusable standalone feed was verified. |
| [PPV.ST](https://ppv.st/) · [2](https://ppv.tj/) · [3](https://ppv.rw/) · [4](https://ppv.ms/) · [5](https://ppv.bi/) · [6](https://ppvs.pk/) · [7](https://ppv.ug/) · [mirrors](https://mirrors.st/) | The [public API](https://api.ppv.st/api/streams) returned 11 categories containing player embeds and no direct M3U8 URLs. [Playlist integration](https://ppv.st/vip) is a VIP feature. Used three channel-name matches. |
| [SportsBite](https://sportsbite.org/) | The directory’s two links point to the same host. It returned HTTP 403 from the checking network. No direct source verified. |
| [DaddyLive](https://thedaddy.li/) · [status](https://daddylive.pk/) | The [24/7 directory](https://thedaddy.li/24-7-channels.php) supplied 899 channel listings. Sample watch pages use nested players. Its [documentation](https://thedaddy.li/api.php) describes embeds and protected endpoints requiring an API key. Used 52 channel-name matches. |
| [sports4u](https://sports4u.st/) | The player can load HLS. The reviewed public page and scripts did not contain a standalone live playlist verified for this add-on. |
| [AuraSports](https://aurasports.biz/) · [2](https://aurasports.xyz/) | The [schedule](https://aurasports.biz/api/schedule) included event sources, embed and watch fields. No direct M3U8 appeared in the response. |
| [StreamSports99](https://streamsports99.is/) · [mirrors](https://streamsports99.website/) | The primary site returned HTTP 403 from the checking network. No direct source verified. |
| [OnDemand](https://ondemand.st/) · [2](https://www.90minutes.pro/) | The [streams API](https://ondemand.st/papi/api/streams) provides embeds. Five sampled media candidates returned HTTP 403. Used three channel-name matches from the guide. |

## Matching and playback

The guide matches cover **55 unique channel brands**. Some appear in several guides. For example, Tennis Channel appears in all four matched guides. Its playback URL is an international alternative. Regional feeds, language, sports rights and local affiliates may differ from the original listing. The country label describes the channel in the directory, not where playback is guaranteed.

The release contains **204 public HLS URLs for 145 channels**, including 57 channels with multiple feeds. The source data is a snapshot. No original provider player pages are opened when a viewer starts a channel. Vercel serves the add-on metadata, and the selected media host receives the player's request directly.

The initial selection excluded URLs with query strings, custom header requirements, incomplete playlists and detected encryption. The checks looked for HLS playlist structure, an advancing media sequence across two observations, and a successful response to a recent segment HEAD request. One variant per master playlist was sampled. Nine segment checks returned 403 and three returned 404 in the first batch. Those URLs were excluded. A second round caught three more repeatable 403 errors. The failing LA7 and Rai 3 sources were dropped in favor of their working alternates. Mega TV was removed.

Codec probes found H.264 video and AAC audio for DD Sports, FIFA+, Tennis Channel, Rally TV and NHL Network on at least one feed each. Two additional Tennis Channel candidates were removed after probes found no video. These tests do not confirm every rendition, every territory or end-to-end playback in every Stremio client.

The [IPTV-org directory](https://github.com/iptv-org/iptv) indexes third-party media URLs. Access and usage terms remain with the media providers. This project stores no video, credentials or time-limited player sessions.
