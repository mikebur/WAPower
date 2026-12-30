import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { zipSync } from 'fflate'

const data = 'public/data/pse-infrastructure/'
const xml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
const coords = (points) => points.map(([x, y]) => x + ',' + y).join(' ')

// KML uses counterclockwise shells and clockwise holes, even when the source
// polygons arrive in the opposite winding order.
function boundary(ring, index) {
  const tag = index ? 'innerBoundaryIs' : 'outerBoundaryIs'
  const area = ring.slice(1).reduce((a, [x, y], i) => a + ring[i][0] * y - ring[i][1] * x, 0)
  const points = area < 0 === Boolean(index) ? ring : ring.toReversed()
  return (
    '<' + tag + '><LinearRing><coordinates>' + coords(points) + '</coordinates></LinearRing></' + tag + '>'
  )
}
function geometry(type, c) {
  if (type.startsWith('Multi')) {
    return '<MultiGeometry>' + c.map((part) => geometry(type.slice(5), part)).join('') + '</MultiGeometry>'
  }
  if (type === 'Polygon') return '<Polygon>' + c.map(boundary).join('') + '</Polygon>'
  if (type === 'Point') return '<Point><coordinates>' + coords([c]) + '</coordinates></Point>'
  if (type === 'LineString') return '<LineString><coordinates>' + coords(c) + '</coordinates></LineString>'
  throw Error('Unsupported KML geometry ' + type)
}
function placemark({ properties: p, geometry: g }) {
  const name = p.feeder_id || p.line_name || p.parcel_id || p.recording_ref || p.pse_id || p.category
  const style = p.category === 'BPA interconnected corridor' ? 'bpa' : 'layer'
  const fields = Object.entries(p)
    .map(([key, val]) => '<Data name="' + xml(key) + '"><value>' + xml(val) + '</value></Data>')
    .join('')
  return (
    '<Placemark><name>' +
    xml(name) +
    '</name><styleUrl>#' +
    style +
    '</styleUrl><ExtendedData>' +
    fields +
    '</ExtendedData>' +
    geometry(g.type, g.coordinates) +
    '</Placemark>'
  )
}

// KML colors are AABBGGRR. Keep the download independent of live tiles,
// browser state, lookup data, and the upstream unfiltered parcel inventory.
const colors = {
  '00': '698500',
  '01': '3c27cb',
  '02': 'd54b15',
  '03': '867806',
  '04': 'b43979',
  '05a': '076ba3',
  '05b': '7940bd',
  '06': '4b2c13',
}
export function gridArchive() {
  const { generated_at, layers } = JSON.parse(readFileSync(data + 'manifest.json', 'utf8'))
  const files = {}
  for (const { id, parts, count } of layers) {
    const color = colors[id.split('_')[0]]
    if (!color) throw Error('Missing KML style for ' + id)
    const rows = parts.flatMap(({ file }) => JSON.parse(gunzipSync(readFileSync(data + file))).features)
    if (rows.length !== count) throw Error('Incomplete KML layer ' + id)
    const title = id
      .replace(/^[^_]+_/, '')
      .replace('owned_leased', 'and_bpa_corridors')
      .replace('owned_utility_parcels', 'parcel_candidates')
      .replaceAll('_', ' ')
    const doc =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' +
      xml(title) +
      '</name>' +
      '<description>WA Power Accountability · ' +
      generated_at.slice(0, 10) +
      '. For reference only. Verify service, easements and ownership independently. ' +
      'Sources and limitations at https://wapower.hothousesoftware.com/pse-lines/ · ' +
      '© OpenStreetMap contributors https://www.openstreetmap.org/copyright</description>' +
      '<Style id="layer"><IconStyle><color>ff' +
      color +
      '</color><scale>0.65</scale></IconStyle>' +
      '<LabelStyle><scale>0</scale></LabelStyle><LineStyle><color>ff' +
      color +
      '</color><width>2</width></LineStyle>' +
      '<PolyStyle><color>40' +
      color +
      '</color></PolyStyle></Style>' +
      '<Style id="bpa"><LineStyle><color>ff114cb5</color><width>2</width></LineStyle></Style>' +
      rows.map(placemark).join('') +
      '</Document></kml>'
    files[
      id.replace('owned_leased', 'and_bpa_corridors').replace('owned_utility_parcels', 'parcel_candidates') +
        '.kml'
    ] = Buffer.from(doc)
  }
  return zipSync(files, { mtime: new Date(2026, 0, 1), level: 6 })
}
