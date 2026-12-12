import assert from 'node:assert/strict'
import test from 'node:test'
import { nativeDraftModel, parseDraftResult } from '../lib/quick-draft.js'

test('a cancelled draft picker must not start provider discovery or silently return an empty list', async () => {
  let calls = 0
  const model = nativeDraftModel({
    listProviders() { calls++; return [{ id: 'one' }] },
    async listModels() { calls++; return [] },
  })
  const cancel = new AbortController()
  cancel.abort(new Error('picker closed'))
  await assert.rejects(model.routes(cancel.signal), /picker closed/)
  assert.equal(calls, 0)
})

test('cancellation during model discovery propagates, but a broken provider alone is isolated', async () => {
  const cancel = new AbortController()
  const model = nativeDraftModel({
    listProviders: () => [{ id: 'good' }, { id: 'bad' }],
    async listModels(name) {
      if (name === 'good') return [{ id: 'test' }]
      throw new Error('not configured')
    },
  })
  assert.deepEqual((await model.routes()).map(row => row.model), ['test'])
  const pending = model.routes(cancel.signal)
  cancel.abort(new Error('closed during load'))
  await assert.rejects(pending, /closed during load/)
})

test('draft field limits never leave a partial Unicode character', () => {
  const prefix = '中'.repeat(249)
  const fields = parseDraftResult(JSON.stringify({ summary: prefix + '😀', location: prefix + '𠮷' }))
  assert.equal(fields.summary, prefix)
  assert.equal(fields.location, prefix)
  assert.equal(parseDraftResult(JSON.stringify({ summary: '中'.repeat(248) + '😀' })).summary.length, 250)
})
