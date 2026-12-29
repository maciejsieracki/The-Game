'use strict';
const assert=require('node:assert/strict');
const {CIVS,cardNameFromText,resolveCivilizationChoice}=require('./defense.cjs');

const fixture=CIVS.map(name=>({name,visible:true,disabled:false}));
const greek=resolveCivilizationChoice(fixture,'GRECY');
const roman=resolveCivilizationChoice(fixture,'RZYMIANIE');
assert.equal(greek.name,'GRECY');
assert.equal(greek.index,0);
assert.equal(greek.validCount,8);
assert.equal(roman.name,'RZYMIANIE');
assert.equal(roman.index,1);
assert.equal(roman.validCount,8);
assert.equal(cardNameFromText('🏛\nGRECY'),'GRECY');
assert.equal(cardNameFromText('RZYMIANIE\nCywilizacja'),'RZYMIANIE');

const duplicate=fixture.map(x=>({...x}));
duplicate[7].name='GRECY';
assert.throws(()=>resolveCivilizationChoice(duplicate,'RZYMIANIE'),/CIV_DUPLICATE_PUBLIC_NAMES/);
assert.throws(()=>resolveCivilizationChoice(fixture,'UNLISTED'),/CIV_REQUEST_NOT_IN_PUBLIC_INVENTORY/);
assert.throws(()=>resolveCivilizationChoice(fixture.slice(0,7),'GRECY'),/CIV_VALID_CARD_COUNT/);

process.stdout.write(JSON.stringify({result:'PASS_OFFLINE_CIV_CHOICE_HELPERS',cases:['eight-exact-public-cards','first-choice-GRECY','second-choice-RZYMIANIE','duplicate-name-refused','out-of-inventory-name-refused','incomplete-card-list-refused'],chromeLaunched:false,productTouched:false,sendClicked:false})+'\n');
