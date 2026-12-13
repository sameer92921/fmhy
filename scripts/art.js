'use strict'
// Optional authoring tool. PNGs are committed so Vercel can serve them as static files.
const { Resvg } = require('@resvg/resvg-js')
const { writeFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const channels = require('../data/channels.json')
const dir = join(__dirname, '..', 'public', 'art')
mkdirSync(dir, { recursive: true })
const colors = {
  Sports: ['#092c2b', '#146054', '#b8fa6e'],
  TV: ['#201742', '#614690', '#e7c6ff'],
  News: ['#0c2340', '#285789', '#83e4ff'],
  Music: ['#411627', '#92374a', '#ffd795']
}
const fast = ['#391c12', '#9f471b', '#ffcf89']
const field = ['#062f3d', '#08778c', '#89ffee']
const encode = t => t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function png(id, width, height, body) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+body+'</svg>'
  const image = new Resvg(svg, { font: { defaultFontFamily:'Arial', loadSystemFonts:true } }).render()
  writeFileSync(join(dir, id + '.png'), image.asPng())
}
function mark(fill) {
  return '<g fill="'+fill+'" transform="skewX(-13)"><rect x="6" y="11" width="7" height="17" rx="2"/><rect x="17" y="1" width="7" height="27" rx="2"/><rect x="28" y="6" width="7" height="16" rx="2"/></g>'
}
png('logo',256,256,'<rect width="256" height="256" rx="62" fill="#b8fa6e"/><g transform="translate(32 43) scale(5.8)">'+mark('#0b2923')+'</g>')
function text(value, x, y, size, fill, spacing=0, anchor='start') {
  return '<text x="'+x+'" y="'+y+'" font-family="Arial" font-size="'+size+'" font-weight="700" text-anchor="'+anchor+'" letter-spacing="'+spacing+'" fill="'+fill+'">'+encode(value)+'</text>'
}
for (const c of channels) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(c.id)) continue
  let palette = colors[c.group]
  if (['Combat sports','Motorsports','Strength sports'].includes(c.genre)) palette=fast
  if (['Football','Tennis','Golf','Team sports'].includes(c.genre)) palette=field
  const [bg, end, ink] = palette
  const words = c.name.split(' ')
  const lines = ['']
  for (const word of words) {
    if (lines[0].length && lines[0].length + word.length > 15 && lines.length === 1) lines.push('')
    lines[lines.length-1] = (lines.at(-1)+' '+word).trim()
  }
  const size = Math.min(lines.length>1?49:60, Math.floor(740/Math.max(...lines.map(w => w.length))))
  const shift = c.id.length%6
  const rings = Array.from({length:12},(_,i) => '<ellipse cx="645" cy="'+(109+shift*23)+'" rx="'+(49+12*i)+'" ry="'+(108+15*i)+'" transform="rotate('+(19+i*2)+' 645 145)"/>').join('')
  png(c.id,640,360,
    '<defs><linearGradient id="g" x2="1" y2=".4"><stop stop-color="'+bg+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient></defs>'+
    '<rect width="640" height="360" fill="url(#g)"/><g fill="none" stroke="'+ink+'" stroke-opacity=".24" stroke-width="2">'+rings+'</g>'+
    '<g transform="translate(35 33)">'+mark(ink)+'</g>'+text(c.genre.toUpperCase(),86,56,19,ink,2)+
    lines.map((line,i)=>text(line,34,lines.length===1?202:168+55*i,size,'#ffffff',-1)).join('')+
    text(c.country,36,320,23,'#f1faf9')+
    text(c.feeds.length+' FEED'+(c.feeds.length>1?'S':''),603,320,17,ink,2,'end'))
}
