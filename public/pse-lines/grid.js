import { setupAddressSearch } from './address.js'
import { indexFeature, intersects, nearby, nearest, circuits } from './geometry.js'

const $ = (id) => document.getElementById(id)
function element(tag, text) {
  const el = document.createElement(tag)
  if (text != null) el.textContent = text
  return el
}
const root = '/data/pse-infrastructure/'
const mobile = matchMedia('(max-width: 850px)')
const map = L.map('map', { zoomControl: false, maxZoom: 19, minZoom: 6 }).setView([47.64, -122], 8)
L.control.zoom({ position: 'bottomright' }).addTo(map)
const panes = [
  ['00', 'Service area', '#008569', 300],
  ['01', 'HV transmission', '#cb273c', 450],
  ['02', 'Distribution feeders', '#154bd5', 430],
  ['03', 'Residential overhead', '#067886', 410],
  ['04', 'Underground & vaults', '#7939b4', 390],
  ['05a', 'Easements & ROW', '#a36b07', 360],
  ['05b', 'PSE parcel candidates', '#bd4079', 330],
  ['06', 'Substations', '#132c4b', 470],
]
const layers = panes.map(([id, title, color, z]) => {
  const pane = 'grid-' + id
  const el = map.createPane(pane)
  el.style.zIndex = z
  // Stacked canvases must not eat clicks for lower layers.
  el.style.pointerEvents = 'none'
  return {
    id,
    title,
    color,
    z,
    pane,
    shown: new Map(),
    group: L.layerGroup(),
    renderer: L.canvas({ pane, padding: L.Browser.retina ? 0.15 : 0.5 }),
  }
})
const [area, hv, feeders, , ug, easements, parcels, subs] = layers
const reference = map.createPane('reference')
reference.style.zIndex = 520
reference.style.pointerEvents = 'none'
const tile = (name, options = {}) =>
  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/' + name + '/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, ...options },
  )
const labels = tile('Canvas/World_Light_Gray_Reference', { maxNativeZoom: 16, pane: 'reference' })
const bases = [
  L.layerGroup([
    tile('Canvas/World_Light_Gray_Base', { maxNativeZoom: 16, attribution: 'Tiles © Esri, DeLorme, NAVTEQ' }),
    labels,
  ]),
  tile('World_Topo_Map', { attribution: 'Tiles © Esri, USGS, NOAA' }),
  L.layerGroup([
    tile('World_Imagery', { attribution: 'Tiles © Esri, Maxar, Earthstar Geographics' }),
    labels,
  ]),
]
map.attributionControl.addAttribution(
  '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
)
bases[0].addTo(map)
const all = [
  [46.36, -123.45],
  [49.05, -120.22],
]
function expanded(open) {
  $('panel').hidden = !open
  $('panelToggle').setAttribute('aria-expanded', String(open))
}
function pad() {
  return {
    paddingTopLeft: [$('panel').hidden || mobile.matches ? 18 : $('panel').offsetWidth + 36, 76],
    paddingBottomRight: [28, 40],
    animate: false,
  }
}
function full() {
  if (mobile.matches) expanded(false)
  map.closePopup()
  map.fitBounds(all, pad())
  $('county').value = ''
}
expanded(!mobile.matches)
full()
$('panelToggle').onclick = () => expanded($('panel').hidden)
$('hide').onclick = () => {
  expanded(false)
  $('panelToggle').focus()
}
$('fit').onclick = full
mobile.onchange = () => expanded(!mobile.matches)
function press(buttons, selected) {
  for (const b of buttons) b.setAttribute('aria-pressed', String(b === selected))
}
Array.from($('base').children).forEach(
  (b, i) =>
    (b.onclick = () => {
      bases.forEach((base) => map.removeLayer(base))
      bases[i].addTo(map)
      press($('base').children, b)
    }),
)
function preferences(size, contrast) {
  document.documentElement.style.fontSize = ['93.75%', '100%', '118.75%'][size] || '100%'
  press($('sizes').children, $('sizes').children[size])
  document.documentElement.classList.toggle('hc', contrast)
  $('contrast').setAttribute('aria-pressed', String(contrast))
  map.invalidateSize()
}
Array.from($('sizes').children).forEach(
  (b, i) => (b.onclick = () => preferences(i, document.documentElement.classList.contains('hc'))),
)
$('contrast').onclick = () =>
  preferences(
    Array.from($('sizes').children).findIndex((b) => b.getAttribute('aria-pressed') === 'true'),
    !document.documentElement.classList.contains('hc'),
  )
