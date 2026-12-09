// İngilizce açıklama satırı için yer adları: "Almanya" → "Germany"
// Listede yoksa Türkçe harfler sadeleştirilir (Çanakkale → Canakkale).
const MAP = {
  // Ülkeler
  'almanya': 'Germany', 'avusturya': 'Austria', 'isviçre': 'Switzerland', 'fransa': 'France', 'hollanda': 'Netherlands',
  'belçika': 'Belgium', 'lüksemburg': 'Luxembourg', 'ingiltere': 'England', 'birleşik krallık': 'United Kingdom', 'iskoçya': 'Scotland',
  'irlanda': 'Ireland', 'ispanya': 'Spain', 'portekiz': 'Portugal', 'italya': 'Italy', 'yunanistan': 'Greece', 'kıbrıs': 'Cyprus',
  'kktc': 'Northern Cyprus', 'kuzey kıbrıs': 'Northern Cyprus', 'bulgaristan': 'Bulgaria', 'romanya': 'Romania', 'macaristan': 'Hungary',
  'polonya': 'Poland', 'çekya': 'Czechia', 'çek cumhuriyeti': 'Czech Republic', 'slovakya': 'Slovakia', 'slovenya': 'Slovenia',
  'hırvatistan': 'Croatia', 'sırbistan': 'Serbia', 'bosna hersek': 'Bosnia and Herzegovina', 'karadağ': 'Montenegro',
  'arnavutluk': 'Albania', 'kosova': 'Kosovo', 'kuzey makedonya': 'North Macedonia', 'makedonya': 'North Macedonia',
  'danimarka': 'Denmark', 'isveç': 'Sweden', 'norveç': 'Norway', 'finlandiya': 'Finland', 'izlanda': 'Iceland',
  'estonya': 'Estonia', 'letonya': 'Latvia', 'litvanya': 'Lithuania', 'rusya': 'Russia', 'ukrayna': 'Ukraine',
  'belarus': 'Belarus', 'beyaz rusya': 'Belarus', 'moldova': 'Moldova', 'gürcistan': 'Georgia', 'azerbaycan': 'Azerbaijan',
  'ermenistan': 'Armenia', 'kazakistan': 'Kazakhstan', 'özbekistan': 'Uzbekistan', 'türkmenistan': 'Turkmenistan',
  'kırgızistan': 'Kyrgyzstan', 'tacikistan': 'Tajikistan', 'irak': 'Iraq', 'iran': 'Iran', 'suriye': 'Syria', 'lübnan': 'Lebanon',
  'ürdün': 'Jordan', 'israil': 'Israel', 'filistin': 'Palestine', 'suudi arabistan': 'Saudi Arabia', 'birleşik arap emirlikleri': 'United Arab Emirates',
  'bae': 'UAE', 'katar': 'Qatar', 'kuveyt': 'Kuwait', 'bahreyn': 'Bahrain', 'umman': 'Oman', 'yemen': 'Yemen',
  'mısır': 'Egypt', 'libya': 'Libya', 'tunus': 'Tunisia', 'cezayir': 'Algeria', 'fas': 'Morocco', 'sudan': 'Sudan',
  'etiyopya': 'Ethiopia', 'somali': 'Somalia', 'kenya': 'Kenya', 'nijerya': 'Nigeria', 'güney afrika': 'South Africa',
  'amerika': 'USA', 'abd': 'USA', 'amerika birleşik devletleri': 'United States', 'kanada': 'Canada', 'meksika': 'Mexico',
  'brezilya': 'Brazil', 'arjantin': 'Argentina', 'şili': 'Chile', 'kolombiya': 'Colombia', 'çin': 'China', 'japonya': 'Japan',
  'güney kore': 'South Korea', 'kore': 'Korea', 'hindistan': 'India', 'pakistan': 'Pakistan', 'afganistan': 'Afghanistan',
  'endonezya': 'Indonesia', 'malezya': 'Malaysia', 'tayland': 'Thailand', 'vietnam': 'Vietnam', 'filipinler': 'Philippines',
  'singapur': 'Singapore', 'avustralya': 'Australia', 'yeni zelanda': 'New Zealand', 'türkiye': 'Türkiye',
  // Yabancı şehirler
  'londra': 'London', 'paris': 'Paris', 'berlin': 'Berlin', 'münih': 'Munich', 'köln': 'Cologne', 'viyana': 'Vienna',
  'brüksel': 'Brussels', 'lahey': 'The Hague', 'cenevre': 'Geneva', 'zürih': 'Zurich', 'roma': 'Rome', 'milano': 'Milan',
  'venedik': 'Venice', 'floransa': 'Florence', 'napoli': 'Naples', 'atina': 'Athens', 'selanik': 'Thessaloniki',
  'lefkoşa': 'Nicosia', 'girne': 'Kyrenia', 'gazimağusa': 'Famagusta', 'mağusa': 'Famagusta', 'baf': 'Paphos', 'larnaka': 'Larnaca',
  'sofya': 'Sofia', 'bükreş': 'Bucharest', 'varşova': 'Warsaw', 'prag': 'Prague', 'moskova': 'Moscow', 'kiev': 'Kyiv',
  'bakü': 'Baku', 'tiflis': 'Tbilisi', 'batum': 'Batumi', 'erivan': 'Yerevan', 'taşkent': 'Tashkent', 'bağdat': 'Baghdad',
  'erbil': 'Erbil', 'şam': 'Damascus', 'halep': 'Aleppo', 'beyrut': 'Beirut', 'kahire': 'Cairo', 'iskenderiye': 'Alexandria',
  'kudüs': 'Jerusalem', 'tahran': 'Tehran', 'tebriz': 'Tabriz', 'dubai': 'Dubai', 'riyad': 'Riyadh', 'cidde': 'Jeddah',
  'mekke': 'Mecca', 'medine': 'Medina', 'doha': 'Doha', 'üsküp': 'Skopje', 'saraybosna': 'Sarajevo', 'belgrad': 'Belgrade',
  'priştine': 'Pristina', 'tiran': 'Tirana', 'kopenhag': 'Copenhagen', 'stokholm': 'Stockholm', 'lizbon': 'Lisbon',
  'pekin': 'Beijing', 'tokyo': 'Tokyo', 'yeni delhi': 'New Delhi', 'new york': 'New York', 'washington': 'Washington',
};
const FOLD = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U', â: 'a', Â: 'A', î: 'i', û: 'u' };
const fold = (s) => s.replace(/[çÇğĞıİöÖşŞüÜâÂîû]/g, (ch) => FOLD[ch]);

function englishName(name, override) {
  if (override && override.trim()) return override.trim();
  const key = String(name).toLocaleLowerCase('tr-TR').trim().replace(/\s+/g, ' ');
  return MAP[key] || fold(String(name).trim());
}
module.exports = { englishName };
