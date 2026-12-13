'use strict'
module.exports = {
  sports: c => c.group === 'Sports',
  india: c => c.code === 'IN',
  matches: c => c.listings.length > 0,
  news: c => c.group === 'News',
  variety: c => ['TV', 'Music'].includes(c.group),
  all: () => true
}