$('close').onclick = () => $('sources').close()
$('info').onclick = () => $('sources').showModal()
window.lucide.createIcons()
let timer
function status(message) {
  clearTimeout(timer)
  $('status').textContent = message
  $('status').hidden = !message
  if (message)
    timer = setTimeout(() => {
      $('status').hidden = true
    }, 6000)
}
async function get(url) {
  const res = await fetch(url)
  if (!res.ok) throw Error('Unavailable map resource')
  return res
}
async function readPart({ file }) {
  const bytes = await (await get(root + file)).arrayBuffer()
  // Some hosts already decode Content-Encoding: gzip.
  const raw = new Uint8Array(bytes)
  const response =
    raw[0] === 31 && raw[1] === 139
      ? new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
      : new Response(bytes)
  const data = await response.json()
  return data.features.map(indexFeature)
}
const bpa = (p) => p.owner_operator?.includes('Bonneville')
let includeBPA = false
const available = (layer, row) => layer !== hv || includeBPA || !bpa(row.feature.properties)
function count(layer) {
  const value =
    layer === hv && layer.rows ? layer.rows.filter((r) => available(hv, r)).length : layer.meta.count
  layer.count.textContent = value.toLocaleString('en-US')
}
function load(layer) {
  if (!layer.promise) {
    layer.label.setAttribute('aria-busy', 'true')
    layer.promise = Promise.all(layer.meta.parts.map(readPart))
      .then((parts) => {
        const rows = parts.flat()
        if (rows.length !== layer.meta.count) throw Error('Incomplete layer')
        layer.rows = rows
        count(layer)
        return rows
      })
      .catch((error) => {
        layer.promise = null
        layer.count.textContent = 'Retry'
        throw error
      })
      .finally(() => layer.label.removeAttribute('aria-busy'))
  }
  return layer.promise
}
let selected = null
function style(layer, row) {
  const p = row.feature.properties
  const color = layer === hv && bpa(p) ? '#b54c11' : layer.color
  return {
    pane: layer.pane,
    renderer: layer.renderer,
    interactive: false,
    color: layer === subs ? '#fff' : color,
    fillColor: color,
    weight: layer === hv ? 2.6 : layer === area ? 1.4 : layer === feeders ? 2 : 1.65,
    fillOpacity: layer === area ? 0.1 : layer === subs || layer === ug ? 0.96 : 0.26,
    radius: layer === subs ? 5 : 3.5,
    opacity: 0.9,
    dashArray: layer === ug ? '5 4' : null,
  }
}
function draw(layer) {
  if (!layer.input?.checked || !layer.rows) return
  const bounds = map.getBounds().pad(0.25)
  const view = [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]
  // Keep parsed geometries cached. Only project features in the padded viewport.
  for (const row of layer.rows) {
    const visible = intersects(row.box, view) && available(layer, row)
    const shape = layer.shown.get(row)
    if (!visible && shape) {
      layer.group.removeLayer(shape)
      layer.shown.delete(row)
    } else if (visible && !shape) {
      const opts = style(layer, row)
      const path = L.GeoJSON.geometryToLayer(row.feature, {
        ...opts,
        pointToLayer: (_, ll) => L.circleMarker(ll, opts),
      })
      layer.shown.set(row, path)
      layer.group.addLayer(path)
    }
  }
  if (layer === feeders && selected) highlight(selected)
  if (!map.hasLayer(layer.group)) layer.group.addTo(map)
}
function highlight(row) {
  const shape = feeders.shown.get(row)
  if (shape) shape.setStyle({ color: '#0024a5', weight: 5, opacity: 1 }).bringToFront()
}
map.on('moveend', () =>
  layers.forEach((layer) => {
    if (!layer.input?.checked && layer.shown.size) {
      layer.group.clearLayers()
      layer.shown.clear()
    } else draw(layer)
  }),
)
async function toggle(layer, on) {
  layer.input.checked = on
  if (layer === hv) $('owner').disabled = !on
  if (!on) {
    map.getPane(layer.pane).hidden = true
    // Keep the canvas for an immediate toggle, release paths once the view changes.
    map.closePopup()
    return
  }
  try {
    await load(layer)
    if (!layer.input.checked) return
    map.getPane(layer.pane).hidden = false
    draw(layer)
  } catch {
    layer.input.checked = false
    if (layer === hv) $('owner').disabled = true
    status(layer.title + ' could not load. Switch it on to retry.')
  }
}
function control(layer) {
  const label = (layer.label = element('label'))
  label.className = 'row'
  const swatch = element('i')
  swatch.style.setProperty('--color', layer.color)
  const input = (layer.input = element('input'))
  input.type = 'checkbox'
  input.setAttribute('aria-label', layer.title)
  input.onchange = () => toggle(layer, input.checked)
  layer.count = element('small')
  count(layer)
  label.append(swatch, element('span', layer.title), layer.count, input)
  $('layers').append(label)
  if (layer === hv) {
    const owner = element('select')
    owner.id = 'owner'
    owner.setAttribute('aria-label', 'Transmission owner')
    owner.add(new Option('PSE owned only', 'pse'))
    owner.add(new Option('PSE + BPA interconnected corridors', 'all'))
    owner.onchange = () => {
      includeBPA = owner.value === 'all'
      owner.style.borderLeft = includeBPA ? '5px solid #b54c11' : ''
      count(hv)
      map.closePopup()
      draw(hv)
    }
    $('layers').append(owner)
  }
}
function popup(position, content) {
  if (mobile.matches) expanded(false)
  const inset = pad()
  return L.popup({
    maxWidth: Math.min(310, window.innerWidth - 78),
    maxHeight: Math.max(120, map.getSize().y - 180),
    autoPanPaddingTopLeft: inset.paddingTopLeft,
    autoPanPaddingBottomRight: inset.paddingBottomRight,
  })
    .setLatLng(position)
    .setContent(content)
    .openOn(map)
}
function describe(row) {
  const p = row.feature.properties
  const box = element('div')
  box.append(element('h3', p.category))
  const fields = element('dl')
  for (const [key, label] of Object.entries({
    feeder_id: 'Feeder',
    substation: 'Substation',
    region: 'Region',
    service_type: 'Service',
    line_name: 'Line',
    owner_operator: 'Operator / label',
    voltage_kv: 'Voltage',
    max_voltage_kv: 'Max voltage',
    voltage: 'Voltage (V)',
    county: 'County',
    recording_ref: 'Recording',
    parcel_id: 'Parcel',
    land_use: 'Use',
    pse_id: 'Vault ID',
    facility_type: 'Type',
    status: 'Status',
    source: 'Source',
  }))
    if (p[key]) fields.append(element('dt', label), element('dd', p[key]))
  box.append(fields)
  return box
}
map.on('click', ({ latlng }) => {
  const point = map.latLngToContainerPoint(latlng)
  const radius = map.distance(latlng, map.containerPointToLatLng(point.add([9, 0])))
  const hits = [...layers]
    .sort((a, b) => b.z - a.z)
    .flatMap((l) =>
      l.input?.checked ? nearby(Array.from(l.shown.keys()), [latlng.lng, latlng.lat], radius) : [],
    )
  if (!hits.length) return
  let i = 0
  function show() {
    const box = describe(hits[i].row)
    if (hits.length > 1) {
      const next = element('button', 'Next feature · ' + (i + 1) + ' of ' + hits.length)
      next.onclick = () => {
        i = (i + 1) % hits.length
        show()
      }
      box.append(next)
    }
    popup(latlng, box)
  }
  show()
})
function focusCircuit(row) {
  if (mobile.matches) expanded(false)
  if (selected) feeders.shown.get(selected)?.setStyle(style(feeders, selected))
  selected = row
  const [w, s, e, n] = row.box
  const bounds = L.latLngBounds([s, w], [n, e])
  map.fitBounds(bounds, { ...pad(), maxZoom: 16 })
  draw(feeders)
  popup(bounds.getCenter(), describe(row))
}
let searchVersion = 0
$('query').oninput = () => {
  searchVersion++
  $('results').replaceChildren()
}
$('search').onsubmit = async (event) => {
  event.preventDefault()
  const query = $('query').value.trim()
  if (!query || !feeders.input) return
  const version = ++searchVersion
  const results = $('results')
  results.textContent = 'Loading circuits…'
  await toggle(feeders, true)
  if (version !== searchVersion) return
  if (!feeders.input.checked) {
    results.textContent = 'Search again to load feeders.'
    return
  }
  const matches = circuits(feeders.rows, query)
  results.textContent = matches.length
    ? matches.length + (matches.length === 1 ? ' matching circuit' : ' matching circuits')
    : 'No match. Try a region or substation.'
  if (matches.length === 1) {
    focusCircuit(matches[0])
    return
  }
  for (const row of matches) {
    const p = row.feature.properties
    const b = element(
      'button',
      [p.feeder_id, p.substation, p.region, p.voltage_kv].filter(Boolean).join(' · '),
    )
    b.type = 'button'
    b.onclick = async () => {
      await toggle(feeders, true)
      if (feeders.input.checked) focusCircuit(row)
    }
    results.append(b)
  }
}

