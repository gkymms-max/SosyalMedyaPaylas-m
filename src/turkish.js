// Şehir adına Türkçe yönelme hâli eki ekler: İzmir → İZMİR'E, Kayseri → KAYSERİ'YE, Ankara → ANKARA'YA
const BACK = 'aıouAIOU';
const FRONT = 'eiöüEİÖÜ';
const VOWELS = BACK + FRONT + 'â';

function upperTR(s) {
  return s.toLocaleUpperCase('tr-TR');
}

function dativeSuffix(name) {
  const letters = name.trim();
  let lastVowel = null;
  for (let i = letters.length - 1; i >= 0; i--) {
    if (VOWELS.includes(letters[i])) { lastVowel = letters[i]; break; }
  }
  const back = lastVowel ? BACK.includes(lastVowel) || lastVowel === 'â' : false;
  const endsWithVowel = VOWELS.includes(letters[letters.length - 1]);
  return (endsWithVowel ? 'y' : '') + (back ? 'a' : 'e');
}

// override: city.json'daki "ek" alanı (ör. "ya") varsa onu kullanır
function cityHeadline(name, override) {
  const suffix = override || dativeSuffix(name);
  return upperTR(name) + '’' + upperTR(suffix);
}

module.exports = { dativeSuffix, cityHeadline, upperTR };
