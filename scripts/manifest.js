'use strict'
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const channels = require('../data/channels.json')
const filters = require('../lib/filters')
const names = {
  sports: 'FMHY · Live sports',
  india: 'FMHY · India',
  matches: 'FMHY · Guide matches',
  news: 'FMHY · News & weather',
  variety: 'FMHY · TV & music',
  all: 'FMHY · All channels'
}
function buildManifest() {
  return {
    id: 'org.sameer92921.fmhy.live',
    version: require('../package.json').version,
    name: 'FMHY Live',
    description: 'Live TV with direct HLS feeds. Browse sports, Indian channels, news, TV and music. Pick a feed in the Stremio player.',
    types: ['tv'],
    resources: ['catalog', {name:'meta', types:['tv'], idPrefixes:['fmhy_']}, {name:'stream', types:['tv'], idPrefixes:['fmhy_']}],
    catalogs: Object.entries(filters).map(([id, check]) => {
      const list = channels.filter(check)
      const terms = id === 'matches'
        ? list.flatMap(c => c.listings.map(l => l.provider))
        : list.map(c => c.genre)
      const extra = [{name:'genre',options:[...new Set(terms)].sort()}, {name:'skip'}]
      if (id === 'all') extra.push({name:'search'})
      return {type:'tv', id, name:names[id], extra}
    })
  }
}
if (require.main === module) {
  writeFileSync(join(__dirname, '..', 'data', 'manifest.json'), JSON.stringify(buildManifest(), null, 2)+'\n')
}
module.exports = buildManifest
