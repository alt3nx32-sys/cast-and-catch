'use strict';
// Prosty filtr wulgaryzmów (PL i EN). Dopisz słowa do list poniżej.
const ANYWHERE = /kurw|kurew|chuj|pierd[ao]l|pizd|cwel|jeb(?!el)|fuck|nigg(a|er)/;
const AT_START = /^(huj|dziwk|shit|bitch|faggot|asshole|cunt)/;
const LOOK = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a', $: 's' };

function normalize(word) {
  return word.toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[01345@$]/g, (c) => LOOK[c])
    .replace(/[^a-z]/g, '');
}

function isBad(word) {
  const w = normalize(word);
  return ANYWHERE.test(w) || AT_START.test(w);
}

function censor(text) {
  return text.split(/(\s+)/).map((part) => (isBad(part) ? '***' : part)).join('');
}

function isBadName(name) {
  return isBad(String(name).replace(/[\s_.-]/g, ''));
}

module.exports = { censor, isBadName };
