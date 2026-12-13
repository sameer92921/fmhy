'use strict'
const channels = require('../data/channels.json')
const manifest = require('../data/manifest.json')
const byId = new Map(channels.map(c => [c.id, c]))
const filters = require('./filters')
const pageSize = 100
const fold = value => value.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
const searchText = c => [c.name, c.code, c.country, c.group, c.genre,
  ...c.listings.map(l => l.provider + ' ' + l.name), ...c.feeds.map(f => f.label)].join(' ')

function meta(c, origin) {
  const poster = origin + '/art/' + c.id + '.png'
  return {
    id: c.id, type: 'tv', name: c.name, poster, posterShape: 'landscape',
    genres: [...new Set([c.genre, c.group, c.country])], country: c.country,
    description: [c.genre, c.country, c.feeds.length + (c.feeds.length === 1 ? ' live feed' : ' live feeds')].join('  •  ')
      + '\n' + c.feeds.map(f => f.label + ' · ' + f.quality).join('\n')
      + (c.listings.length ? '\nListed by ' + c.listings.map(l => l.provider).join(', ') + '. Alternate feeds via IPTV-org.' : ''),
    behaviorHints: { defaultVideoId: c.id, isLive: true }
  }
}
function streams(c) {
  return c.feeds.map((feed, i) => ({
    name: 'FMHY Live\n' + feed.quality,
    title: c.name + ' · ' + feed.label + '\nFeed ' + (i + 1) + ' · ' + new URL(feed.url).hostname,
    url: feed.url,
    behaviorHints: { notWebReady: true }
  }))
}
function catalog(id, params) {
  const filter = Object.hasOwn(filters, id) && filters[id]
  if (!filter) return null
  const genre = params.get('genre')
  const skip = Number(params.get('skip') || 0)
  const query = fold(params.get('search') || '').trim().split(/\s+/)
  if (!Number.isSafeInteger(skip) || skip < 0) return []
  const matchesGenre = c => !genre || (id === 'matches' ? c.listings.some(l => l.provider === genre) : c.genre === genre)
  return channels.filter(c => {
    if (!filter(c) || !matchesGenre(c)) return false
    const text = fold(searchText(c))
    return query.every(word => word.length <= 2 ? (' ' + text).includes(' ' + word) : text.includes(word))
  }).slice(skip, skip + pageSize)
}
function resolve(route, origin) {
  if (route === 'manifest.json') return { ...manifest, logo: origin + '/art/logo.png' }
  const match = /^(catalog|meta|stream)\/tv\/([a-z0-9_-]+)(?:\/([^/]+))?\.json$/.exec(route)
  if (!match) return null
  const [, type, id, extra] = match
  if (type === 'catalog') {
    const rows = catalog(id, new URLSearchParams(extra || ''))
    return rows && { metas: rows.map(c => meta(c, origin)) }
  }
  if (extra) return null
  const channel = byId.get(id)
  if (type === 'stream') return { streams: channel ? streams(channel) : [] }
  return channel ? { meta: meta(channel, origin) } : null
}

module.exports = { resolve, filters, pageSize }
