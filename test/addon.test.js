'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const handler = require('../api/addon')
const channels = require('../data/channels.json')
const manifest = require('../data/manifest.json')
const build = require('../scripts/manifest')
const { filters, pageSize } = require('../lib/addon')
const host = 'test-deployment.example.org'

function request(url, method='GET', headers={host}) {
  const response = {
    headers:{},
    setHeader(k,v) { this.headers[k.toLowerCase()]=v },
    end(data) { this.data = data && JSON.parse(data) }
  }
  handler({ method, url, headers }, response)
  assert.equal(response.headers['access-control-allow-origin'], '*')
  return response
}
const get = path => {
  const res = request(path)
  assert.equal(res.statusCode, 200, path)
  return res.data
}

test('manifest, Vercel rewrites, CORS and methods', () => {
  assert.deepEqual(manifest, build())
  assert.deepEqual(get('/manifest.json'), {...manifest,logo:'https://'+host+'/art/logo.png'})
  assert.equal(request('/manifest.json','HEAD').data, undefined)
  assert.equal(request('/stream/tv/test.json','OPTIONS').statusCode, 204)
  assert.equal(request('/manifest.json','POST').statusCode, 405)
  assert.equal(request('/manifest.json','GET',{host:'invalid/host'}).statusCode, 400)
  for (const {source,destination} of require('../vercel.json').rewrites) {
    const rest = source.startsWith('/catalog') ? 'tv/all/search=DD%20Sports.json' : 'tv/'+channels[0].id+'.json'
    const original = source.replace(':path*', rest)
    const rewrite = destination.replace(':path*', encodeURIComponent(rest))
    assert.deepEqual(get(original), get(rewrite))
  }
})
test('catalogs are complete, paginated and filterable', () => {
  const all = new Set()
  for (const {type,id,extra} of manifest.catalogs) {
    assert.equal(type,'tv')
    const root = '/catalog/tv/'+id
    let items = get(root+'.json').metas
    const expected = channels.filter(filters[id])
    assert.equal(items.length, Math.min(pageSize,expected.length))
    if (expected.length>pageSize) items=items.concat(get(root+'/skip='+pageSize+'.json').metas)
    assert.deepEqual(items.map(m=>m.id),expected.map(c=>c.id))
    items.forEach(m=>all.add(m.id))
    for (const genre of extra.find(e=>e.name==='genre').options) {
      const result = get(root+'/genre='+encodeURIComponent(genre)+'&skip=0.json').metas
      assert.ok(result.length, genre)
      assert.ok(result.every(c => id==='matches' ? c.description.includes(genre) : c.genres.includes(genre)))
    }
  }
  assert.equal(all.size,channels.length)
})
test('search by country, guide, genre, name and diacritics', () => {
  const find = term => get('/catalog/tv/all/search='+encodeURIComponent(term)+'.json').metas
  assert.deepEqual(find('dd sports India').map(m=>m.name),['DD Sports'])
  assert.ok(find('PPV.ST').some(m=>m.name==='Tennis Channel'))
  assert.ok(find('equipe').some(m=>m.name==='L’Équipe'))
  assert.ok(find('motorSports').length)
  assert.deepEqual(find('no such channel exists'),[])
  assert.deepEqual(get('/catalog/tv/all/skip=-1.json').metas,[])
})
test('every channel has artwork, live metadata and unique HTTPS HLS feeds', () => {
  const seen = new Set()
  for (const c of channels) {
    const {meta} = get('/meta/tv/'+c.id+'.json')
    assert.equal(meta.name, c.name)
    assert.deepEqual(meta.behaviorHints, {defaultVideoId:c.id,isLive:true})
    const poster = new URL(meta.poster)
    assert.equal(poster.hostname,host)
    const png = readFileSync(join(__dirname,'..','public',poster.pathname))
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),640)
    assert.equal(png.readUInt32BE(20),360)
    const {streams} = get('/stream/tv/'+meta.behaviorHints.defaultVideoId+'.json')
    assert.ok(streams.length)
    assert.equal(streams.length,c.feeds.length)
    for (const s of streams) {
      assert.match(s.url,/^https:\/\/[a-zA-Z0-9.-]+\/[a-zA-Z0-9./_=-]+\.m3u8$/)
      assert.ok(!seen.has(s.url))
      seen.add(s.url)
      assert.equal(s.externalUrl,undefined)
      assert.equal(s.behaviorHints.proxyHeaders,undefined)
      assert.ok(s.behaviorHints.notWebReady)
    }
  }
})
test('unknown IDs and request URLs cannot introduce arbitrary feeds', () => {
  assert.deepEqual(get('/stream/tv/unknown.json?url=https://example.com/secret'),{streams:[]})
  for(const bad of ['/catalog/tv/constructor.json','/catalog/movie/all.json','/meta/tv/no.json','/manifest.json/extra','/proxy?url=x','/stream/tv/%2e%2e.json']) {
    assert.equal(request(bad).statusCode,404,bad)
  }
})
