// WGS84 positions are [longitude, latitude]. Distances are local approximations,
// only used for short-range selection and nearby features, never parcel surveys.
export function indexFeature(feature) {
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  function extend(c) {
    if (Array.isArray(c[0])) return c.forEach(extend)
    box[0] = Math.min(box[0], c[0])
    box[1] = Math.min(box[1], c[1])
    box[2] = Math.max(box[2], c[0])
    box[3] = Math.max(box[3], c[1])
  }
  extend(feature.geometry.coordinates)
  return { feature, box }
}

export function intersects([w, s, e, n], [left, bottom, right, top]) {
  return w <= right && e >= left && s <= top && n >= bottom
}

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside
  }
  return inside
}

export function contains({ type, coordinates }, point) {
  const polygons = type === 'MultiPolygon' ? coordinates : [coordinates]
  return polygons.some(
    ([outer, ...holes]) => insideRing(point, outer) && !holes.some((h) => insideRing(point, h)),
  )
}

export function nearby(rows, point, meters) {
  const [x, y] = point,
    my = 111200,
    mx = my * Math.cos((y * Math.PI) / 180)
  const range = [x - meters / mx, y - meters / my, x + meters / mx, y + meters / my]
  function distance({ type, coordinates: c }) {
    if (type === 'Point') return Math.hypot((c[0] - x) * mx, (c[1] - y) * my)
    if (type.endsWith('Polygon')) return contains({ type, coordinates: c }, point) ? 0 : Infinity
    let best = Infinity
    for (const line of type === 'MultiLineString' ? c : [c]) {
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i]
        const ax = (a[0] - x) * mx,
          ay = (a[1] - y) * my
        const dx = (b[0] - a[0]) * mx,
          dy = (b[1] - a[1]) * my
        const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
        best = Math.min(best, (ax + dx * t) ** 2 + (ay + dy * t) ** 2)
      }
    }
    return Math.sqrt(best)
  }
  return rows
    .filter((r) => intersects(r.box, range))
    .map((row) => ({ row, meters: distance(row.feature.geometry) }))
    .filter((hit) => hit.meters <= meters)
    .sort((a, b) => a.meters - b.meters)
}

export function circuits(rows, query) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const rank = ({ feature: { properties: p } }) => {
    const id = p.feeder_id.toLowerCase()
    if (id === q) return 0
    if (id.startsWith(q)) return 1
    return [id, p.substation, p.region].some((s) => s?.toLowerCase().includes(q)) ? 2 : 3
  }
  return rows.filter((r) => rank(r) < 3).sort((a, b) => rank(a) - rank(b))
}

// Increase the bounding window until it contains a measured hit. This avoids
// scanning every segment for typical searches and still handles rural addresses.
export function nearestSections(rows, point) {
  if (!rows?.length) return []
  for (const radius of [500, 2000, 8000, 32000, Infinity]) {
    const hits = nearby(rows, point, radius)
    const distance = hits[0]?.meters
    // Keep overlapping lines together, including ties at the search boundary.
    if (!Number.isFinite(distance) || distance + 0.01 > radius) continue
    return hits.filter((hit) => hit.meters <= distance + 0.01)
  }
  return []
}

// A feeder ID alone is not a key. PSE records a substation on each section.
export function feederSources(rows, point) {
  return nearestSections(rows, point).map(({ row, meters }) => {
    const { feeder_id: id, substation } = row.feature.properties
    const station = substation?.trim() || null
    const multiple = rows.some(
      ({ feature: { properties: p } }) =>
        p.feeder_id === id && p.substation?.trim() && p.substation.trim() !== station,
    )
    return { row, meters, id, station, multiple }
  })
}
