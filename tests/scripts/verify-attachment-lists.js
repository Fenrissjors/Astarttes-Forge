// Run from the repository root with node tests/scripts/verify-attachment-lists.js
const assert = require('node:assert/strict');
global.window = global;
require('../../src/libraries/attachments/attachment-library.js');
const {parseDescription, matches} = window.ATTACHMENT_LIBRARY;
const parse = list => parseDescription('This model can be attached to the following units:\u00a0'+list);
const hosts = ['Lokhust Destroyers','Immortals','Doomsday Ark'];
const eligible = list => hosts.filter(host => parse(list).some(name => matches(name,host)));
assert.deepEqual(eligible('LOKHUST DESTROYERS,\u00a0LOKHUST HEAVY DESTROYERS'),[hosts[0]]);
assert.deepEqual(eligible('IMMORTALS, NECRON WARRIORS'),[hosts[1]]);
assert.deepEqual(parse('\n■ COMPANY HEROES, CRUSADER SQUAD\r\n■ Other Unit\nYou can attach this model, if eligible.'),
  ['COMPANY HEROES','CRUSADER SQUAD','Other Unit']);
assert.deepEqual(parse('Alpha (A, B), Beta, • Gamma, beta,'),['Alpha (A, B)','beta','Gamma']);
assert.deepEqual(parseDescription('A different rule: Immortals, Doomsday Ark'),[]);
assert.deepEqual(eligible('LOKHUST HEAVY DESTROYERS'),[]);
console.log('PASS: inline and bulleted attachment lists');
assert.deepEqual(parseDescription('- **Restriction:** Support: can join **BOYZ**, **BREAKA BOYZ**, **NOBZ**\n- **Result:** this model may be attached'),['BOYZ','BREAKA BOYZ','NOBZ']);
assert.deepEqual(parseDescription('- **Restriction:** attachable to **^^Beast Snagga Boyz^^** units only'),['Beast Snagga Boyz']);
assert.deepEqual(parseDescription('Attach target (optional): **WARBIKERS**'),['WARBIKERS']);
assert.deepEqual(parseDescription('- **Restriction:** Leader\n- **Select:** an IMMORTALS, LYCHGUARD or NECRON WARRIORS unit to join'),['IMMORTALS','LYCHGUARD','NECRON WARRIORS']);
assert.deepEqual(parseDescription('Attachment is possible solely onto LOKHUST DESTROYERS or LOKHUST HEAVY DESTROYERS.'),['LOKHUST DESTROYERS','LOKHUST HEAVY DESTROYERS']);
assert.deepEqual(parseDescription('- **Restriction:** attaches to: SKORPEKH DESTROYERS'),['SKORPEKH DESTROYERS']);
assert.deepEqual(parseDescription('- **Select:** 1 enemy unit or model'),[]);
assert.deepEqual(parse('Alpha (A or B), Beta or Gamma'),['Alpha (A or B)','Beta','Gamma']);
console.log('PASS compact host lists and qualifiers');
