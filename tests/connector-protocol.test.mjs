import assert from 'node:assert/strict'
import { test } from 'node:test'
import { driverMessageSchema, invocationSchema } from '../scripts/connector-preview/protocol.mjs'

test('connector calls preserve keyed arguments and reject extra routing fields', () => {
  const call = {
    connectorId: 'example',
    actionName: 'lookup',
    arguments: { limit: 3, filters: { names: ['one', 'two'] }, cursor: null },
  }
  assert.deepEqual(invocationSchema.parse(call), call)
  assert.equal(invocationSchema.safeParse({ ...call, arguments: [] }).success, false)
  assert.equal(invocationSchema.safeParse({ ...call, accountId: 'other' }).success, false)
})

test('connector responses preserve keyed results and reject non-object payloads', () => {
  const response = {
    jsonrpc: '2.0',
    id: '7e91200e-15ed-432b-b66a-2cc81d073fc1',
    result: { content: [{ type: 'text', text: 'example' }], isError: false },
  }
  assert.deepEqual(driverMessageSchema.parse(response), response)
  assert.equal(driverMessageSchema.safeParse({ ...response, result: null }).success, false)
})
