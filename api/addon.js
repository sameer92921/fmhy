'use strict'
const { resolve } = require('../lib/addon')

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range')
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  function send(status, body) {
    res.statusCode = status
    if (body) res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(body && req.method !== 'HEAD' ? JSON.stringify(body) : undefined)
  }
  if (req.method === 'OPTIONS') return send(204)
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS')
    return send(405, { error: 'Method not allowed' })
  }
  const host = req.headers.host
  if (!host || !/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host)) return send(400, { error: 'Invalid host' })
  const { pathname, searchParams } = new URL(req.url, 'https://addon.invalid')
  // Vercel can expose either the original URL or the rewritten function URL.
  const route = /^\/api(?:\/addon)?\/?$/.test(pathname)
    ? req.query?.route || searchParams.get('route')
    : pathname.slice(1)
  if (typeof route !== 'string' || route.length > 1500) return send(400, { error: 'Invalid route' })
  const result = resolve(route, 'https://' + host)
  if (!result) return send(404, { error: 'Unknown add-on resource' })
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600')
  return send(200, result)
}
