import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visit } from '../lib/client-counts.ts'
import { lookupRequest } from '../lib/lookup.ts'

function browser() {
  const flags = new Map()
  return { flags, getItem: key => flags.get(key), setItem: (key, value) => flags.set(key, value) }
}

test('first visit has no body, credentials or referrer and the only local value is a shared flag', async t => {
  const storage = browser()
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init])
    return Response.json({ firstVisits: 12, addresses: 3 })
  })
  assert.deepEqual(await visit(storage), { firstVisits: 12, addresses: 3 })
  assert.deepEqual([...storage.flags], [['wa-power-visitor-v1', '1']])
  await visit(storage)
  await visit({ getItem: () => null, setItem() { throw Error('blocked') } })
  assert.deepEqual(calls.map(([, init]) => init.method), ['POST', 'GET', 'GET'])
  for (const [url, init] of calls) {
    assert.equal(url, '/api/counts')
    assert.equal(init.body, undefined)
    assert.equal(init.credentials, 'omit')
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.deepEqual(init.headers, init.method === 'POST' ? { 'X-WAPower-Visit': '1' } : {})
  }
})

test('unavailable counts never become a fabricated zero or a completed first visit', async t => {
  const storage = browser()
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  await assert.rejects(visit(storage))
  assert.notEqual(storage.getItem('wa-power-visitor-v1'), '1')
})

test('only validated submissions trigger a count, without disclosing the input to the counter', async () => {
  const calls = []
  const count = async (...args) => { calls.push(args) }
  const body = { street: 'Example', city: 'Example', zip: '98052' }
  const submit = (data, callback = count) => lookupRequest(new Request('https://example.org/api/lookup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  }), async () => Response.json({ result: { addressMatches: [] } }), new Date(), callback)
  assert.equal((await submit({ ...body, zip: '' })).status, 400)
  assert.deepEqual(calls, [])
  assert.equal((await submit(body)).status, 422)
  assert.equal((await submit(body)).status, 422)
  assert.deepEqual(calls, [[], []])
  assert.equal((await submit(body, async () => { throw Error('no database') })).status, 422)
})
