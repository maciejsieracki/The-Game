'use strict';

const fs = require('node:fs');
const { getFrozenTemplateFacts, verifyFrozenBuild } = require('../G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs');

const KEY = 'C22/MIG15/TASK01/G43/DEFENSE/MODAL-SUBSTITUTIONS/01';

function block(reason, details = {}) {
  return { verdict: 'BLOCK', reason, details };
}

// These guards require independent anchors. They never qualify a decision;
// even consistent anchors cannot replace a public shared modal ID.
function guardPartySubstitution({ expectedParty, rowParty, modalParty } = {}) {
  if (![expectedParty, rowParty, modalParty].every((v) => typeof v === 'string' && v.trim())) {
    return block('independent visible party anchor is missing');
  }
  if (rowParty !== expectedParty || modalParty !== expectedParty) {
    return block('party substitution conflicts with the independently captured party anchor', { expectedParty, rowParty, modalParty });
  }
  return block('party text is consistent but does not establish modal-to-inbox identity');
}

function guardTurnSubstitution({ visibleTurn, entryTurn, modalTurn } = {}) {
  const turns = [visibleTurn, entryTurn, modalTurn];
  if (!turns.every((v) => Number.isInteger(v) && v > 0)) {
    return block('independent selected-entry and modal turn anchors are missing', {
      visibleTurn: Number.isInteger(visibleTurn) ? visibleTurn : null,
      entryTurn: Number.isInteger(entryTurn) ? entryTurn : null,
      modalTurn: Number.isInteger(modalTurn) ? modalTurn : null,
    });
  }
  if (turns.some((v) => v !== visibleTurn)) {
    return block('scalar turn substitution conflicts with independent turn anchors', { visibleTurn, entryTurn, modalTurn });
  }
  return block('turn values are consistent but do not establish modal-to-inbox identity');
}

function guardRealTemplate(templateFacts, evidence = {}) {
  if (!templateFacts || templateFacts.modalCarriesInboxId !== true) {
    return block('real decision modal exposes no public shared inbox ID');
  }
  if (templateFacts.modalCarriesVisibleAmountField !== true) {
    return block('real decision modal exposes no structured amount field');
  }
  if (templateFacts.modalCarriesTurnField !== true) {
    return block('real decision modal exposes no turn field');
  }
  const party = guardPartySubstitution(evidence);
  if (party.verdict === 'BLOCK') return party;
  return guardTurnSubstitution(evidence);
}

function readPinnedTemplate() {
  const pin = verifyFrozenBuild();
  const source = fs.readFileSync(pin.path, 'utf8');
  return { pin, facts: getFrozenTemplateFacts(source) };
}

function runContractCheck() {
  const { pin, facts } = readPinnedTemplate();
  return {
    key: KEY,
    buildPin: pin,
    facts: {
      rowCarriesInboxId: facts.rowCarriesInboxId,
      modalCarriesInboxId: facts.modalCarriesInboxId,
      modalCarriesVisibleAmountField: facts.modalCarriesVisibleAmountField,
      modalCarriesTurnField: facts.modalCarriesTurnField,
    },
    result: guardRealTemplate(facts),
  };
}

module.exports = { guardPartySubstitution, guardRealTemplate, guardTurnSubstitution, runContractCheck };
if (require.main === module) {
  process.stdout.write(`${JSON.stringify(runContractCheck(), null, 2)}\n`);
  process.exitCode = 2;
}
