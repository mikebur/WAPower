// node scripts/import-grid.mjs path/to/unpacked/pse_wa_infrastructure_map_bundle
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.argv[2]
const out = 'public/data/pse-infrastructure'
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const { generated_at, scope, crs, layers } = read('manifest.json')
assert.match(crs, /4326/)
assert.equal(layers.length, 8)
mkdirSync(out, { recursive: true })
const inventory = []
const keep = new Set(
  (
    'category service_type source owner_operator voltage_kv max_voltage_kv voltage line_name status ' +
    'feeder_id substation region county recording_ref parcel_id land_use pse_id facility_type'
  ).split(' '),
)
for (const { id, geojson_feature_count: original } of layers) {
  assert.match(id, /^0[0-6][ab]?_[a-z_]+$/)
  const input = read('geojson/' + id + '.geojson').features
  assert.equal(input.length, original)
  const features = []
  for (const { properties, geometry } of input) {
    const p = {}
    for (const [key, value] of Object.entries(properties)) {
      if (!keep.has(key) || value == null) continue
      const clean = String(value).trim()
      if (clean && clean !== 'NOT AVAILABLE') p[key] = clean
    }
    if (id.startsWith('05b')) {
      // A "Puget Sound" substring also matches unrelated Pierce County owners.
      // King County supplies property labels, sometimes blank, instead of owners.
      const name = p.owner_operator || ''
      if (!/^(?:PSE|PUGET (?:SOUND )?(?:POWER|ENERGY))\b/i.test(name)) continue
      p.category = 'Utility parcel candidate'
      p.owner_operator = /POWER/i.test(name) ? 'Puget Power name match' : 'PSE name match'
    }
    if (id.startsWith('01') && /Bonneville/.test(p.owner_operator)) p.category = 'BPA interconnected corridor'
    if (p.owner_operator === 'OpenStreetMap (PSE Service Area)') delete p.owner_operator
    if (p.owner_operator === 'Pugeg Sound Energy') p.owner_operator = 'Puget Sound Energy'
    features.push({ type: 'Feature', properties: p, geometry })
  }
  // Independent, lossless gzip parts bound memory during parallel downloads.
  const parts = []
  function pack(rows) {
    const data = gzipSync(JSON.stringify({ type: 'FeatureCollection', features: rows }), { level: 8 })
    if (data.length > 460 * 1024 && rows.length > 1) {
      const mid = Math.floor(rows.length / 2)
      pack(rows.slice(0, mid))
      pack(rows.slice(mid))
      return
    }
    const file = id + '.' + (parts.length + 1) + '.geojson.gz'
    writeFileSync(join(out, file), data)
    parts.push({ file, bytes: data.length })
  }
  pack(features)
  inventory.push({ id, original, count: features.length, parts })
  console.log(
    id,
    original,
    features.length,
    parts.length,
    parts.reduce((n, p) => n + p.bytes, 0),
  )
}
writeFileSync(
  join(out, 'manifest.json'),
  JSON.stringify({ generated_at, scope, crs, layers: inventory }, null, 2) + '\n',
)
