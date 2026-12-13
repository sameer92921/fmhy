'use strict'
const el = id => document.getElementById(id)
const url = location.origin + '/manifest.json'
el('url').value = url
el('install').href = el('dialog-install').href = 'stremio://' + location.host + '/manifest.json'
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(url)
    el('hint').textContent = 'Copied. Paste it into Stremio’s add-on search.'
  } catch {
    el('url').select()
    el('hint').textContent = 'Copy the selected URL and paste it into Stremio.'
  }
}
const labels = {all:'All channels',sports:'Sports',india:'India',matches:'Guide matches',news:'News',variety:'TV & music'}
const state = {id:'all', catalogs:[], items:[], sequence:0}
function render() {
  const fold = s => s.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
  const query = fold(el('search').value).trim().split(/\s+/)
  const items = state.items.filter(c => {
    const text = fold([c.name,...c.genres,c.description].join(' ')).replace(/\s+/g,' ')
    return query.every(word => word.length <= 2 ? (' ' + text).includes(' ' + word) : text.includes(word))
  })
  el('count').textContent = items.length
  const notice = el('notice')
  notice.textContent = !items.length ? 'No channels found. Try another name or filter.'
    : state.id === 'matches' ? 'Channel names matched to the selected guides. Playback uses alternate IPTV-org feeds and may differ by region.' : ''
  notice.hidden = !notice.textContent
  el('grid').replaceChildren(...items.map((channel,index) => {
    const button = document.createElement('button')
    const image = new Image(640,360)
    image.alt = channel.name + ' · ' + channel.country
    image.loading = index < 8 ? 'eager' : 'lazy'
    image.src = channel.poster
    button.append(image)
    button.onclick = () => {
      el('name').textContent = channel.name
      el('category').textContent = channel.genres[0].toUpperCase()
      el('details').textContent = channel.description
      document.querySelector('dialog').showModal()
    }
    return button
  }))
}
async function json(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error('Request failed')
  return response.json()
}
function failed() {
  el('notice').hidden = false
  el('notice').textContent = 'Could not load the channel guide. Reload to try again.'
}
async function load() {
  const serial = ++state.sequence
  const items = []
  const genre = el('genre').value
  el('notice').hidden = false
  el('notice').textContent = 'Loading channels…'
  el('grid').replaceChildren()
  state.items = []
  try {
    for (;;) {
      const extra = new URLSearchParams({skip:items.length})
      if (genre) extra.set('genre',genre)
      const page = await json('/catalog/tv/' + state.id + '/' + extra + '.json')
      if (serial !== state.sequence) return
      items.push(...page.metas)
      if (page.metas.length < 100) break
    }
    state.items = items
    if (state.id === 'all' && !genre) el('stats').textContent = items.length + ' channels  ·  ' +
      new Set(items.map(c => c.country)).size + ' countries  ·  Direct HLS playback'
    render()
  } catch {
    if (serial === state.sequence) failed()
  }
}
function switchTab(id) {
  state.id = id
  for (const b of el('categories').children) b.setAttribute('aria-pressed', String(b.dataset.id === id))
  const genre = state.catalogs.find(c => c.id === id).extra.find(e => e.name === 'genre')
  el('genre').replaceChildren(new Option(id === 'matches' ? 'All guides' : 'All genres',''),
    ...genre.options.map(name => new Option(name,name)))
  el('genre').hidden = false
  return load()
}
async function init() {
  state.catalogs = (await json('/manifest.json')).catalogs
  for (const [id,label] of Object.entries(labels)) {
    const button = document.createElement('button')
    button.textContent = label
    button.dataset.id = id
    button.onclick = () => switchTab(id)
    el('categories').append(button)
  }
  el('genre').onchange = load
  el('search').oninput = render
  await switchTab('all')
}
init().catch(failed)
