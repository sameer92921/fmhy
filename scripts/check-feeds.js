'use strict'
// Run from the network where you watch. This script is never loaded by the API.
const { request } = require('node:https')
const { BlockList, isIP } = require('node:net')
const { lookup } = require('node:dns')
const feeds = require('../data/channels.json')
const blocked = new BlockList()
for (const [network, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['224.0.0.0', 3]
]) blocked.addSubnet(network, bits)

function resolveHost(host, options, cb) {
  lookup(host, {family:4}, (err,address) => {
    if (err || !address || blocked.check(address)) return cb(new Error('No public address'))
    cb(null, address, 4)
  })
}
function read(url, method = 'GET', redirects = 4) {
  return new Promise((resolve, reject) => {
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        isIP(url.hostname) || !/^[a-z0-9.-]+\.[a-z]+$/i.test(url.hostname) || url.hostname.endsWith('.local')) {
      return reject(new Error('Unsupported destination'))
    }
    const req = request(url, {method, family:4, lookup:resolveHost, agent:false,
      signal:AbortSignal.timeout(10000)}, res => {
      const status = res.statusCode
      if ([301,302,303,307,308].includes(status) && res.headers.location && redirects) {
        res.destroy()
        try { resolve(read(new URL(res.headers.location, url), method, redirects - 1)) }
        catch (err) { reject(err) }
        return
      }
      if (status !== 200) {
        res.destroy()
        return reject(new Error('HTTP '+status))
      }
      if (method === 'HEAD') {
        res.resume()
        const type = res.headers['content-type'] || ''
        if (!/^(video\/|(?:application|binary)\/octet-stream)/i.test(type)) return reject(new Error('Unexpected segment type'))
        return resolve({url})
      }
      if (/^video\//i.test(res.headers['content-type'] || '')) {
        res.destroy()
        return reject(new Error('Expected a playlist'))
      }
      let text = ''
      res.setEncoding('utf8')
      res.on('error',reject)
      res.on('data', chunk => {
        text += chunk
        if (text.length > 2097152) res.destroy(new Error('Oversized playlist'))
      })
      res.on('end', () => {
        if (!text.trim().startsWith('#EXTM3U') || /#EXT-X-(?:SESSION-)?KEY:(?!METHOD=NONE)/.test(text)) {
          return reject(new Error('Invalid or protected playlist'))
        }
        resolve({url, text})
      })
    })
    req.on('error',reject)
    req.end()
  })
}

async function probe(feed) {
  let {url, text} = await read(new URL(feed.url))
  if (text.includes('#EXT-X-STREAM-INF:')) {
    const options = [...text.matchAll(/#EXT-X-STREAM-INF:([^\n]+)\n([^#\n][^\n]*)/g)]
    const rank = item => Math.abs(720 - Number(item[1].match(/RESOLUTION=\d+x(\d+)/)?.[1] || 0))
    const chosen = options.sort((a,b) => rank(a)-rank(b))[0]
    if (!chosen) throw new Error('Missing variant')
    const media = await read(new URL(chosen[2].trim(), url))
    text = media.text
    url = media.url
  }
  if (!text.includes('#EXTINF:') || !text.includes('#EXT-X-TARGETDURATION:') || text.includes('#EXT-X-ENDLIST')) {
    throw new Error('No live media playlist')
  }
  const parts = text.split(/\r?\n/).map(s=>s.trim()).filter(s=>s && !s.startsWith('#'))
  if (!parts.length) throw new Error('Empty playlist')
  await read(new URL(parts.at(-2) || parts[0], url), 'HEAD')
}

async function main() {
  const selected = process.argv.slice(2)
  const list = feeds.filter(c => !selected.length || selected.includes(c.id))
  if (!list.length) throw new Error('No matching channel IDs')
  let ok = 0, failed = 0
  const queue = list.slice()
  async function worker() {
    while (queue.length) {
      const c = queue.shift()
      for (const [i,feed] of c.feeds.entries()) {
        try {
          await probe(feed)
          ok++
        } catch (e) {
          failed++
          console.warn(c.id, 'feed', i+1, e.message)
        }
      }
    }
  }
  await Promise.all(Array.from({length:4}, worker))
  console.log(ok+' passed, '+failed+' need review')
  if (failed) process.exitCode=1
}
if (require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1})
