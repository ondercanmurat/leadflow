'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {seed, sample, apply, messages, csv} = require('./flow.js')

test('routes an enquiry to a designer and prepares two message previews', () => {
  const result = apply(seed(), 'enquire', sample)
  const [lead] = result.rows
  assert.equal(result.result, 'created')
  assert.equal(result.rows.length, 5)
  assert.equal(lead.owner, 'Amelia Grant')
  assert.match(messages(lead).receipt, /Hi Olivia,/)
  assert.match(messages(lead).alert, /Amelia Grant/)
})

test('an identical resubmission preserves the booking and record ID', () => {
  const first = apply(seed(), 'enquire', sample)
  const booked = apply(first.rows, 'status', {id:first.id, status:'Booked'})
  const repeat = apply(booked.rows, 'enquire', {...sample, email:' '+sample.email.toUpperCase()+' '})
  assert.equal(repeat.result, 'duplicate')
  assert.equal(repeat.id, first.id)
  assert.deepEqual(repeat.rows, booked.rows)
})

test('a revised request reopens the same contact and changes the owner', () => {
  const first = apply(seed(), 'enquire', sample, 100)
  const revised = apply(first.rows, 'enquire', {...sample, service:'Planting design'}, 200)
  assert.equal(revised.result, 'updated')
  assert.equal(revised.id, first.id)
  assert.equal(revised.rows.length, first.rows.length)
  assert.equal(revised.rows[0].owner, 'Henry Lin')
  assert.match(messages(revised.rows[0]).title, /Updated enquiry/)
})

test('invalid fields and invalid transitions are rejected', () => {
  for (const field of ['service','email','budget','name']) {
    assert.equal(apply([], 'enquire', {...sample,[field]:''}).field, field)
  }
  assert.ok(apply([], 'enquire', {...sample,service:'__proto__'}).error)
  assert.ok(apply(seed(), 'status', {id:1,status:'Unknown'}).error)
})

test('CSV quotes embedded delimiters and protects formula-like values', () => {
  const data = apply([], 'enquire', {...sample,notes:'=SUM(1,2) "demo"'})
  assert.ok(csv(data.rows).includes('"\'=SUM(1,2) ""demo"""'))
})
