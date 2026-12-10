import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const canonicalLink = /<link\s+rel=["']canonical["']\s+href=["']([^"']+)["'][^>]*>/i
const noindexMeta = /<meta\s+name=["'](?:robots|googlebot)["']\s+content=["'][^"']*\bnoindex\b/i
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }

async function collectPages(directory, route, siteOrigin, urls) {
  const entries = await readdir(directory, { withFileTypes: true })
  if (entries.some((entry) => entry.isFile() && entry.name === 'index.html')) {
    const html = await readFile(join(directory, 'index.html'), 'utf8')
    const head = html.slice(0, html.toLowerCase().indexOf('</head>'))
    const canonical = head.match(canonicalLink)?.[1]
    const expected = new URL(route, siteOrigin).href
    if (canonical === expected && !noindexMeta.test(head)) urls.push(expected)
  }

  for (const entry of entries) {
    if (entry.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(entry.name)) {
      await collectPages(join(directory, entry.name), `${route}${entry.name}/`, siteOrigin, urls)
    }
  }
}

export async function liveSitemap(_req, res, next) {
  const dist = process.env.SITEMAP_FRONTEND_DIST
  if (!dist) return res.set('Cache-Control', 'no-store').status(503).send('Sitemap unavailable')
  try {
    const origin = new URL(process.env.SITEMAP_SITE_URL || 'https://garbhika.com').origin
    const urls = []
    await collectPages(resolve(dist), '/', origin, urls)
    if (!urls.includes(`${origin}/`)) {
      return res.set('Cache-Control', 'no-store').status(503).send('Sitemap unavailable')
    }

    const entries = urls.sort().map((url) => {
      const loc = url.replace(/[&<>"']/g, (character) => entities[character])
      return `  <url><loc>${loc}</loc></url>`
    })
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries,
      '</urlset>',
      '',
    ].join('\n')
    return res.set('Cache-Control', 'no-cache').type('application/xml').send(xml)
  } catch (error) {
    if (error.code === 'ENOENT') return res.set('Cache-Control', 'no-store').status(503).send('Sitemap unavailable')
    return next(error)
  }
}
