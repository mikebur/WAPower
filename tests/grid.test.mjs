import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { indexFeature, contains, nearby, nearest, circuits } from '../public/pse-lines/geometry.js'

const dir = 'public/data/pse-infrastructure/'
const inventory = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'))
function rows(id) {
  const meta = inventory.layers.find((l) => l.id.startsWith(id + '_'))
  return meta.parts.flatMap((part) => JSON.parse(gunzipSync(readFileSync(dir + part.file))).features)
}
test('local inventory counts and non-PSE parcel exclusions', () => {
  assert.deepEqual(
    inventory.layers.map((l) => l.count),
    [2, 853, 1190, 6202, 7494, 1310, 739, 568],
  )
  for (const layer of inventory.layers) assert.equal(rows(layer.id.split('_')[0]).length, layer.count)
  assert.equal(rows('01').filter((f) => f.properties.owner_operator.includes('Bonneville')).length, 88)
  assert.equal(rows('04').filter((f) => f.geometry.type === 'Point').length, 941)
  const parcels = rows('05b')
  assert.ok(
    parcels.every((f) => ['PSE name match', 'Puget Power name match'].includes(f.properties.owner_operator)),
  )
  assert.equal(new Set(parcels.map((f) => f.properties.county)).size, 8)
})
test('circuit search preserves ambiguous IDs and measures Redmond proximity', () => {
  const feeds = rows('02').map(indexFeature)
  assert.equal(circuits(feeds, 'redmond').length, 10)
  assert.equal(circuits(feeds, 'EBD').length, 147)
  assert.equal(circuits(feeds, 'red-23')[0].feature.properties.feeder_id, 'RED-23')
  assert.equal(new Set(feeds.map((r) => r.feature.properties.feeder_id)).size, 1133)
  const point = [-122.1314096, 47.6786344]
  const feeder = nearest(feeds, point)
  assert.equal(feeder.row.feature.properties.feeder_id, 'RED-25')
  assert.equal(feeder.row.feature.properties.substation, 'REDMOND')
  assert.ok(feeder.meters < 10)
  const station = nearest(rows('06').map(indexFeature), point)
  assert.equal(station.row.feature.properties.max_voltage_kv, '115 kV')
  assert.ok(station.meters > 1200 && station.meters < 1400)
  assert.equal(nearest([], point), null)
  assert.deepEqual(nearby(feeds, [-117.4, 47.66], 500), [])
})
test('shortest distance uses segment interiors and excludes polygon holes', () => {
  const road = indexFeature({
    geometry: {
      type: 'LineString',
      coordinates: [
        [-123, 48],
        [-122, 48],
      ],
    },
  })
  const [hit] = nearby([road], [-122.5, 48.001], 120)
  assert.equal(Math.round(hit.meters), 111)
  assert.equal(Math.round(nearest([road], [-122.5, 48.01]).meters), 1112)
  assert.equal(Math.round(nearest([road], [-122.5, 48.5]).meters), 55600)
  const polygon = {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
          [0, 0],
        ],
        [
          [1, 1],
          [2, 1],
          [2, 2],
          [1, 2],
          [1, 1],
        ],
      ],
    ],
  }
  assert.equal(contains(polygon, [1.5, 1.5]), false)
  assert.equal(contains(polygon, [3, 3]), true)
})