let marker,
  lookup,
  sequence = 0
function distanceText(meters) {
  return meters < 160 ? Math.round(meters / 0.3048) + ' ft' : (meters / 1609.344).toFixed(1) + ' mi'
}

async function locate({ lng, lat, county }) {
  if (
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -125 ||
    lng > -116.8 ||
    lat < 45.5 ||
    lat > 49.1
  )
    return
  const ticket = ++sequence
  searchVersion++
  $('results').replaceChildren()
  $('query').value = ''
  if (selected) feeders.shown.get(selected)?.setStyle(style(feeders, selected))
  selected = null
  $('county').value = ''
  const pos = [lat, lng]
  lookup = { lng, lat, county }
  $('locate').hidden = false
  if (mobile.matches) expanded(false)
  marker?.remove()
  map.setView(pos, 15, { animate: false })
  marker = L.circleMarker(pos, {
    pane: 'markerPane',
    bubblingMouseEvents: false,
    radius: 7,
    color: '#fff',
    fillColor: '#071c34',
    fillOpacity: 1,
    weight: 3,
  }).addTo(map)
  const box = element('div')
  box.append(element('h3', 'Lookup point · ' + county + ' County'))
  const line = element('p', 'Checking nearby feeders…')
  const station = element('p', 'Checking mapped substations…')
  const coverage = element('p', 'Checking coverage…')
  const disclaimer = element('p', 'Distance alone cannot confirm what serves this address.')
  const actions = element('div')
  actions.className = 'lookup-actions'
  box.append(line, station, actions, disclaimer, coverage)
  const open = () => popup(pos, box)
  marker.on('click', open)
  const detail = open()
  await Promise.all([
    toggle(feeders, true),
    toggle(subs, true),
    load(area).catch(() => null),
    load(easements).catch(() => null),
  ])
  if (sequence !== ticket) return
  const point = [lng, lat]
  if (area.rows && !nearby(area.rows, point, 0).length) {
    disclaimer.textContent =
      'Outside the mapped PSE electric service area. Nearby equipment may serve other utilities.'
    disclaimer.className = 'coverage-alert'
  }
  const closest = nearest(feeders.rows, point)
  if (closest) {
    const p = closest.row.feature.properties
    selected = closest.row
    highlight(selected)
    line.replaceChildren(
      element('strong', 'Nearest mapped feeder · ' + p.feeder_id),
      ' · ' + distanceText(closest.meters) + ' away. The feeder record lists ' + p.substation + ' substation.',
    )
    const show = element('button', 'Show feeder')
    show.onclick = async () => {
      await toggle(feeders, true)
      if (sequence === ticket && feeders.input.checked) focusCircuit(closest.row)
    }
    actions.append(show)
  } else line.textContent = 'Feeder data unavailable. Retry with the location button.'
  // A station point is independent of a circuit’s named source substation.
  const closestStation = nearest(subs.rows, point)
  if (closestStation) {
    const row = closestStation.row
    const p = row.feature.properties
    const [x, y] = row.feature.geometry.coordinates
    station.replaceChildren(
      element('strong', 'Nearest mapped substation'),
      ' · ' +
        distanceText(closestStation.meters) +
        ' away' +
        (p.max_voltage_kv ? ' · ' + p.max_voltage_kv : '') +
        '. Name unavailable.',
    )
    const show = element('button', 'Show substation')
    show.onclick = async () => {
      await toggle(subs, true)
      if (sequence !== ticket || !subs.input.checked) return
      map.setView([y, x], 16, { animate: false })
      const info = describe(row)
      const back = element('button', 'Back to lookup')
      back.onclick = () => locate(lookup)
      info.append(back)
      popup([y, x], info)
    }
    actions.append(show)
  } else station.textContent = 'Substation data unavailable. Retry with the location button.'
  const records = easements.rows && nearby(easements.rows, [lng, lat], 0)
  const matches = records?.filter((hit) => hit.row.feature.properties.source.startsWith('Pierce County'))
  coverage.textContent =
    county !== 'Pierce'
      ? 'County easement polygons unavailable here.'
      : !records
        ? 'Easement data could not load.'
        : matches.length
          ? 'Pierce County polygon at this point. ' +
            matches
              .map(({ row }) =>
                [row.feature.properties.category, row.feature.properties.recording_ref]
                  .filter(Boolean)
                  .join(' · '),
              )
              .join(', ')
          : 'No Pierce County easement polygon at this point. Check recorded deeds.'
  if (records?.length > matches?.length)
    coverage.textContent += ' A generalized right-of-way overlaps this point.'
  if (detail.isOpen()) detail.update()
}
$('locate').onclick = () => locate(lookup)

