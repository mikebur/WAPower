import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gridArchive } from './grid-kml.mjs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

// Keep Leaflet and the map's utilities out of the main app and its CSS.
export async function prepareMap() {
  const dir = resolve('public/pse-lines/assets')
  await mkdir(dir, { recursive: true })
  await writeFile(resolve(dir, 'pse-lines-kml.zip'), gridArchive())
  const result = await postcss([tailwind({ optimize: true })]).process(
    '@import "tailwindcss" source(none); @source "./live.html";',
    { from: resolve('public/pse-lines/map.css') },
  )
  await writeFile(resolve(dir, 'map.css'), result.css)
  for (const name of ['leaflet.css', 'leaflet.js', 'leaflet.js.map', 'images']) {
    await cp(resolve('node_modules/leaflet/dist', name), resolve(dir, name), { recursive: true })
  }
  for (const name of ['lucide.min.js', 'lucide.min.js.map']) {
    await copyFile(resolve('node_modules/lucide/dist/umd', name), resolve(dir, name))
  }
  for (const pkg of ['leaflet', 'lucide']) {
    await copyFile(resolve('node_modules', pkg, 'LICENSE'), resolve(dir, pkg + '-license.txt'))
  }
}
