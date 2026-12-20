// Run with: node --test javascript
const test = require('node:test');
const assert = require('node:assert');
const { FLIGHT, stateAt } = require('./flight.js');

test('she starts and ends on the ground, and cruises in between', () => {
  assert.equal(stateAt(-1).altitude, 0);
  assert.equal(stateAt(FLIGHT.length + 5).altitude, 0);
  assert.equal(stateAt(4).altitude, 11000);
});

test('the wheels are down whenever she is on the ground', () => {
  for (let p = 0; p <= FLIGHT.length - 1; p += .01) {
    const { altitude, gear } = stateAt(p);
    if (altitude === 0) assert.equal(gear, 1, `position ${p}`);
  }
});