function connect() {
  const key = location.hash.slice(1)
  if (!/^[a-f0-9-]{36}$/.test(key) || !('BroadcastChannel' in window)) return
  history.replaceState(null, '', location.pathname)
  let lastPoint
  const channel = new BroadcastChannel('pse-lines-' + key)
  channel.onmessage = ({ data }) => {
    if (data.type !== 'lookup') return
    preferences(data.size, data.contrast)
    if (data.point && (lastPoint?.lat !== data.point.lat || lastPoint?.lng !== data.point.lng)) {
      lastPoint = data.point
      locate(data.point)
    }
  }
  channel.postMessage('ready')
  window.addEventListener('pagehide', () => channel.close(), { once: true })
}
async function init() {
  const meta = await (await get(root + 'manifest.json')).json()
  for (const layer of layers) {
    layer.meta = meta.layers.find((m) => m.id.startsWith(layer.id + '_'))
    control(layer)
  }
  toggle(area, true)
  toggle(hv, true)
  setupAddressSearch(locate)
  connect()
  const date = meta.generated_at.slice(0, 10)
  $('notes').append(element('p', 'Bundle date · ' + date + ' · ' + meta.scope))
  const notes = await (await get('./coverage.json')).json()
  for (const [title, body, label, url] of notes) {
    const para = element('p', body + ' ')
    if (url) {
      const link = element('a', label + ' ↗')
      link.href = url
      link.target = '_blank'
      link.rel = 'noreferrer'
      para.append(link)
    }
    if (title === 'Parcel candidates')
      para.append(
        ' Retained ' +
          parcels.meta.count +
          ' of ' +
          parcels.meta.original +
          ' records. Excluded ' +
          (parcels.meta.original - parcels.meta.count) +
          '.',
      )
    $('notes').append(element('h3', title), para)
  }
  const counties = await (await get('./data/pse_counties.json')).json()
  for (const county of counties.filter((c) => !['lewis', 'snohomish'].includes(c.id))) {
    $('county').add(new Option(county.name, county.id))
  }
  $('county').onchange = () => {
    const item = counties.find((c) => c.id === $('county').value)
    if (mobile.matches) expanded(false)
    if (item) map.fitBounds(item.bounds, pad())
    else full()
  }
}
init().catch(() => {
  $('status').hidden = false
  $('status').textContent = 'Map resources unavailable. Reload to try again.'
})
