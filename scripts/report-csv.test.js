import test from 'node:test';
import assert from 'node:assert/strict';
import { csvCell,evidenceCSV } from '../src/pages/Reports/csv.js';

test('CSV quotes embedded quotes, commas and newlines',()=>{
  assert.equal(csvCell('one,"two"\nthree'),'"one,""two""\nthree"');
});
test('CSV neutralizes formula prefixes even after whitespace',()=>{
  for(const value of ['=1+1','+CMD','-1+2','@SUM(A1)','\t=1+1','  =1+1']) assert.equal(csvCell(value).startsWith('"\''),true);
  assert.equal(csvCell('KA03AB1234'),'"KA03AB1234"');
});
test('Evidence CSV retains separate original and verified columns',()=>{
  const csv=evidenceCSV([{plate_text:'KA03OO1234',verified_plate:'KA03DO1234',review_status:'verified',review_version:1}]);
  assert.ok(csv.includes('"plate_text"')&&csv.includes('"verified_plate"'));
  assert.ok(csv.includes('"KA03OO1234"')&&csv.includes('"KA03DO1234"'));
});
