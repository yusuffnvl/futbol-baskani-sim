/* ==========================================================================
   KULÜP BAŞKANI 26/27 — SOSYAL MEDYA AKIŞI v3
   (6.500+ Kurumsal/Resmi, 18.700+ Taraftar/Troll, 78 Başkan Yanıtı & 122 Tepki)
   ========================================================================== */
(function (global) {
  'use strict';

  var STYLE_INJECTED = false;

  // --------------------------------------------------------------------------
  // YARDIMCILAR
  // --------------------------------------------------------------------------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pick(arr) {
    if (!arr || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function fmtCount(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'B';
    return String(n);
  }

  function fillVars(tpl, vars) {
    return String(tpl || '').replace(/\{([A-Z0-9_]+)\}/g, function (_, k) {
      return vars[k] != null ? vars[k] : '';
    });
  }

  function pickUniqueItem(list, hashPrefix, state) {
    if (!list || !list.length) return '';
    var used = state.usedSocialHashes || [];
    for (var attempt = 0; attempt < 25; attempt++) {
      var idx = Math.floor(Math.random() * list.length);
      var hash = hashPrefix + ':' + idx;
      if (used.indexOf(hash) === -1 || attempt === 24) {
        used.push(hash);
        if (used.length > 750) used.splice(0, used.length - 750);
        return list[idx];
      }
    }
    return list[0];
  }

  function buildModularText(pool, hashPrefix, vars, state) {
    if (!pool || !pool.heads || !pool.bodies || !pool.tails) return '';
    var used = state.usedSocialHashes || [];
    var hasScorer = !!(vars && vars.SCORER);

    var validHeads = pool.heads.filter(function (s) { return hasScorer || s.indexOf('{SCORER') === -1; });
    var validBodies = pool.bodies.filter(function (s) { return hasScorer || s.indexOf('{SCORER') === -1; });
    var validTails = pool.tails.filter(function (s) { return hasScorer || s.indexOf('{SCORER') === -1; });
    if (!validHeads.length) validHeads = pool.heads;
    if (!validBodies.length) validBodies = pool.bodies;
    if (!validTails.length) validTails = pool.tails;

    for (var attempt = 0; attempt < 30; attempt++) {
      var hIdx = Math.floor(Math.random() * validHeads.length);
      var bIdx = Math.floor(Math.random() * validBodies.length);
      var tIdx = Math.floor(Math.random() * validTails.length);
      var fullHash = hashPrefix + ':' + hIdx + ':' + bIdx + ':' + tIdx;
      var pairHash = hashPrefix + ':hb:' + hIdx + ':' + bIdx;
      if ((used.indexOf(fullHash) === -1 && used.indexOf(pairHash) === -1) || attempt === 29) {
        used.push(fullHash);
        used.push(pairHash);
        if (used.length > 750) used.splice(0, used.length - 750);
        var parts = [validHeads[hIdx], validBodies[bIdx], validTails[tIdx]].filter(function (x) {
          return x && x.trim().length > 0;
        });
        return fillVars(parts.join(' '), vars).replace(/\s{2,}/g, ' ').trim();
      }
    }
    return '';
  }

  // --------------------------------------------------------------------------
  // 1) DOĞRULANMIŞ KURUMSAL HESAPLAR & PROSEDÜREL TARAFTAR HAVUZU
  // --------------------------------------------------------------------------
  var VERIFIED_ACCOUNTS = [
    // Kurumsal Yayın & Ajans Medyası (Resmi dil)
    { name: 'beIN SPORTS Türkiye', handle: 'beINSPORTS_TR', role: 'media', badge: 'gold', avatarBg: '#6d28d9' },
    { name: 'TRT Spor', handle: 'trtspor', role: 'media', badge: 'gold', avatarBg: '#0369a1' },
    { name: 'NTV Spor', handle: 'ntvspor', role: 'media', badge: 'gold', avatarBg: '#1e40af' },
    { name: 'Sporx', handle: 'sporx', role: 'media', badge: 'gold', avatarBg: '#dc2626' },
    { name: 'Mackolik', handle: 'mackolik', role: 'media', badge: 'gold', avatarBg: '#16a34a' },
    { name: 'HT Spor', handle: 'HTSpor', role: 'media', badge: 'gold', avatarBg: '#b91c1c' },
    { name: 'Anadolu Ajansı Spor', handle: 'aa_spor', role: 'media', badge: 'gold', avatarBg: '#0f172a' },
    { name: 'Tivibu Spor', handle: 'tivibuspor', role: 'media', badge: 'gold', avatarBg: '#1d4ed8' },
    { name: 'A Spor', handle: 'aspor', role: 'media', badge: 'gold', avatarBg: '#991b1b' },
    { name: 'Fanatik', handle: 'fanatikcomtr', role: 'media', badge: 'blue', avatarBg: '#ea580c' },
    { name: 'Futbol Arena', handle: 'futbolarena', role: 'media', badge: 'blue', avatarBg: '#059669' },
    { name: 'Krampon Sports', handle: 'KramponSports', role: 'media', badge: 'blue', avatarBg: '#c2410c' },
    { name: 'Avrupa Futbolu', handle: 'AvrupaFutboluTR', role: 'media', badge: 'blue', avatarBg: '#0284c7' },

    // İstatistik & Veri Hesapları (Opta / Veri dili)
    { name: 'OptaCan', handle: 'OptaCan', role: 'stats', badge: 'blue', avatarBg: '#0f766e' },
    { name: 'Transfermarkt TR', handle: 'TMtr_news', role: 'stats', badge: 'blue', avatarBg: '#1e3a8a' },
    { name: 'SofaScore Türkiye', handle: 'SofascoreTR', role: 'stats', badge: 'blue', avatarBg: '#2563eb' },
    { name: 'Comparisonator TR', handle: 'ComparisonTR', role: 'stats', badge: 'blue', avatarBg: '#0d9488' },

    // Transfer Muhabirleri & Kulis (Duyumcu dili)
    { name: 'Fabrizio Romano', handle: 'FabrizioRomano', role: 'insider', badge: 'blue', avatarBg: '#0ea5e9' },
    { name: 'Yağız Sabuncuoğlu', handle: 'yagosabuncuoglu', role: 'insider', badge: 'blue', avatarBg: '#2563eb' },
    { name: 'Ertan Süzgün', handle: 'ertansuzgun', role: 'insider', badge: 'blue', avatarBg: '#1d4ed8' },
    { name: 'David Ornstein', handle: 'David_Ornstein', role: 'insider', badge: 'blue', avatarBg: '#0284c7' },
    { name: 'Sercan Dikme', handle: 'sercan_dikme', role: 'insider', badge: 'blue', avatarBg: '#334155' },
    { name: 'Haluk Yürekli', handle: 'Haluk_Yurekli', role: 'insider', badge: 'blue', avatarBg: '#991b1b' },
    { name: 'Nevzat Dindar', handle: 'nevzatdindar', role: 'insider', badge: 'blue', avatarBg: '#7f1d1d' },

    // Taktik & Yorum Programları (Analist dili)
    { name: 'VOLE', handle: 'VOLEapp', role: 'analyst', badge: 'blue', avatarBg: '#7c3aed' },
    { name: 'Socrates Dergi', handle: 'SocratesDergi', role: 'analyst', badge: 'blue', avatarBg: '#be123c' },
    { name: 'Kontraspor', handle: 'kontraspor', role: 'analyst', badge: 'blue', avatarBg: '#b91c1c' },
    { name: 'Taktik Tahtası', handle: 'TaktikTahtasiTV', role: 'analyst', badge: 'blue', avatarBg: '#4f46e5' },
    { name: 'Orta Saha Analiz', handle: 'OrtaSahaTV', role: 'analyst', badge: 'blue', avatarBg: '#4338ca' },
    { name: '90+ Stüdyo', handle: '90ArtiStudyo', role: 'analyst', badge: 'blue', avatarBg: '#6366f1' }
  ];

  var FAN_FIRST = [
    'Emre', 'Berk', 'Kaan', 'Arda', 'Yusuf', 'Kerem', 'Mert', 'Burak',
    'Enes', 'Furkan', 'Oğuz', 'Umut', 'Batuhan', 'Eren', 'Caner', 'Serkan',
    'Hakan', 'Volkan', 'Sinan', 'Onur', 'Selin', 'Ece', 'Zeynep', 'Defne',
    'Alper', 'Tolga', 'Cem', 'Barış', 'Doruk', 'Taha', 'İsmail', 'Berat',
    'Emir', 'Çağrı', 'Yiğit', 'Kuzey', 'Deniz', 'Merve', 'İrem', 'Dilara',
    'Kaptan', 'Taktik', 'Tribün', 'Deplasman', 'Ofsayt', 'Golcü', 'Ultra', 'Büyük',
    'KaleArkası', 'Maraton', 'Santra', 'Frikik', 'Kontra', 'Güney', 'Efsane', 'Saha'
  ];

  var FAN_SUFFIX = [
    'Futbol', 'Tribün', 'Reis', 'Analiz', 'Spor', 'Taktik', 'Gol', 'Taraftar',
    '12Adam', 'Saha', 'Fanzin', 'Rapor', 'Gündem', 'Delisi', 'Sever', 'Kral',
    'Baskan', 'Halisaha', 'Santra', 'VarOdasi', 'Puan', 'Kupa', 'Avrupa', 'Derbi',
    'Tayfa', 'HD', 'TV', 'Press', '90Plus', 'Ruhu', 'Skor', 'Kulis'
  ];

  var FAN_NUMS = ['', '', '', '10', '07', '09', '34', '06', '35', '61', '99', '26', '27', '11', '1905', '1907', '1903'];
  var AVATAR_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#84cc16', '#0ea5e9'];

  function makeFanAccount(role, clubName) {
    var f = pick(FAN_FIRST);
    var s = pick(FAN_SUFFIX);
    var num = pick(FAN_NUMS);
    var clubFirst = String(clubName || 'Kulüp').split(' ')[0];
    var displayName = f + (Math.random() < 0.45 ? ' ' + s : (Math.random() < 0.45 ? ' • ' + clubFirst : ''));
    var handle = (f + '_' + s + num)
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g').replace(/ğ/g, 'g').replace(/Ü/g, 'u').replace(/ü/g, 'u')
      .replace(/Ş/g, 's').replace(/ş/g, 's').replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c').toLowerCase().replace(/[^a-z0-9_]/g, '');
    return {
      name: displayName,
      handle: handle,
      role: role || 'fan',
      badge: null,
      avatarBg: pick(AVATAR_COLORS)
    };
  }

  function pickVerified(role, excludeHandles) {
    excludeHandles = excludeHandles || [];
    var pool = VERIFIED_ACCOUNTS.filter(function (a) {
      return a.role === role && excludeHandles.indexOf(a.handle) === -1;
    });
    if (!pool.length) {
      pool = VERIFIED_ACCOUNTS.filter(function (a) { return a.role === role; });
    }
    return pick(pool) || VERIFIED_ACCOUNTS[0];
  }

  // --------------------------------------------------------------------------
  // 2A) KURUMSAL MEDYA HAVUZU (3.959 Kombinasyon — Tamamen Resmi Ajans Dili)
  // --------------------------------------------------------------------------
  var MEDIA_POOLS = {
    win_normal: {
      heads: [
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'SONUÇ | {HOME} {SCORE} {AWAY} —',
        '90 DAKİKA SONA ERDİ | {HOME} {SCORE} {AWAY} —',
        '{LEAGUE} {WEEK}. HAFTA | {HOME} {SCORE} {AWAY} —',
        'KRİTİK 3 PUAN | {HOME} {SCORE} {AWAY} —',
        'HAFTANIN KAZANANI {CLUB} | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONU | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, {LEAGUE} {WEEK}. haftasında {OPP} karşısında sahadan 3 puanla ayrıldı.',
        '{CLUB}, {VENUE} oynadığı karşılaşmada {OPP} engelini aşmayı başardı.',
        'Teknik direktör {MANAGER} yönetimindeki {CLUB}, {OPP} karşısında hata yapmadı.',
        'Oyun kontrolünü elinde tutan {CLUB}, {OPP} karşısında galibiyete uzandı.',
        '{CLUB}, disiplinli oyunuyla {OPP} karşısında önemli bir 3 puanı hanesine yazdırdı.',
        '{VENUE} etkili bir performans sergileyen {CLUB}, {OPP} karşısında gülen taraf oldu.',
        'Zirve takibini sürdüren {CLUB}, {OPP} karşısında beklenen galibiyeti aldı.',
        '{CLUB} sahadan galibiyetle ayrılarak taraftarına 3 puan sevinci yaşattı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu sonuçla {CLUB} puanını {PTS}\'e yükseltti.',
        '{CLUB}, {LEAGUE} sıralamasında {RANK}. basamakta yer aldı.',
        'Haftayı kayıpsız kapatan {CLUB}, {PTS} puana ulaştı. #{TAG}',
        'Mücadelede toplam {USER_SHOTS} şut çeken {CLUB} haklı bir galibiyet aldı.',
        '{CLUB} cephesinde gözler şimdiden gelecek haftaki karşılaşmaya çevrildi.',
        'Karşılaşma sonrası {MANAGER} oyuncularının mücadelesinden memnun kaldı. #{TAG}'
      ]
    },

    win_tight: {
      heads: [
        'NEFES KESEN MAÇTA KAZANAN {CLUB} | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'ZORLU 90 DAKİKA SONA ERDİ | {HOME} {SCORE} {AWAY} —',
        'SON DÜDÜĞE KADAR MÜCADELE | {HOME} {SCORE} {AWAY} —',
        'TEK FARKLI GALİBİYET | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        'Büyük çekişmeye sahne olan karşılaşmada gülen taraf {CLUB} oldu.',
        '{CLUB}, son ana kadar direnen {OPP} karşısında tek farkla 3 puanı koparmayı başardı.',
        '{VENUE} oynanan zorlu mücadelede {CLUB}, {OPP} engelini kıl payı geçti.',
        'Yüksek tempoda geçen {WEEK}. hafta maçında {CLUB}, {OPP}\'u tek gol farkıyla mağlup etti.',
        'Kritik anlarda soğukkanlılığını koruyan {CLUB}, sahadan galibiyetle ayrıldı.',
        '{MANAGER} yönetimindeki {CLUB}, zorlu {OPP} sınavından 3 puanla çıktı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu kritik 3 puanla {CLUB} puanını {PTS}\'e çıkardı.',
        '{CLUB}, ligde {RANK}. sıradaki yerini sağlamlaştırdı.',
        'Zorlu deplasman/iç saha sınavını geçen {CLUB}, haftayı moralli kapattı. #{TAG}',
        'Karşılaşmanın son dakikaları büyük heyecana sahne oldu.',
        'Maç sonu {CLUB} tribünleri takımı uzun süre alkışladı. #{TAG}'
      ]
    },

    win_clean: {
      heads: [
        'KALESİNİ GOLE KAPATTI | {HOME} {SCORE} {AWAY} —',
        'NET GALİBİYET | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'SAVUNMADA TAM NOT | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'HATASIZ 90 DAKİKA | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        'Savunmada hata yapmayan {CLUB}, {OPP} karşısında gol yemeden 3 puana ulaştı.',
        '{CLUB}, {OPP} karşısında hem oyun hem skor üstünlüğüyle net bir galibiyet aldı.',
        '{MANAGER}\'ın öğrencileri {VENUE} rakiplerine net gol şansı tanımadı.',
        'Kalesini gole kapatan {CLUB}, {LEAGUE} {WEEK}. haftasını sorunsuz tamamladı.',
        'Defansif organizasyonuyla dikkat çeken {CLUB}, {OPP}\'u gol yemeden geçti.',
        '{CLUB}, baştan sona üstün götürdüğü mücadelede {OPP}\'u {SCORE} mağlup etti.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Puanını {PTS}\'e yükselten {CLUB}, {RANK}. sırada yer aldı.',
        '{OPP} karşısında yalnızca {OPP_XG} gol beklentisine izin veren savunma tam not aldı.',
        '{CLUB}, bu sezonki en dengeli performanslarından birine imza attı. #{TAG}',
        'Kaleci ve savunma hattının uyumu maçın belirleyici unsuru oldu.',
        'Haftayı 3 puanla kapatan {CLUB} yoluna emin adımlarla devam ediyor. #{TAG}'
      ]
    },

    win_big: {
      heads: [
        'FARKLI GALİBİYET | {HOME} {SCORE} {AWAY} —',
        'GOLLER YAĞDI | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'GÖVDE GÖSTERİSİ | {HOME} {SCORE} {AWAY} —',
        'HAFTANIN EN FARKLI SKORLARINDAN | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'BASKIN FUTBOL, FARKLI SKOR | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, {LEAGUE} {WEEK}. haftasında {OPP} karşısında rahat bir zafere imza attı.',
        'Hücumda son derece etkili bir performans sergileyen {CLUB}, sahadan farklı galibiyetle ayrıldı.',
        '{CLUB}, {VENUE} sergilediği baskın futbolla {OPP}\'u farklı mağlup etti.',
        'Skor üstünlüğünü erken ele alan {CLUB}, 90 dakika boyunca oyunun tek hakimiydi.',
        '{MANAGER} yönetimindeki {CLUB}, {OPP} ağlarını sarsarak haftaya damga vurdu.',
        'Üretken hücum hattıyla öne çıkan {CLUB}, {OPP} karşısında farka koştu.',
        '{CLUB}, rakiplerine net bir mesaj vererek {OPP} karşısında farklı kazandı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu galibiyetle {CLUB} puanını {PTS}\'e yükseltirken averajını da güçlendirdi.',
        '{CLUB}, karşılaşmada {USER_XG} gol beklentisi ve {USER_SHOTS} şut üretti.',
        'Farklı skorun ardından {CLUB} sıralamada {RANK}. basamakta yer aldı. #{TAG}',
        'Tribünler karşılaşmanın bitiş düdüğüyle birlikte takımı ayakta alkışladı.',
        '{CLUB} hücum hattının form grafiği spor kamuoyundan tam not aldı. #{TAG}'
      ]
    },

    derby_win: {
      heads: [
        'DERBİDE KAZANAN {CLUB} | {HOME} {SCORE} {AWAY} —',
        'DEV RANDEVU SONA ERDİ | {HOME} {SCORE} {AWAY} —',
        'DERBİ ZAFERİ {CLUB}\'UN | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'DEV DERBİDE 3 PUAN {CLUB}\'UN | {HOME} {SCORE} {AWAY} —',
        'KRİTİK DERBİ SONUÇLANDI | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{DERBY} mücadelesinde gülen taraf {CLUB} oldu.',
        '{DERBY}\'de ezeli rakibi {OPP} ile karşılaşan {CLUB}, sahadan {SCORE} galip ayrıldı.',
        'Yüksek tempolu ve tansiyonu yüksek geçen {DERBY} karşılaşmasının kazananı {CLUB} oldu.',
        'Teknik direktör {MANAGER} yönetimindeki {CLUB}, dev derbide {OPP}\'u mağlup ederek kritik 3 puanı aldı.',
        '{CLUB}, haftanın en çok konuşulan randevusunda {OPP} karşısında üstünlüğünü kabul ettirdi.',
        'Derbi atmosferinde soğukkanlı kalan {CLUB}, ezeli rakibini {SCORE} yenmeyi başardı.',
        'Büyük heyecana sahne olan {DERBY} randevusu {CLUB}\'un galibiyetiyle tamamlandı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu zaferle {CLUB}, {LEAGUE}\'de puanını {PTS}\'e çıkararak {RANK}. sıraya yerleşti.',
        'Başkan {PRESIDENT} ve yönetim kurulu maç sonu soyunma odasında takımı tebrik etti.',
        'Derbi galibiyeti zirve yarışında dengeleri doğrudan etkiledi. #{TAG}',
        '{CLUB} taraftarları derbi galibiyetini stadyum çevresinde büyük coşkuyla kutladı.',
        'Karşılaşmanın yankıları spor gündeminde uzun süre konuşulacak. #{TAG}'
      ]
    },

    draw: {
      heads: [
        'PUANLAR PAYLAŞILDI | {HOME} {SCORE} {AWAY} —',
        'EŞİTLİK BOZULMADI | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'KAZANAN ÇIKMADI | {HOME} {SCORE} {AWAY} —',
        '{LEAGUE} {WEEK}. HAFTA | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{LEAGUE} {WEEK}. haftasında {CLUB} ile {OPP} arasındaki mücadele beraberlikle sonuçlandı.',
        'Karşılıklı hamlelere sahne olan karşılaşmada {CLUB} ve {OPP} 1\'er puanla sahadan ayrıldı.',
        '{CLUB}, {VENUE} karşılaştığı {OPP} karşısında eşitliği bozamadı.',
        'Dengeli geçen 90 dakikanın ardından {CLUB} ile {OPP} puanları paylaştı.',
        'Zorlu mücadelede iki takım da galibiyet golünü bulamayınca skor {SCORE} olarak tescillendi.',
        '{MANAGER} yönetimindeki {CLUB}, {OPP} karşısında haftayı 1 puanla tamamladı.'
      ],
      tails: [
        'Bu sonucun ardından {CLUB} puanını {PTS}\'e yükseltti.',
        '{CLUB}, {OPP} karşısında 2 puan bırakarak {RANK}. sırada yer aldı.',
        'Karşılaşmada topa %{USER_POSS} sahip olan {CLUB} galibiyet fırsatlarını değerlendiremedi.',
        'İki ekip de haftayı 1\'er puanla kapatırken gözler sıradaki maçlara çevrildi. #{TAG}',
        '{CLUB} cephesinde kaçan fırsatlar maç sonu öne çıkan başlık oldu.',
        'Puan tablosundaki yarış bu beraberlikle daha da kızıştı. #{TAG}'
      ]
    },

    draw_goalless: {
      heads: [
        'GOL SESİ ÇIKMADI | {HOME} 0-0 {AWAY} —',
        'GOLSÜZ BERABERLİK | {HOME} 0-0 {AWAY} —',
        'MAÇ SONUCU | {HOME} 0-0 {AWAY} —',
        'MS | {HOME} 0-0 {AWAY} —',
        'FİLELER HAVALANMADI | {HOME} 0-0 {AWAY} —',
        'SAVUNMALAR KAZANDI | {HOME} 0-0 {AWAY} —'
      ],
      bodies: [
        '{LEAGUE} {WEEK}. haftasında {CLUB} ile {OPP} golsüz berabere kaldı.',
        'Savunmaların ve kalecilerin ön plana çıktığı mücadelede gol sesi çıkmadı.',
        'İki takımın da kilidi açamadığı 90 dakikada puanlar paylaşıldı.',
        '{CLUB}, {VENUE} ağırladığı/konuk olduğu {OPP} karşısında aradığı golü bulamadı.',
        'Kontrollü geçen mücadelede taraflar skor tabelasını değiştiremedi.',
        'Orta saha mücadelesi şeklinde geçen {CLUB} - {OPP} maçında gol çıkmadı.'
      ],
      tails: [
        '{CLUB}, {USER_SHOTS} şut çektiği karşılaşmadan 1 puanla ayrıldı.',
        'Bu sonuçla {CLUB} {PTS} puanla {RANK}. sırada yer aldı.',
        'Savunma disiplini takdir toplarken hücum üretkenliği tartışma konusu oldu.',
        'İki takım da haftayı 1\'er puanla kapattı. #{TAG}',
        'Hücum hattındaki suskunluk maç sonu değerlendirmelerinde öne çıktı.'
      ]
    },

    draw_high: {
      heads: [
        'GOLLÜ DÜELLODA KAZANAN YOK | {HOME} {SCORE} {AWAY} —',
        'NEFES KESEN BERABERLİK | {HOME} {SCORE} {AWAY} —',
        'GOL DÜELLOSU SONA ERDİ | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'HAFTANIN EN GOLLÜ MAÇLARINDAN | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        'Seyir zevki yüksek mücadelede {CLUB} ile {OPP} puanları paylaştı.',
        'Toplam {TOTAL_GOALS} golün atıldığı karşılaşmada kazanan çıkmadı.',
        'Temponun bir an olsun düşmediği 90 dakikada {CLUB} ve {OPP} {SCORE} berabere kaldı.',
        'Hücumların savunmalara üstünlük kurduğu karşılaşmada taraflar 1\'er puana razı oldu.',
        'Büyük heyecana sahne olan mücadelede {CLUB} ile {OPP} eşitliği bozamadı.',
        '{LEAGUE} {WEEK}. haftasının en gollü maçlarından birinde skor {SCORE} oldu.'
      ],
      tails: [
        'Bu sonucun ardından {CLUB} {PTS} puana ulaştı.',
        'Maçta toplam {TOTAL_GOALS} kez fileler havalandı. #{TAG}',
        'İki takımın da savunma zafiyetleri karşılaşmaya damga vurdu.',
        'Futbolseverler 90 dakika boyunca yüksek tempolu bir karşılaşma izledi.',
        '{CLUB}, hücumdaki etkinliğine rağmen 2 puanı sahada bıraktı. #{TAG}'
      ]
    },

    loss_normal: {
      heads: [
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'KRİTİK KAYIP | {HOME} {SCORE} {AWAY} —',
        'PUANSIZ HAFTA | {HOME} {SCORE} {AWAY} —',
        'SONUÇ | {HOME} {SCORE} {AWAY} —',
        '{LEAGUE} {WEEK}. HAFTA | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, {LEAGUE} {WEEK}. haftasında {OPP} karşısında sahadan puansız ayrıldı.',
        '{CLUB}, {VENUE} karşılaştığı {OPP}\'a {SCORE} mağlup oldu.',
        'Teknik direktör {MANAGER} yönetimindeki {CLUB}, {OPP} karşısında beklediği sonucu alamadı.',
        '{OPP} karşısında istediği oyunu sahaya yansıtamayan {CLUB} haftayı yenilgiyle kapattı.',
        'Zorlu {WEEK}. hafta mücadelesinde {CLUB}, {OPP}\'a boyun eğdi.',
        'Kritik puan mücadelesinde {CLUB}, {OPP} karşısında sahadan mağlubiyetle ayrıldı.'
      ],
      tails: [
        'Bu mağlubiyetin ardından {CLUB} {PTS} puanda kalarak {RANK}. sırada yer aldı.',
        '{CLUB} cephesinde gözler şimdiden gelecek haftaki telafi maçına çevrildi.',
        'Karşılaşma sonrası {MANAGER} yapılan hataları analiz edeceklerini belirtti.',
        'Alınan yenilgi sonrası taraftarların performansa yönelik eleştirileri dikkat çekti. #{TAG}',
        'Zirve yarışında önemli 3 puan kaybeden {CLUB}, haftayı puansız kapattı.',
        'Savunma ve orta saha geçişlerindeki aksaklıklar yenilgide etkili oldu. #{TAG}'
      ]
    },

    loss_tight: {
      heads: [
        'TEK FARKLI MAĞLUBİYET | {HOME} {SCORE} {AWAY} —',
        'KIL PAYI KAYIP | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —',
        'SON ANA KADAR DİRENDİ AMA OLMADI | {HOME} {SCORE} {AWAY} —',
        'ZORLU MAÇTA PUAN ÇIKMADI | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, son ana kadar mücadele ettiği maçta {OPP}\'a tek farkla mağlup oldu.',
        'Dengeli geçen karşılaşmada 3 puanı hanesine yazdıran taraf {OPP} oldu.',
        '{CLUB}, {VENUE} oynadığı maçta {OPP} karşısında kıl payı puan kaybetti.',
        'Küçük detayların belirleyici olduğu 90 dakikada {CLUB} sahadan {SCORE} yenik ayrıldı.',
        'Beraberlik için son bölümde baskı kuran {CLUB}, aradığı golü bulamadı.'
      ],
      tails: [
        '{CLUB}, haftayı {PTS} puanla {RANK}. sırada tamamladı.',
        'Karşılaşmada {USER_SHOTS} şut üreten {CLUB} bitiricilikte şanssız kaldı.',
        'Maç sonu teknik heyet, takımın mücadelesine rağmen sonuçtan üzgün olduğunu açıkladı.',
        'Bu sonuçla {CLUB} önemli bir puan fırsatını değerlendiremedi. #{TAG}',
        'Önümüzdeki hafta telafi hedefleyen {CLUB} hazırlıklara ara vermeden başlayacak.'
      ]
    },

    loss_big: {
      heads: [
        'AĞIR MAĞLUBİYET | {HOME} {SCORE} {AWAY} —',
        'ŞOK SKOR | {HOME} {SCORE} {AWAY} —',
        'FARKLI YENİLGİ | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'ZORLU GECE | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, {LEAGUE} {WEEK}. haftasında {OPP} karşısında farklı mağlubiyet yaşadı.',
        '{CLUB}, {VENUE} oynadığı mücadelede savunmada zorlandı ve sahadan ağır yenilgiyle ayrıldı.',
        'Rakibinin baskılı oyununa karşılık veremeyen {CLUB}, {OPP} karşısında {SCORE} kaybetti.',
        '{OPP} karşısında beklenmedik bir performans sergileyen {CLUB}, farklı yenilgiye engel olamadı.',
        'Savunma organizasyonunda ciddi aksaklıklar yaşayan {CLUB}, haftayı ağır bir skorla kapattı.',
        '{CLUB}, sezonun en zorlu gecelerinden birinde {OPP}\'a {SCORE} mağlup oldu.'
      ],
      tails: [
        'Karşılaşma sonrası teknik heyet ve yönetime yönelik eleştiriler yükseldi.',
        'Başkan {PRESIDENT} ve yönetim kurulunun hafta içinde değerlendirme toplantısı yapması bekleniyor.',
        'Bu sonucun ardından {CLUB} {PTS} puanda kaldı ve {RANK}. sıraya geriledi.',
        'Ağır yenilgi sonrası soyunma odasında büyük bir sessizlik hakim olduğu öğrenildi. #{TAG}',
        'Spor kamuoyu {CLUB}\'un bu skora nasıl bir reaksiyon vereceğini merak ediyor.',
        'Teknik direktör {MANAGER}, maç sonu sorumluluğu üstlendiğini ifade etti. #{TAG}'
      ]
    },

    derby_loss: {
      heads: [
        'DERBİDE KAZANAN {OPP} | {HOME} {SCORE} {AWAY} —',
        'DERBİDE AĞIR KAYIP | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU | {HOME} {SCORE} {AWAY} —',
        'DEV RANDEVUDA GÜLEN {OPP} | {HOME} {SCORE} {AWAY} —',
        'DERBİ RAPORU | {HOME} {SCORE} {AWAY} —',
        'MS | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{DERBY} mücadelesinde {CLUB}, ezeli rakibi {OPP} karşısında sahadan mağlup ayrıldı.',
        'Büyük heyecana sahne olan {DERBY} randevusunda gülen taraf {OPP} oldu.',
        '{CLUB}, sezonun en kritik maçlarından biri olan derbide {OPP}\'a {SCORE} boyun eğdi.',
        'Yüksek tansiyonlu geçen {DERBY} karşılaşmasından {CLUB} puansız çıktı.',
        'Ezeli rakibi karşısında istediği üstünlüğü kuramayan {CLUB}, haftayı yenilgiyle kapattı.',
        '{DERBY}\'de sahadan mağlubiyetle ayrılan {CLUB}, zirve yarışında yara aldı.'
      ],
      tails: [
        'Derbi mağlubiyeti sonrası camiada büyük üzüntü yaşanıyor.',
        'Bu sonuçla {CLUB} {PTS} puanda kalırken {RANK}. sırada yer aldı.',
        'Maçın ardından teknik heyetin tercihleri spor programlarında geniş yer buldu. #{TAG}',
        'Başkan {PRESIDENT} ve yönetimin camiayı toparlamak adına nasıl bir adım atacağı merak ediliyor.',
        'Derbi kaybı sonrası {CLUB}\'un gelecek haftaki tepkisi büyük önem taşıyor. #{TAG}'
      ]
    },

    ucl_win: {
      heads: [
        'AVRUPA\'DA ZAFER | {HOME} {SCORE} {AWAY} —',
        'UEFA ŞAMPİYONLAR LİGİ | {HOME} {SCORE} {AWAY} —',
        'DEVLER LİGİ\'NDE BÜYÜK GALİBİYET | {HOME} {SCORE} {AWAY} —',
        'AVRUPA GECESİNDE GÜLEN {CLUB} | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU (UCL) | {HOME} {SCORE} {AWAY} —',
        'ŞAMPİYONLAR LİGİ\'NDE 3 PUAN | {HOME} {SCORE} {AWAY} —',
        'AVRUPA ARENASINDA {CLUB} RÜZGARI | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, UEFA Şampiyonlar Ligi\'nde {OPP} karşısında kritik bir galibiyete imza attı.',
        'Avrupa gecesinde etkili bir oyun ortaya koyan {CLUB}, {OPP} engelini {SCORE} ile geçti.',
        '{MANAGER} yönetimindeki {CLUB}, Devler Ligi\'nde {OPP}\'u mağlup ederek yoluna devam etti.',
        '{CLUB}, Avrupa sahnesinde {OPP} karşısında aldığı {SCORE}\'lık skorla büyük prestij kazandı.',
        'Zorlu Şampiyonlar Ligi mücadelesinde {CLUB}, {OPP}\'u devirerek önemli bir galibiyet elde etti.',
        '{VENUE} müthiş bir Avrupa akşamı yaşayan {CLUB}, {OPP} karşısında sahadan galibiyetle ayrıldı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu galibiyet hem kulüp kasasına önemli UEFA geliri hem de ülke puanına katkı sağladı. #UCL',
        'Avrupa basını {CLUB}\'un {OPP} karşısındaki performansına geniş yer ayırdı. #UCL',
        '{CLUB}, üst tur hedefleri doğrultusunda dev bir adım attı. #UCL #{TAG}',
        'Karşılaşma sonrası {CLUB} taraftarları Avrupa zaferini büyük coşkuyla kutladı.',
        '{MANAGER}\'ın Avrupa maçı taktiği yorumculardan tam not aldı. #UCL'
      ]
    },

    ucl_draw: {
      heads: [
        'UEFA ŞAMPİYONLAR LİGİ | {HOME} {SCORE} {AWAY} —',
        'AVRUPA\'DA PUANLAR PAYLAŞILDI | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU (UCL) | {HOME} {SCORE} {AWAY} —',
        'DEVLER LİGİ\'NDE EŞİTLİK | {HOME} {SCORE} {AWAY} —',
        'AVRUPA GECESİ SONA ERDİ | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, UEFA Şampiyonlar Ligi\'nde {OPP} ile {SCORE} berabere kaldı.',
        'Zorlu Avrupa karşılaşmasında {CLUB} ile {OPP} yenişemedi.',
        '{CLUB}, Devler Ligi\'nde {OPP} karşısında değerli bir puanı hanesine yazdırdı.',
        'Büyük mücadeleye sahne olan Şampiyonlar Ligi gecesinde eşitlik bozulmadı.',
        '{VENUE} oynanan Avrupa mücadelesinde {CLUB} ve {OPP} 1\'er puanla ayrıldı.'
      ],
      tails: [
        'Alınan 1 puan tur hesapları açısından önemini koruyor. #UCL',
        '{CLUB}, zorlu rakibi karşısında ortaya koyduğu dirençle dikkat çekti.',
        'Avrupa arenasında puanını artıran {CLUB}, üst tur iddiasını sürdürdü. #UCL #{TAG}',
        'Karşılaşmada iki ekip de zaman zaman galibiyete yaklaştı.',
        'Gözler şimdiden bir sonraki Şampiyonlar Ligi haftasına çevrildi. #UCL'
      ]
    },

    ucl_loss: {
      heads: [
        'UEFA ŞAMPİYONLAR LİGİ | {HOME} {SCORE} {AWAY} —',
        'AVRUPA\'DA ZOR GECE | {HOME} {SCORE} {AWAY} —',
        'MAÇ SONUCU (UCL) | {HOME} {SCORE} {AWAY} —',
        'DEVLER LİGİ\'NDE PUAN ÇIKMADI | {HOME} {SCORE} {AWAY} —',
        'AVRUPA\'DA MAĞLUBİYET | {HOME} {SCORE} {AWAY} —',
        'MS (UCL) | {HOME} {SCORE} {AWAY} —'
      ],
      bodies: [
        '{CLUB}, UEFA Şampiyonlar Ligi\'nde {OPP} karşısında sahadan mağlup ayrıldı.',
        'Zorlu Avrupa gecesinde {CLUB}, {OPP}\'a {SCORE} boyun eğdi.',
        '{CLUB}, Devler Ligi\'nde {VENUE} karşılaştığı {OPP} karşısında puan alamadı.',
        'Yüksek tempoda geçen Şampiyonlar Ligi karşılaşmasını {OPP} {SCORE} kazandı.',
        'Avrupa arenasında güçlü rakibi {OPP} ile karşılaşan {CLUB}, sahadan yenilgiyle ayrıldı.'
      ],
      tails: [
        '{CLUB}, bir sonraki Avrupa maçında telafi arayacak. #UCL',
        'Karşılaşmada rakibin bitiriciliği skorda belirleyici rol oynadı.',
        'Teknik direktör {MANAGER}, Avrupa temposundan önemli dersler çıkardıklarını söyledi. #UCL',
        '{CLUB} cephesinde tüm dikkat yeniden lig ve kalan Avrupa maçlarına çevrildi. #{TAG}',
        'Maç sonu oyuncuların üzgün olduğu gözlendi. #UCL'
      ]
    },

    transfer_in: {
      heads: [
        'RESMİ |',
        'SON DAKİKA |',
        'TRANSFER RESMİYET KAZANDI |',
        'YENİ TRANSFER |',
        'KULÜPTEN RESMİ AÇIKLAMA |',
        'İMZALAR ATILDI |'
      ],
      bodies: [
        '{CLUB}, {OPP} forması giyen {PLAYER} ({POS}) ile sözleşme imzaladığını açıkladı.',
        '{CLUB}, kadrosunu {PLAYER} ile güçlendirdi.',
        '{PLAYER} artık {CLUB} forması giyecek; kulüpler {FEE} karşılığında anlaşmaya vardı.',
        '{CLUB} Başkanı {PRESIDENT} yönetiminde kadroya katılan {PLAYER} resmen duyuruldu.',
        '{CLUB}, {POS} bölgesine takviye olarak {PLAYER} transferini tamamladı.',
        'Uzun süredir gündemde olan {PLAYER}, {CLUB} ile resmi sözleşmeye imza attı.'
      ],
      tails: [
        'Transferin maliyeti {FEE} olarak kayıtlara geçti.',
        '{AGE} yaşındaki oyuncunun kısa sürede takım antrenmanlarına katılması bekleniyor.',
        'Resmi duyuru kulübün iletişim kanallarından paylaşıldı. #{TAG}',
        'Bonservis/bedel bilgisi {FEE} olarak açıklandı; taraftarlar transferi coşkuyla karşıladı.',
        '{MANAGER}\'ın yeni transferi kadro planlamasında önemli bir rolde düşündüğü öğrenildi.',
        '{CLUB}, transfer döneminde iddiasını bir kez daha ortaya koydu. #{TAG}'
      ]
    },

    transfer_out: {
      heads: [
        'RESMİ |',
        'AYRILIK RESMİLEŞTİ |',
        'TRANSFER RAPORU |',
        'SON DAKİKA |',
        'VEDA AÇIKLAMASI |'
      ],
      bodies: [
        '{CLUB}, {PLAYER} transferi konusunda {OPP} ile anlaşma sağlandığını duyurdu.',
        '{CLUB} forması giyen {PLAYER}, {OPP} kulübüne transfer oldu.',
        '{CLUB}, {PLAYER} ile yollarını ayırdı; oyuncu kariyerine {OPP} formasıyla devam edecek.',
        '{PLAYER}, resmi işlemlerin tamamlanmasıyla birlikte {CLUB}\'dan {OPP}\'a katıldı.',
        '{CLUB} yönetimi, {OPP}\'un {PLAYER} için yaptığı teklifi kabul ederek satışı tamamladı.'
      ],
      tails: [
        'Kulüp kasasına bu satıştan {FEE} bonservis geliri girdi.',
        'Kulüp, {PLAYER}\'a emeklerinden dolayı teşekkür ederek yeni kariyerinde başarılar diledi.',
        'Elde edilen {FEE}\'luk gelirin yeni transfer bütçesine aktarılması bekleniyor. #{TAG}',
        'Bu ayrılığın ardından {CLUB}\'un {POS} bölgesine takviye yapıp yapmayacağı merak konusu.',
        'Transfer resmi olarak kayıtlara geçti. #{TAG}'
      ]
    },

    manager_hire: {
      heads: [
        'RESMİ |',
        'SON DAKİKA |',
        'TEKNİK HEYETTE YENİ DÖNEM |',
        'YENİ TEKNİK DİREKTÖR |',
        'KULÜPTEN AÇIKLAMA |'
      ],
      bodies: [
        '{CLUB}, teknik direktörlük görevi için {MANAGER} ile anlaşma sağlandığını açıkladı.',
        '{CLUB}\'da takımın yeni teknik direktörü {MANAGER} oldu.',
        'Başkan {PRESIDENT} yönetimindeki {CLUB}, teknik heyeti {MANAGER}\'a emanet etti.',
        '{CLUB}, yapılan görüşmelerin ardından {MANAGER} ile resmi sözleşme imzaladı.',
        'Teknik direktör arayışını sonlandıran {CLUB}, {MANAGER} ile el sıkıştı.'
      ],
      tails: [
        '{MANAGER}\'ın ilk antrenmanına yarın çıkması bekleniyor.',
        'Başkan {PRESIDENT}, yeni dönem için camiaya birlik ve güven mesajı verdi. #{TAG}',
        'Yeni teknik direktörün oyun sistemi ve kadro tercihleri şimdiden merak konusu.',
        'Kulüp, yeni dönemde hedeflerin zirve olduğunu vurguladı.',
        'Anlaşma spor kamuoyunda geniş yankı uyandırdı. #{TAG}'
      ]
    },

    referee_rant: {
      heads: [
        'GÜNDEM |',
        'AÇIKLAMA |',
        'SON DAKİKA |',
        'HAKEM TEPKİSİ |'
      ],
      bodies: [
        '{CLUB} Başkanı {PRESIDENT}, karşılaşmanın hakem ve VAR yönetimine yönelik sert açıklamalarda bulundu.',
        '{CLUB} cephesinden maçtaki tartışmalı kararlara sert tepki geldi.',
        'Başkan {PRESIDENT}, hakem standartlarının kabul edilemez olduğunu ifade etti.',
        '{CLUB} yönetimi, karşılaşmadaki kritik pozisyonlarla ilgili resmi tepki gösterdi.',
        'Maç sonu kameraların karşısına geçen Başkan {PRESIDENT}, hakem yönetimini eleştirdi.'
      ],
      tails: [
        'Açıklamalar spor kamuoyunda geniş yankı uyandırdı.',
        'Konunun disiplin kurulu gündemine gelip gelmeyeceği merak ediliyor. #{TAG}',
        'Taraftarlar kulübün haklarını savunan bu çıkışa yoğun destek verdi.',
        'Tartışmalı kararlar hafta boyunca spor programlarının ana başlığı olacak.'
      ]
    },

    locker_hype: {
      heads: [
        'KULÜP HABERİ |',
        'GÜNDEM |',
        'TESİSLERDEN |',
        'BİRLİK MESAJI |'
      ],
      bodies: [
        '{CLUB} Başkanı {PRESIDENT}, tesislerde teknik heyet ve futbolcularla bir araya geldi.',
        '{CLUB} cephesinde yeni haftalar öncesi güçlü bir kenetlenme mesajı verildi.',
        'Başkan {PRESIDENT}, yönetim ve takımın sezon hedeflerine tam odaklandığını açıkladı.',
        'Tesislerde gerçekleşen toplantıda {CLUB} camiası birlik ve beraberlik vurgusu yaptı.',
        '{CLUB}\'da moral ve motivasyonun üst seviyede olduğu kulüp kaynaklarınca paylaşıldı.'
      ],
      tails: [
        'Takım, sıradaki karşılaşmanın hazırlıklarını yüksek tempoda sürdürüyor.',
        'Yönetimin bu desteği soyunma odasında olumlu karşılandı. #{TAG}',
        'Taraftarlar sosyal medyadan kulübe yoğun destek mesajları paylaştı.',
        'Kulüp içi atmosferin sahaya nasıl yansıyacağı merakla bekleniyor.'
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 2B) İSTATİSTİK / OPTA HESAPLARI (964 Kombinasyon)
  // --------------------------------------------------------------------------
  var STATS_POOLS = {
    win: {
      heads: [
        '{USER_SHOTS} -',
        '%{USER_POSS} -',
        '{USER_XG} -',
        '{USER_OT} -',
        '{RANK}. -',
        '{PTS} -',
        'MAÇ VERİSİ |'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında çektiği {USER_SHOTS} şutun {USER_OT}\'inde isabet buldu ve {USER_XG} xG üreterek {SCORE} kazandı.',
        '{OPP} karşısında topa %{USER_POSS} oranında sahip olan {CLUB}, {LEAGUE}\'de puanını {PTS}\'e çıkardı.',
        '{CLUB}, {OPP} maçında {USER_XG} gol beklentisi yakalarken rakibine yalnızca {OPP_XG} xG şansı tanıdı.',
        '{OPP} galibiyetiyle {PTS} puana ulaşan {CLUB}, {LEAGUE} sıralamasında {RANK}. basamakta yer alıyor.',
        '{CLUB} ({SCORE} {OPP}): Topla Oynama %{USER_POSS} • Şut {USER_SHOTS} ({USER_OT} isabet) • xG {USER_XG}.',
        '{VENUE} {OPP} karşısında {USER_SHOTS} kez rakip kaleyi yoklayan {CLUB}, 3 puanı net bir veri üstünlüğüyle aldı.',
        '{MANAGER} yönetimindeki {CLUB}, {OPP} maçında %{USER_POSS} top hakimiyeti ve {USER_XG} xG ile sahadan galip ayrıldı.'
      ],
      tails: [
        'Hakimiyet.',
        'Verimlilik.',
        'Kontrol.',
        'İstikrar.',
        'Baskın.',
        'Keskinlik.',
        'Üstünlük.'
      ]
    },

    draw: {
      heads: [
        '{USER_XG} vs {OPP_XG} -',
        '{USER_SHOTS} -',
        '%{USER_POSS} -',
        '{USER_OT} -',
        'MAÇ VERİSİ |',
        'İSTATİSTİK |'
      ],
      bodies: [
        '{CLUB} ile {OPP} arasındaki {SCORE}\'lik maçta gol beklentisi {USER_XG}\'e {OPP_XG} olarak kaydedildi.',
        '{CLUB}, {OPP} kalesine {USER_SHOTS} şut göndermesine rağmen karşılaşmadan 1 puanla ayrıldı.',
        'Topa %{USER_POSS} oranında sahip olan {CLUB}, {USER_OT} isabetli şutla eşitliği bozamadı ({SCORE}).',
        '{HOME} {SCORE} {AWAY}: {CLUB} topla oynama %{USER_POSS}, toplam şut {USER_SHOTS}, xG {USER_XG}.',
        '{CLUB} ile {OPP} arasında dengeli geçen maçta iki ekip de {PTS} puanlık yarışta 1\'er puan aldı.',
        '{VENUE} oynanan mücadelede {CLUB} ({USER_XG} xG) ile {OPP} ({OPP_XG} xG) puanları paylaştı.'
      ],
      tails: [
        'Denge.',
        'Direnç.',
        'Kilit.',
        'Eşitlik.',
        'Sıkışma.',
        'Paylaşım.'
      ]
    },

    loss: {
      heads: [
        '{OPP_XG} -',
        '%{USER_POSS} -',
        '{USER_SHOTS} -',
        '{USER_OT} -',
        'MAÇ VERİSİ |',
        'KRİTİK VERİ |'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında kalesinde {OPP_XG} xG gördü ve {USER_SHOTS} şut çektiği maçtan puansız ayrıldı ({SCORE}).',
        '{OPP} maçında topa %{USER_POSS} sahip olan {CLUB}, {USER_OT} isabetli şutta kaldı ve {SCORE} mağlup oldu.',
        '{CLUB} ({SCORE} {OPP}): Şut {USER_SHOTS} ({USER_OT} isabet) • xG {USER_XG} - {OPP_XG} • Lig Sırası: {RANK}.',
        '{CLUB}, {USER_XG} gol beklentisi ürettiği karşılaşmada rakibinin {OPP_XG} xG\'sine engel olamadı.',
        '{VENUE} {OPP}\'a kaybeden {CLUB}, {WEEK}. haftayı {PTS} puanda ve {RANK}. sırada kapattı.',
        '{OPP} karşısında yalnızca {USER_OT} isabetli şut bulabilen {CLUB} hücumda üretkenlikten uzak kaldı.'
      ],
      tails: [
        'Uyarı.',
        'Tıkanıklık.',
        'Sinyal.',
        'Kırılma.',
        'Düşüş.',
        'Alarm.'
      ]
    },

    transfer_in: {
      heads: [
        'PİYASA VERİSİ |',
        '{OVR} -',
        'TRANSFER VERİSİ |',
        '{AGE} YAŞ -',
        'PROFİL |'
      ],
      bodies: [
        '{PLAYER} ({AGE} yaş, {POS}, OVR {OVR}) → {CLUB}. Ödenen bonservis/bedel: {FEE}.',
        '{CLUB}\'un yeni transferi {PLAYER}, {POS} mevkisinde kadronun en önemli kozlarından biri olacak ({FEE}).',
        '{OPP} kulübünden kadroya katılan {PLAYER} (OVR {OVR}), {CLUB} ortalamasını yukarı çekiyor.',
        '{CLUB}, {AGE} yaşındaki {PLAYER} için {FEE} yatırım yaparak {POS} hattını güçlendirdi.',
        '{PLAYER} → {CLUB} ({FEE}) | Mevki: {POS} • Yaş: {AGE} • Güç Derecesi: {OVR}.'
      ],
      tails: [
        'Takviye.',
        'Yatırım.',
        'Kalite.',
        'Hamle.',
        'Güçlendirme.'
      ]
    },

    transfer_out: {
      heads: [
        'PİYASA VERİSİ |',
        '{FEE} -',
        'SATIŞ RAPORU |',
        'TRANSFER VERİSİ |'
      ],
      bodies: [
        '{PLAYER} ({AGE} yaş, {POS}, OVR {OVR}) {CLUB} → {OPP} ({FEE}).',
        '{CLUB}, {PLAYER}\'ın {OPP} kulübüne satışından {FEE} gelir elde etti.',
        '{POS} oyuncusu {PLAYER}, {FEE} karşılığında {CLUB}\'dan ayrılarak {OPP}\'a katıldı.',
        '{CLUB} mali bilançosuna {PLAYER} transferinden +{FEE} nakit girişi kaydedildi.'
      ],
      tails: [
        'Bilanço.',
        'Gelir.',
        'Dengeleme.',
        'Veda.'
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 2C) MUHABİR & KULİS HESAPLARI (769 Kombinasyon)
  // --------------------------------------------------------------------------
  var INSIDER_POOLS = {
    transfer_in: {
      heads: [
        'HERE WE GO! 🚨',
        'ÖZEL |',
        'BİTTİ. ✍️',
        'SICAK GELİŞME |',
        'KULİS |',
        'SON DAKİKA DUYUMU |',
        'DOĞRULANDI |'
      ],
      bodies: [
        '{CLUB}, {PLAYER} transferini {FEE} karşılığında resmen tamamladı.',
        '{CLUB} yönetimi, {OPP} ile yürütülen görüşmelerde mutlu sona ulaştı: {PLAYER} ({FEE}) tamam.',
        'Kulüp kaynaklarından edindiğim bilgiye göre Başkan {PRESIDENT} bu transferde bizzat devreye girdi ve {PLAYER} işini bitirdi.',
        '{PLAYER} → {CLUB}. {OPP} kulübüyle {FEE} üzerinden el sıkışıldı, tüm evraklar imzalandı.',
        '{CLUB}, {POS} bölgesi için uzun süredir takip ettiği {PLAYER} transferini {FEE} bedelle noktaladı.',
        'Gece boyu süren pazarlıklar sonuç verdi; {PLAYER} yeni sezonda {CLUB} forması giyecek ({FEE}).',
        'Avrupa\'dan başka talipleri de bulunan {PLAYER}, Başkan {PRESIDENT}\'ın projesini seçerek {CLUB}\'a evet dedi.'
      ],
      tails: [
        'Resmi evraklar tamamlandı, oyuncu takıma katılıyor.',
        'Sağlık kontrolleri ve saha içi sunum kısa sürede yapılacak.',
        'Yönetim cephesinde bu imzadan dolayı büyük memnuniyet var.',
        'Teknik direktör {MANAGER}\'ın özellikle istediği bir profildi.',
        'Piyasadaki en dikkat çekici hamlelerden biri oldu. #{TAG}',
        'Sırada başka bir takviye olup olmayacağını takipteyim.'
      ]
    },

    transfer_out: {
      heads: [
        'ÖZEL |',
        'TRANSFER TAMAMLANDI |',
        'KULİS |',
        'BİTTİ |',
        'SON BİLGİ |'
      ],
      bodies: [
        '{CLUB}, {PLAYER} için {OPP} kulübünden gelen {FEE}\'luk teklifi kabul etti.',
        '{PLAYER}, {CLUB}\'dan ayrılarak {OPP} ile sözleşme imzaladı ({FEE}).',
        'Kulüp kaynakları doğruladı: {CLUB}, {PLAYER} satışından kasasına {FEE} koydu.',
        'Başkan {PRESIDENT} ve kurmayları {OPP} ile {FEE} üzerinden kesin anlaşmaya vardı; {PLAYER} ayrılıyor.',
        '{PLAYER}\'ın {OPP}\'a transferinde tüm pürüzler giderildi ve imzalar atıldı ({FEE}).'
      ],
      tails: [
        'Yönetimin bu bütçeyi yeni bir yıldız takviyesinde kullanması bekleniyor.',
        '{CLUB} transfer komitesi şimdiden {POS} bölgesi için alternatif listesini açtı.',
        'Kulüp ekonomisi açısından oldukça rahatlatıcı bir satış oldu.',
        'Oyuncu takım arkadaşlarıyla vedalaştı. #{TAG}',
        'Kulislerde yeni bir hamle için sıcak saatler yaşanıyor.'
      ]
    },

    manager_hire: {
      heads: [
        'ÖZEL |',
        'KULİS |',
        'İMZALAR ATILDI |',
        'DOĞRULANDI |',
        'TESİSLERDEN ÖZEL |'
      ],
      bodies: [
        '{CLUB}, yeni teknik direktörü {MANAGER} ile her konuda anlaşmaya vardı.',
        'Edindiğim bilgiye göre {MANAGER}, {CLUB} yönetimiyle yaptığı görüşmede oyun planını sundu ve anlaşma sağlandı.',
        'Başkan {PRESIDENT}, yeni dönem yapılanmasının başına {MANAGER}\'ı getirme kararını resmileştirdi.',
        'Kulislerde adı geçen isimler arasından sıyrılan {MANAGER}, {CLUB} ile sözleşme imzaladı.',
        '{CLUB} yönetim kurulu uzun değerlendirmelerin ardından {MANAGER} isminde birleşti.'
      ],
      tails: [
        'Yeni hocanın ilk hedefi kadro içindeki rolleri netleştirmek olacak.',
        'Transfer listesi konusunda Başkan {PRESIDENT} ile ilk toplantı yarın yapılacak.',
        'Soyunma odasında değişimin olumlu bir hava yaratması bekleniyor. #{TAG}',
        'Tesislerde yeni dönem resmen başlıyor.'
      ]
    },

    post_win: {
      heads: [
        'KULİS |',
        'SOYUNMA ODASINDAN |',
        'TESİSLERDEN SON BİLGİ |',
        'ÖZEL NOT |',
        'MAÇ SONU KULİSİ |'
      ],
      bodies: [
        '{OPP} galibiyeti ({SCORE}) sonrası {CLUB} soyunma odasında atmosfer zirvede.',
        'Başkan {PRESIDENT}, {SCORE}\'lık galibiyetin ardından soyunma odasına inerek takımı tek tek tebrik etti.',
        '{CLUB} tesislerinde moraller en üst seviyede; {MANAGER} ve ekibine yönetimden tam destek var.',
        'Edindiğim bilgiye göre {OPP} galibiyeti sonrası takım içi birliktelik sezonun en yüksek noktasına ulaştı.',
        '{CLUB} cephesinde {SCORE}\'lık zafer sonrası gözler şimdiden sıradaki kritik fikstüre çevrildi.'
      ],
      tails: [
        'Yönetim, galibiyet serisinin sürmesi halinde takıma ekstra motivasyon planlıyor.',
        'Futbolcuların {MANAGER}\'ın oyun planına inancı tam görünüyor.',
        'Kulüp koridorlarında şampiyonluk inancı her zamankinden daha yüksek. #{TAG}',
        'Hafta içi antrenmanlarının oldukça neşeli geçmesi bekleniyor.',
        'Başkan {PRESIDENT}\'ın maç sonu yüzündeki rahatlama dikkat çekti.'
      ]
    },

    post_loss: {
      heads: [
        'KULİS |',
        'ÖZEL |',
        'TESİSLERDEN SON BİLGİ |',
        'SICAK KULİS |',
        'MAÇ SONU NOTU |'
      ],
      bodies: [
        '{OPP} mağlubiyeti ({SCORE}) sonrası {CLUB} tesislerinde yönetim ve teknik heyet arasında durum değerlendirmesi yapılması bekleniyor.',
        '{CLUB} cephesinde {SCORE}\'lık yenilgi sonrası transfer komitesinin kadro eksikleri için yeniden masaya oturacağı konuşuluyor.',
        'Soyunma odasında {OPP} yenilgisinin ardından uzun süren bir değerlendirme toplantısı yapıldığı öğrenildi.',
        'Başkan {PRESIDENT}\'ın {SCORE}\'lık skor sonrası oldukça üzgün olduğu ve {MANAGER} ile detaylı bir rapor görüşmesi planladığı belirtiliyor.',
        'Kulüp kaynaklarına göre {CLUB}\'da bu mağlubiyet sonrası bazı mevkilerde forma rekabeti sertleşecek.'
      ],
      tails: [
        'Önümüzdeki 2 haftalık periyot takımın gidişatı açısından kritik görülüyor.',
        'Yönetim kanadında panik yok ancak sahada acil bir reaksiyon bekleniyor.',
        'Tesislerde hafta boyunca yoğun bir taktik çalışma programı uygulanacak.',
        'Bazı oyuncuların performansının teknik heyet tarafından mercek altına alındığı konuşuluyor. #{TAG}',
        'Camianın gözü gelecek haftaki tepkide olacak.'
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 2D) TAKTİK & ANALİZ HESAPLARI (823 Kombinasyon)
  // --------------------------------------------------------------------------
  var ANALYST_POOLS = {
    win: {
      heads: [
        'ANALİZ |',
        'TAKTİK NOTU |',
        'SAHA İÇİ BAKIŞ |',
        'MAÇ RAPORU |',
        '90 DAKİKA ANALİZİ |',
        'OYUN OKUMASI |'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında ({SCORE}) orta saha geçişlerini son derece doğru yönetti.',
        '{CLUB}, {USER_XG} xG ürettiği karşılaşmada topu %{USER_POSS} ile elinde tutarak rakibin direncini kırdı.',
        'Büyük takım refleksi tam olarak budur: {CLUB}, {VENUE} {OPP} karşısında oyunu kontrol altında tutup {SCORE} kazandı.',
        'Skorun ötesinde {CLUB}\'un saha içi yerleşimi ve bloklar arası mesafesi dikkat çekiciydi.',
        '{LEAGUE} {WEEK}. haftasında {CLUB}, {USER_SHOTS} şutla rakip kaleyi baskı altına aldı.',
        '{MANAGER}\'ın oyun planı özellikle ikinci yarıda {OPP} savunmasını çözmekte çok etkili oldu.',
        'Topsuz oyundaki pres disiplini, {CLUB}\'un {OPP} karşısında {SCORE} kazanmasının anahtarıydı.'
      ],
      tails: [
        '{SCORER_NOTE}',
        'Bu oyun süreklilik kazanırsa zirve yarışında ibre net biçimde {CLUB}\'dan yana döner.',
        '{MANAGER} yönetiminde takımın özgüveni ve pas kalitesi haftadan haftaya yükseliyor.',
        'Özellikle üçüncü bölgedeki doğru kararlar skoru erkenden lehlerine çevirdi.',
        'Ligde {RANK}. sıradaki {CLUB}, oyun gücüyle puan tablosunun hakkını veriyor. #{TAG}',
        'Savunma-hücum dengesi bu sezon izlediğimiz en olgun seviyelerden birindeydi.'
      ]
    },

    draw: {
      heads: [
        'ANALİZ |',
        'TAKTİK DEĞERLENDİRME |',
        'SAHA İÇİ NOTU |',
        'MAÇ OKUMASI |',
        '90 DAKİKA ÖZETİ |'
      ],
      bodies: [
        '{CLUB} - {OPP} ({SCORE}): Topa sahip olma ve pozisyon üretimi yeterli olsa da son bölgede karar kalitesi 2 puana mal oldu.',
        '{OPP} savunma bloklarını iyi kapattı, {CLUB} ({USER_XG} xG) kilidi açacak ekstra pas bağlantısını bulmakta zorlandı.',
        '{SCORE} biten mücadelede {MANAGER}\'ın hamleleri oyunun temposunu artırdı ancak bitiricilik sorunu puan kaybına yol açtı.',
        'Orta sahada %{USER_POSS} üstünlük kuran {CLUB}, rakip ceza sahası içinde aradığı boşlukları üretemedi.',
        'İki takımın da risk almaktan kaçındığı bölümlerde maç doğal olarak dengeye oturdu ({SCORE}).',
        '{USER_SHOTS} şutluk baskıya rağmen skoru koruyamayan veya kilidi açamayan {CLUB}, haftayı 1 puanla kapattı.'
      ],
      tails: [
        'Kapalı savunmalara karşı kanat genişliği ve duran top çeşitliliği artırılmalı.',
        'Bu tip maçları çözecek ekstra bireysel kalite, sezon sonunda şampiyonluğu belirler.',
        'Oyun planı kötü değildi ancak ceza sahası içi etkinlik mutlaka yukarı çekilmeli.',
        'Haftaya daha keskin bir son vuruş performansı şart. #{TAG}',
        '{CLUB}\'un fikstür yoğunluğunda bu puan kaybını hızlıca telafi etmesi gerekiyor.'
      ]
    },

    loss: {
      heads: [
        'ANALİZ |',
        'TAKTİK NOTU |',
        'KRİTİK TESPİT |',
        'MAÇ RAPORU |',
        'OYUN ELEŞTİRİSİ |',
        '90 DAKİKA ANALİZİ |'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında ({SCORE}) geçiş savunmasında ciddi boşluklar verdi.',
        '{CLUB} %{USER_POSS} topla oynasa da üretkenlikte zorlandı ve yalnızca {USER_OT} isabetli şutta kaldı.',
        'Sadece skor değil, oyun içi kopukluk da düşündürücü: {CLUB} ikili mücadelelerde {OPP}\'un gerisinde kaldı.',
        'Rakibin {OPP_XG} xG bulması, {CLUB} savunma hattı ve ön libero bağlantısı için net bir alarm sinyali.',
        '{MANAGER}\'ın tercih ettiği oyun planı {OPP} presi karşısında oyun kurulumunda tıkandı ({SCORE}).',
        'Top kayıplarının ardından geri dönüş hızı düşük kalınca {OPP} cezayı kesti ({SCORE}).'
      ],
      tails: [
        '{MANAGER}\'ın orta saha kurgusunu ve savunma çizgisini acilen gözden geçirmesi gerekiyor.',
        'Topa sahip olmak tek başına yetmiyor; dikine pas hızı mutlaka artmalı.',
        'Hafta içi taktik çalışmalarda ilk odak noktası savunma arkası koşuları olmalı.',
        'Bu tür maçlarda skor geriye düştüğünde takımın oyun disiplininden kopmaması gerekiyor. #{TAG}',
        'Kadro kalitesi bu skorun üzerinde; sorun fiziksel tempo ve yerleşim hatasında.',
        'Zirve takibi için gelecek hafta hem mental hem taktik bir toparlanma şart.'
      ]
    },

    transfer_in: {
      heads: [
        'TAKTİK BAKIŞ |',
        'TRANSFER ANALİZİ |',
        'SCOUT RAPORU |',
        'KADRO MÜHENDİSLİĞİ |',
        'PROFİL İNCELEMESİ |'
      ],
      bodies: [
        '{PLAYER} ({POS}, {AGE}) profili {CLUB}\'un mevcut oyun yapısına doğrudan uyuyor.',
        '{CLUB}, {PLAYER} hamlesiyle ({FEE}) kadronun kalite tavanını ve rotasyon gücünü yukarı çekti.',
        'OVR {OVR} seviyesindeki {PLAYER}, {MANAGER}\'ın elini özellikle büyük maçlarda ciddi biçimde rahatlatacaktır.',
        '{POS} bölgesindeki ihtiyaca nokta atışı bir profil seçildi: {PLAYER} kısa sürede fark yaratabilir.',
        'Hem yaş ({AGE}) hem kalite ({OVR}) dengesi açısından {PLAYER} ({FEE}) akılcı bir yatırım.'
      ],
      tails: [
        'Doğru rolde kullanılırsa bu sezon lige damga vurabilecek potansiyele sahip.',
        'Kadro derinliği açısından sezonun ikinci yarısında kritik bir koz olacaktır.',
        'Teknik ekibin bu profilden maksimum verim alması şampiyonluk şansını artırır. #{TAG}',
        'Fiziksel adaptasyon sürecini hızlı atlatırsa ilk 11\'in vazgeçilmezi olur.',
        'Yönetim kadro planlamasında doğru bir eksikliği kapattı.'
      ]
    },

    manager_hire: {
      heads: [
        'ANALİZ |',
        'TAKTİK BEKLENTİ |',
        'YENİ DÖNEM RAPORU |',
        'SİSTEM BAKIŞI |'
      ],
      bodies: [
        '{MANAGER}\'ın {STYLE} odaklı futbol anlayışı {CLUB} kadrosuyla ne kadar örtüşecek, en kritik soru bu.',
        '{CLUB}\'un mevcut oyuncu profili, {MANAGER}\'ın {STYLE} prensiplerine geçiş için önemli avantajlar barındırıyor.',
        'Teknik direktör değişikliğiyle birlikte {CLUB}\'da hem topa sahip olma hem pres alışkanlıkları değişecek.',
        '{MANAGER} gibi sistem odaklı bir ismin gelişi, {CLUB}\'un saha içi kimliğini yeniden tanımlayabilir.',
        'Başkan {PRESIDENT}\'ın {MANAGER} tercihi, kulübün kısa vadeli sonuçtan çok oyun planı aradığını gösteriyor.'
      ],
      tails: [
        'İlk 4-5 haftalık periyot yeni sistemin oturma hızını net şekilde gösterecek.',
        'Kadro içi rol dağılımında sürpriz oyuncuların parladığını görebiliriz.',
        'Taraftarın sabrı ve yönetimin desteği bu geçiş sürecinde belirleyici olacak. #{TAG}',
        'Ligdeki taktik rekabete yeni bir renk geleceği kesin.'
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 2E) TARAFTAR & TRİBÜN HAVUZLARI (18.359 Kombinasyon)
  // --------------------------------------------------------------------------
  var FAN_POOLS = {
    win_normal: {
      sentiment: 'positive',
      heads: [
        'İşte aradığımız futbol bu!', 'Helal olsun takıma!', '3 puan tertemiz geldi.',
        'Bugün sahada bambaşka bir enerji vardı.', 'Çok kritik bir galibiyet aldık.',
        'Şampiyonluk yürüyüşü devam ediyor!', 'Bu galibiyet ilaç gibi geldi.',
        'Taraftar bugün stattan mutlu ayrılıyor.', 'Takım taş gibi oynadı resmen.',
        'Hafta sonu keyfimiz yerine geldi.', 'Ayağınıza sağlık çocuklar!',
        'İzlemesi acayip keyifli bir 90 dakikaydı.', 'Böyle oynayınca yenilmek imkansız.',
        'Mücadele gücü tavan yapmış bugün.', 'Yüzümüzü kara çıkarmadınız be!',
        'Akşamımız şenlendi vallahi!', 'Harika bir 3 puan daha kasada!', 'Bu takım beni acayip heyecanlandırıyor!'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında {SCORE} ile haklı bir 3 puan aldı.',
        '{VENUE} {OPP} karşısında {SCORE} kazanmak hiç kolay iş değil.',
        'Başkan {PRESIDENT} ve {MANAGER} yönetiminde {CLUB} adım adım hedefe yürüyor.',
        '{SCORE} skorla {OPP} engelini geçtik, oyun disiplini şahaneydi.',
        '{CLUB} bugün ne yaptığını bilen bir büyük takım gibi oynadı.',
        'Orta saha presi rakibi boğdu, {SCORE} ile noktayı koyduk.',
        '{OPP} karşısında maçı baştan sona kontrol ettik ({SCORE}).',
        'Takım içi moral tavan yapmış belli, {CLUB} kolay kolay durmaz.',
        'Bu tempoyla gidersek sezon sonu kupa bizim!',
        'Savunma sağlam, hücum üretkendi; {SCORE} tertemiz sonuç.',
        'Ligde {RANK}. sıradayız, {PTS} puanla zirve takibi sürüyor.',
        '{SCORER_FAN} bugün formanın hakkını sonuna kadar verdi!',
        'Top bizdeyken çok rahattık, %{USER_POSS} hakimiyetle {OPP}\'u yorduk.',
        'Bütün takım tek vücut olmuş gibi oynuyor, {SCORE} az bile!',
        '{MANAGER} takımı iyice oturtmuş, pas trafiği göz kamaştırıyordu.',
        'Bu hafta da kayıpsız geçtik, {PTS} puanla yolumuza bakıyoruz!'
      ],
      tails: [
        'Devam böyle! 🔥', 'Helal olsun çocuklara 👏', 'Sıradaki gelsin!',
        'Başkanın yüzü gülüyor 😎', '#{TAG}', 'Böyle oynayın canımızı yiyin!',
        'Puan tablosuna bakıp keyiflenme vakti 📊', 'Şampiyonluk modu açıldı 🏆',
        'Yolumuz açık olsun!', 'Tribünler sizinle gurur duyuyor ❤️',
        'Nazar değmesin bu takıma 🧿', 'Keyiften çayımı tazeledim ☕'
      ]
    },

    win_tight: {
      sentiment: 'positive',
      heads: [
        'KALBİM DAYANMIYORDU AMA ALDIK! 😅', 'ZOR OLDU AMA ÇOK TATLI OLDU!', 'İŞTE ŞAMPİYONLUK MAÇI BUDUR!',
        'SON DÜDÜĞE KADAR NEFESİMİ TUTTUM!', 'TERE YAĞINDAN KIL ÇEKER GİBİ 3 PUAN!',
        'BU TÜR MAÇLARI KAZANAN ŞAMPİYON OLUR!', 'ÖMRÜMDEN 5 YIL GİTTİ AMA DEĞDİ!',
        'KOLAY DEĞİLDİ AMA SÖKE SÖKE ALDIK!', 'İNANILMAZ MÜCADELE!',
        'TANSİYONUM TAVAN YAPTI AMA KAZANDIK!', 'DİŞE DİŞ MAÇ, 3 PUAN BİZİM!', 'SON SANİYEYE KADAR SAVAŞTIK!'
      ],
      bodies: [
        '{OPP} çok direndi ama {CLUB} {SCORE} ile 3 puanı koparmayı bildi!',
        'Sıkıştığın maçta bile {SCORE} kazanıyorsan büyük takımsın.',
        '{VENUE} {OPP} karşısında son ana kadar savaşan tüm oyuncuları ayakta alkışlıyorum.',
        'Başkan {PRESIDENT} kesin tribünde tırnaklarını yemiştir ama sonuç {SCORE}! 😂',
        '{SCORER_FAN} resmen maçı tek başına çözdü, helal olsun!',
        'Bu ligde kolay maç yok, {OPP} karşısında {SCORE} altın değerinde.',
        'Son 10 dakikada saat durdu sandım ama {CLUB} bırakmadı!',
        'Yüreğini ortaya koyan bir takım izledik, {SCORE} ile 3 puan cebimizde.',
        '{MANAGER}\'ın son bölümdeki hamleleri maçı tutmamızı sağladı.',
        'Puan tablosunda altın gibi 3 puan daha, artık {PTS} puandayız!'
      ],
      tails: [
        '3 puan 3 puandır! 🔥', 'Şampiyonluk böyle maçlarla gelir 🏆', 'Derin bir oh çektim 😮‍💨',
        'Helal olsun pes etmeyen takıma 👏', '#{TAG}', 'Kalp ilacı lazım bu maçlara 😂',
        'Mücadele ruhu geri dönmüş!', 'Zor maçları böyle geçeceğiz 💪'
      ]
    },

    win_clean: {
      sentiment: 'positive',
      heads: [
        'KALE DUVAR GİBİYDİ BUGÜN! 🧱', 'GOL YEMEDEN TERTEMİZ GALİBİYET!', 'SAVUNMA DERSİ VERDİK!',
        'RAKİBE NEFES ALDIRMADIK!', 'NE TOP OYNADIK BE!', 'KALECİMİZ ÇAY İÇTİ RESMEN! 😂',
        'SAHADA TEK TAKIM VARDI!', 'SIFIR STRES, TERTEMİZ 3 PUAN!',
        'GOLE KAPALI, GALİBİYETE AÇIK!', 'DEFANS HATTI TAŞ GİBİ!',
        'KALESİNDE DEVLEŞEN BİR TAKIM!', 'BU SAVUNMAYA ŞAPKA ÇIKARILIR! 🎩'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında kalesini kapatıp {SCORE} ile net bir galibiyet aldı.',
        'Hem gol yemiyoruz hem rahat skor buluyoruz ({SCORE}), {MANAGER} takımı harika oturtmuş.',
        'Defans hattı bugün geçit vermedi, {OPP} doğru düzgün pozisyon bile bulamadı.',
        'Başkan {PRESIDENT}\'ın kurduğu bu savunma hattı taş gibi duruyor!',
        'Kalecimizden stoperlerimize kadar herkes kusursuz oynadı ({SCORE}).',
        '{VENUE} gol yemeden {OPP}\'u geçmek büyük özgüven verir.',
        'Stres yaşamadan maç izlemeyi özlemişiz, {SCORE} tertemiz!',
        '{OPP} hücumcuları bizim stoperlerin cebinden çıkamadı bugün 😂',
        'Skor {SCORE}, kalede sıfır gol; bundan iyisi Şam\'da kayısı.',
        '{SCORER_FAN} attı, savunma kilitledi; mükemmel akşam!'
      ],
      tails: [
        'Clean sheet! 🧤🔥', 'Savunma şampiyonluk kazandırır 🏆', 'Nazar değmesin 🧿', '#{TAG}',
        'Sıfır stres, bol keyif 😎', 'Böyle devam çocuklar 👏', 'Rakiplere geçit yok!', 'Kusursuz maçtı!'
      ]
    },

    win_big: {
      heads: [
        'BU NEYDİ BÖYLE?! 🤯', 'RESMEN ŞOV YAPTIK!', 'SAHADA FUTBOL DERSİ VARDI!',
        'RAKİBİ ÇİMENE GÖMDÜK!', 'TARİHİ FARK! 🔥', 'ABİ BU TAKIM NE OYNUYOR?!',
        'GOL YAĞMURU! ⛈️⚽', 'KİM DURDURACAK BU TAKIMI?!', 'AKIL ALMAZ BİR PERFORMANS!',
        'MÜZİK AÇIN KUTLAMA BAŞLASIN! 🎶', 'FARKA BOĞDUK!', 'BU BİR FUTBOL RESİTALİ!',
        'SKOR TABELASI YETMEDİ! 😂', 'RAKİBE MERHAMET ETMEDİK!'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında {SCORE} ile adeta şov yaptı!',
        '{OPP} neye uğradığını şaşırdı, skor tabelası {SCORE} gösteriyor!',
        'Başkan {PRESIDENT} bu kadroyu kurarken boşuna güvenmemiş, {SCORE} nedir ya!',
        'PlayStation\'da bile zor olacak skor: {CLUB} {SCORE} {OPP}!',
        'Tribünler ayakta alkışlıyor, {CLUB} ligin üstünde bir futbol oynuyor.',
        'Her atakta gol kokusu vardı, {OPP} savunması dağıldı gitti.',
        'Bu skor rakiplere net bir gözdağı oldu: {SCORE}!',
        '{MANAGER} bugün resmen satranç oynadı, {OPP} çaresiz kaldı.',
        '{USER_SHOTS} şutla rakibi bunalttık, her vuruş tehlikeydi!',
        'Averajı da uçurduk, keyfimiz de tavan yaptı ({SCORE})!',
        '{SCORER_FAN} ve arkadaşları bugün resmen sanat icra etti!',
        'Stada gelen taraftarlar bilet parasının 10 katı şov izledi!'
      ],
      tails: [
        'HEYKELİNİ DİKİN BAŞKANIN! 🗽', 'Rakipler titriyor 😂', 'Haftanın takımı net biziz!',
        'Özetini 10 kere izlerim 🔥', 'Kupa şimdiden bizim! 🏆', '#{TAG} #Şov',
        'Bu futbolun tadına doyum olmaz!', 'Ligde ses getirdi bu skor!',
        'Rakip otobüsü sessiz döner bugün 😅', 'Elleriniz dert görmesin çocuklar 👏'
      ]
    },

    derby_win: {
      heads: [
        'DERBİ BİZİM! 🔥🔥🔥', 'ŞEHİR BİZİM, KUPA BİZİM!', 'SESLER KESİLDİ Mİ?! 😂',
        'UNUTULMAYACAK BİR DERBİ ZAFERİ!', 'BÜYÜK MAÇLARIN BÜYÜK TAKIMI!',
        'BU GECE UYKU YOK! 🎉', 'DERBİDE RAKİBE FUTBOL DERSİ!', 'TARİHE GEÇEN GECE!',
        'BOŞUNA KONUŞMAYIN DEDİK! 😎', 'SAHADA CEVABI VERDİK!',
        'KONVOYLAR BAŞLASIN! 🚗🔥', 'EZELİ RAKİBİ SUSTURDUK!',
        'BU ŞEHRİN TEK HAKİMİ BELLİ!', 'KRALLAR DERBİDE KONUŞUR! 👑'
      ],
      bodies: [
        '{DERBY} mücadelesinde {CLUB}, {OPP} takımını {SCORE} devirdi!',
        'Maçtan önce çok konuşan {OPP} taraftarları şu an telefonları uçak moduna aldı 😂',
        'Başkan {PRESIDENT} derbi sözünü tuttu, {CLUB} sahada yüreğini koydu!',
        '{OPP} karşısında alınan bu {SCORE} galibiyet sezonun kırılma anı olur.',
        'Tribünlerin ateşi sahaya yansıdı, {DERBY} galibi {CLUB}!',
        'Derbi kazanmanın tadı hiçbir şeye benzemiyor, helal olsun {CLUB}!',
        '{SCORER_FAN} derbi kahramanı oldu, adını tarihe yazdırdı!',
        'Hafta boyu konuşanlara cevabı 90 dakikada {SCORE} ile verdik!',
        '{MANAGER} derbiye takımı mükemmel hazırlamış, her detay işledi!',
        'Ezeli rakibe karşı {VENUE} {SCORE} kazanmak başka bir duygu ya!',
        'Bütün sezonun en tatlı 3 puanı geldi, puanımız {PTS} oldu!'
      ],
      tails: [
        'SABAH OKULA / İŞE KRAL GİBİ GİDİYORUZ 👑', 'Şehir bu gece ayakta! 🔥',
        'Başkanım primleri yatır hemen 💰', 'Büyüklük sahada belli olur!', '#{TAG} #DerbiBizim',
        'Sesi açın kutlama başlıyor 🎶', 'Ezeli rekabette yeni sayfa! ❤️',
        'Bu galibiyet 6 puan değerinde!', 'Rakipler 1 hafta sosyal medyaya giremez 😂'
      ]
    },

    draw: {
      heads: [
        'Kaçan gollere yanıyorum...', '1 puan iyidir mi desek bilemedim.', 'Gidebilecek maç berabere bitti.',
        'İki taraf da riske girmedi.', 'Beraberlik çıktı ama tadım kaçtı.', 'Biraz şanssızdık bugün.',
        'En azından yenilmedik diyelim.', 'Ortada bir maçtı.', '2 puan bıraktık resmen.',
        'Kazanabilirdik ya, yazık oldu...', 'Tadı damağımızda kaldı.', 'Galibiyeti elimizden kaçırdık!'
      ],
      bodies: [
        '{CLUB} ile {OPP} {SCORE} berabere kaldı, son vuruşlarda biraz daha sakin olmalıydık.',
        '{SCORE} skorla 1 puana razı olduk, zirve yarışında 2 puan bıraktık.',
        '{MANAGER} değişiklikleri biraz geç yaptı sanki, {OPP} karşısında kazanabilirdik.',
        'Başkan {PRESIDENT}, bu takıma net bitirici bir oyuncu şart diyor herkes.',
        '{OPP} iyi kapandı, kilidi açmakta zorlandık ({SCORE}).',
        'Bu maçı alsaydık fikstür çok rahatlayacaktı ama olmadı.',
        'Topa %{USER_POSS} sahip olup {SCORE} berabere kalmak biraz üzdü açıkçası.',
        'Mücadele kötü değildi ama son paslarda acele ettik.',
        '{VENUE} {OPP} karşısında 1 puan bazen iyidir ama bugün 3 puanı hak etmiştik.',
        'Hakem de oyunu çok durdurdu, ritim bulamadık ({SCORE}).'
      ],
      tails: [
        'Önümüzdeki maça bakalım.', 'Sağlık olsun, telafi ederiz.', 'Haftaya mutlak 3 puan şart!',
        'Biraz daha hırs lazım takıma.', '#{TAG}', 'Kaybetmemek de önemli.',
        'Moral bozmak yok, yola devam.', 'Haftaya patlama bekliyorum!'
      ]
    },

    draw_goalless: {
      heads: [
        '90 DAKİKA BOŞUNA İZLEDİM RESMEN 😴', '0-0 NE YA, UYKUM GELDİ!', 'KALELER BÜYÜLÜ MÜYDÜ BUGÜN?!',
        'KISIR BİR MAÇ OLDU...', 'GOL YOK, HEYECAN YOK...', 'İKİ TAKIM DA ÇEKİNGEN OYNADI.',
        'TOP ÇİZGİDEN GEÇMEDİ Bİ TÜRLÜ!', 'SIFIR SIFIR BİTİNCE KEYİF KALMIYOR...',
        'SAVUNMALAR ÇOK İYİ, HÜCUM SIFIR!', '90 DAKİKAM GERİ VERİLSİN 😂'
      ],
      bodies: [
        '{CLUB} ile {OPP} 0-0 berabere kaldı, kilidi bir türlü açamadık.',
        '{USER_SHOTS} şut çekip gol atamamak gerçekten sinir bozucu.',
        'Savunma iyiydi eyvallah ama hücumda yaratıcılık sıfırdı bugün.',
        'Kaleciler bugün duvar örmüş resmen, bir tane gol olmadı.',
        'Forvet hattımız bugün tatile çıkmış gibiydi, 0-0 yakışmadı.',
        '{OPP} otobüsü çekti, biz de açacak anahtarı bulamadık.',
        'Başkan {PRESIDENT} bu takıma yaratıcı bir 10 numara / golcü lazım!',
        'Orta sahada top çevirdik durduk ama net pozisyon azdı.'
      ],
      tails: [
        'Haftaya gol şov bekliyoruz!', 'Sağlık olsun, 1 puan 1 puandır.', '#{TAG}',
        'En azından gol yemedik diyelim...', 'Bitiricilik antrenmanı şart!', 'Gözlerim kapandı izlerken 😴'
      ]
    },

    draw_high: {
      heads: [
        'NE MAÇTI BE! 🤯', 'SAVUNMALAR TATİLE ÇIKMIŞ RESMEN 😂', 'KALBİM DAYANMADI BU MAÇA!',
        'GOLLÜ DÜELLODAN 1 PUAN ÇIKTI!', 'SEYİR ZEVKİ TAVAN AMA 2 PUAN GİTTİ!',
        'HALI SAHA MAÇI GİBİ SKOR!', 'GOL YAĞDI AMA KAZANAN YOK!',
        'ÖNDEKİLER ATTI, ARKADAKİLER YEDİ!', 'BU NASIL MAÇTI ARKADAŞ?!', 'NEFES ALAMADIM 90 DAKİKA!'
      ],
      bodies: [
        '{CLUB} ile {OPP} {SCORE} berabere kaldı, resmen gol düellosu yaşandı!',
        'Bu kadar gol atıp maçı kazanamamak üzücü ({SCORE}), defansa acil çözüm lazım!',
        'Tarafsız izleyici bayılmıştır ama bizim kalbimiz sıkıştı ({SCORE}) 😅',
        'Toplam {TOTAL_GOALS} gol oldu ama 3 puanı alamadık, delireceğim!',
        'Hücum hattımız harika iş çıkardı ama savunma bugün alarm verdi ({SCORE}).',
        '{MANAGER} şu savunma yerleşimine hafta içi acil el atmalı!',
        'Başkan {PRESIDENT}, stoper transferini öne mi çeksek acaba? 😂',
        'Maç bir gitti bir geldi, {SCORE} ile 1 puana razı olduk.'
      ],
      tails: [
        'Defans çalışın biraz hocam!', 'Hücum harika, savunma alarm veriyor!', '#{TAG}',
        'En azından müthiş maç izledik!', 'Haftaya gol yemeden kazanalım!', 'Tansiyonum hâlâ inmedi 😅'
      ]
    },

    loss_normal: {
      heads: [
        'Bu oyunla nereye gidiyoruz?!', 'Hafta sonumuz zehir oldu yine...', 'İnanılır gibi değil ya!',
        'Yazık oldu gerçekten.', 'Bu mağlubiyet hiç yakışmadı.', 'Sahada ruh yoktu bugün.',
        'Sinirden televizyonu kapattım.', 'Böyle gol yenir mi ya?!', 'Kafayı yiyeceğim artık!',
        'Bu takımın hali ne olacak?', 'Yine puan kaybı, yine hüsran...', 'Moralim sıfıra indi.',
        'Beklediğimiz takım bu değil!', 'Kendimize gelmemiz lazım artık!'
      ],
      bodies: [
        '{CLUB}, {OPP} karşısında {SCORE} mağlup oldu; orta saha yol geçen hanı gibiydi.',
        'Başkan {PRESIDENT} bu takıma acil neşter vurmalı, {SCORE} kabul edilemez.',
        '{OPP} bizden daha çok istedi ve kazandı, bu kadar basit.',
        'Milyon euroluk kadro kurduk ama sahada mücadele yok ({SCORE}).',
        'Savunma arkasına atılan her top tehlike oldu, {MANAGER} buna nasıl çözüm bulamıyor?',
        'Taraftar yağmur çamur demeden geliyor, karşılığı bu futbol mu?!',
        '{VENUE} {OPP}\'a kaybetmek hiç olmadı, liderlik yarışında ağır yara aldık.',
        'Oyuncular yürüyerek maç kazanacaklarını sandı, {OPP} ders verdi ({SCORE}).',
        'Basit pas hatalarından rakibe pozisyon hediye ettik durduk.',
        '{USER_OT} isabetli şutla maç mı kazanılır Allah aşkına?!',
        'Ligde {RANK}. sıradayız, böyle puanlar kaybedersek hedef kaçar.',
        'Bir an önce silkelenip kendimize gelmezsek işimiz çok zor.'
      ],
      tails: [
        'Acil toparlanmamız lazım!', 'Yönetim göreve!', 'Kadroda revizyon şart.',
        'Böyle giderse hedef hayal olur...', '#{TAG}', 'Haftaya reaksiyon bekliyoruz!',
        'Bu formanın ağırlığını hatırlayın!', 'Soyunma odasında sert konuşma şart!', 'Sabrımız taşıyor!'
      ]
    },

    loss_tight: {
      heads: [
        'KIL PAYI KAÇTI YA! 😤', 'BU MAÇI NASIL KAYBETTİK HÂLÂ ANLAMIYORUM!', 'ŞANS BİZDEN YANA DEĞİLDİ...',
        'EN AZINDAN 1 PUANI HAK ETMİŞTİK!', 'ÇOK YAZIK OLDU ÇOK!', 'TEK HATAYLA MAÇ GİTTİ!',
        'BÖYLE KAYBETMEK DAHA ÇOK KOYUYOR!', 'TOP BİZİ SEVMEDİ BUGÜN...', 'SON ANDA OLMADI!', 'ÜZÜLDÜM GERÇEKTEN...'
      ],
      bodies: [
        '{OPP} karşısında {SCORE} yenildik ama maçın hakkı kesinlikle bu değildi.',
        'Kaçan pozisyonlara yanıyorum, {USER_SHOTS} şut çekip puansız dönmek koyuyor.',
        'Mücadele vardı ama basit bir hata bütün emeği çöpe attı ({SCORE}).',
        '{CLUB} kötü oynamadı aslında ama futbol şansı bugün {OPP}\'tan yanaydı.',
        'Beraberlik golü bir türlü gelmedi, {SCORE} ile yıkıldık.',
        'Bu kadar çabalayıp sıfır puanla dönmek sinir bozucu gerçekten.',
        '{VENUE} {OPP}\'a tek farkla kaybetmek hiç planlarda yoktu.',
        'İyi savaştık ama tabelaya yansımayınca bir anlamı kalmıyor ({SCORE}).'
      ],
      tails: [
        'Haftaya telafi edeceğiz!', 'Moral bozmak yok, yola devam.', '#{TAG}',
        'Başınızı dik tutun çocuklar.', 'Şanssızlığımızı kıracağız!', 'Mücadele için yine de teşekkürler.',
        'Önümüzdeki maçta 3 puan şart!'
      ]
    },

    loss_big: {
      heads: [
        'BAŞKAN İSTİFA! 🚨', 'REZALET! BAŞKA KELİME YOK!', 'UTANÇ GECESİ!',
        'BU FORMANIN AĞIRLIĞINI TAŞIYAMIYORLAR!', 'TARİHİ HEZİMET! 😡',
        'HALI SAHAYA ÇIKILMAZ BU DEFANSLA!', 'GÖZLERİM KANADI İZLERKEN!',
        'BU SKORU HANGİ YÜZLE AÇIKLAYACAKSINIZ?!', 'KULÜP TARİHİNE KARA LEKE!',
        'DERHAL HESAP VERİLSİN!', 'YAZIKLAR OLSUN!', 'BÜTÜN CAMİAYI YERİN DİBİNE SOKTUNUZ!'
      ],
      bodies: [
        '{OPP} karşısında {SCORE} yenilmek {CLUB} tarihine kara leke olarak geçti!',
        'Başkan {PRESIDENT} çıkıp taraftardan özür dilemeli, {SCORE} nedir?!',
        'Oyuncular maçı 30. dakikada bıraktı, {CLUB} armasına yakışmayan bir gece.',
        'Rakip taraftarlar dalga geçiyor, {SCORE} skorla evimize dönüyoruz.',
        'Ne taktik var ne mücadele, {OPP} elini kolunu sallaya sallaya gol attı.',
        '{MANAGER} ile bu iş yürümüyor artık, kimse kendini kandırmasın!',
        'Savunma denen bir şey kalmamış, her gelen atak gol oldu ({SCORE}).',
        'Bu maaşları alıp sahada böyle yürümenin açıklaması yok!',
        'Stada gelen binlerce taraftara bunu yaşatmaya kimsenin hakkı yok!',
        'Acil olağanüstü kararlar alınmazsa bu sezon tamamen elden gider.'
      ],
      tails: [
        'İSTİFA DA BİR HİZMETTİR!', 'Yarın olağanüstü toplantı şart!', 'Bütün primleri kesin!',
        'Taraftar bunu unutmaz!', '#{TAG} #İstifa', 'Kimse koltuğunda rahat oturmasın!',
        'Kadro dışı kararları gelmeli!', 'Yönetim derhal açıklama yapsın!'
      ]
    },

    derby_loss: {
      heads: [
        'DERBİYİ KAYBETTİK, YIKILDIK...', 'BÜTÜN HAFTA DALGA GEÇECEKLER ŞİMDİ 😤',
        'DERBİDE BÖYLE OYNANIR MI?!', 'KAHROLDUK BU GECE!', 'YÖNETİM UYUMA!',
        'EZELİ RAKİBE KENDİ ELİMİZLE MAÇ VERDİK!', 'UÇAK MODUNA GEÇME VAKTİ...',
        'EN ACI MAĞLUBİYET!', 'DERBİDE RUH YOKTU!', 'BU YENİLGİ ÇOK AĞIR GELDİ...', 'SÖZÜN BİTTİĞİ YER!'
      ],
      bodies: [
        '{DERBY} maçında {OPP} takımına {SCORE} yenilmek taraftarı çileden çıkardı!',
        'Başkan {PRESIDENT}, derbi öncesi verilen sözler nerede?! {SCORE} yakıştı mı?',
        'Bütün sezonun en önemli maçında {CLUB} sahada yoktu resmen.',
        '{OPP} taraftarı şu an bayram yapıyor, bizimkiler başını öne eğdi.',
        '{MANAGER} derbiye hiç hazırlanamamış, rakip her hamlemizi çözdü.',
        'Derbide mücadele etmeyen oyuncu bu kulüpte durmamalı!',
        'Normal maç kaybedersin anlarım ama {DERBY} böyle verilmez ({SCORE})!',
        'Yarın arkadaşların yüzüne nasıl bakacağız ya, sağ olun (!) {CLUB}...',
        'Bu mağlubiyetin telafisi sadece sezon sonu şampiyonlukla olur!'
      ],
      tails: [
        'Sosyal medyaya 1 hafta giremeyeceğim...', 'Bunun hesabı sorulmalı!',
        'Hemen radikal kararlar alınmalı!', '#{TAG}', 'Rövanşta bunu ödetmeliyiz!',
        'Çok üzgünüz çok...', 'Camiadan özür dilenmeli!'
      ]
    },

    ucl_win: {
      heads: [
        'AVRUPA TİTRİYOR! ★', 'ŞAMPİYONLAR LİGİ GECESİ VE ZAFER! 🌌', 'AVRUPA\'DA DESTAN YAZDIK!',
        'MARŞ ÇALDI, SAHNEYİ BİZ ALDIK! 🎶', 'DÜNYA BİZİ KONUŞUYOR! 🌍', 'TARİHİ AVRUPA GALİBİYETİ!',
        'TÜYLER DİKEN DİKEN! ★', 'DEVLER LİGİ BİZİM ARENAMIZ!', 'AVRUPA BASINI ŞOKTA! 🔥',
        'UNUTULMAZ BİR ŞAMPİYONLAR LİGİ GECESİ!', 'GURUR DUYUYORUZ SENİNLE {CLUB}!', 'EFSANE ZAFER! ★'
      ],
      bodies: [
        '{CLUB}, UEFA Şampiyonlar Ligi\'nde {OPP} devini {SCORE} ile yıktı!',
        'Avrupa basını şu an {CLUB} ve Başkan {PRESIDENT} hakkında manşet atıyor!',
        '{OPP} karşısında alınan bu {SCORE} zafer hem kasayı doldurdu hem prestijimizi uçurdu.',
        'Şampiyonlar Ligi müziği bu takıma çok yakışıyor, {SCORE} tertemiz zafer!',
        '{SCORER_FAN} Avrupa sahnesinde kendini bütün dünyaya izletti!',
        '{MANAGER} Avrupa devine karşı harika bir taktik plan çizdi, {SCORE} ile kazandık!',
        'Bütün ülke ekran başında sizinle gurur duydu, helal olsun {CLUB}!',
        '{VENUE} {OPP}\'u devirmek her babayiğidin harcı değil ({SCORE})!',
        'UEFA kasasından milyon eurolar da geldi, transfer bütçesi bayram ediyor 💰',
        'Bu oyunla Şampiyonlar Ligi\'nde sürpriz değil favorilerden biri oluruz!'
      ],
      tails: [
        'Kupa neden olmasın?! 🏆★', 'Ülke puanına dev katkı!', 'Avrupa gecelerinin kralı {CLUB}!', '#UCL #{TAG}',
        'Sabaha kadar kutlasak yeridir! 🔥', 'Avrupa\'ya adımızı altın harflerle yazdırıyoruz!',
        'Gururumuzsun {CLUB} ❤️', 'Devler Ligi\'nde yolumuz açık olsun! ★'
      ]
    },

    ucl_draw: {
      heads: [
        'Avrupa\'da 1 puan da değerlidir! ★', 'Şampiyonlar Ligi\'nde dişe diş mücadele!', 'Az kalsın deviriyorduk!',
        'Devler Ligi\'nde yenilmedik! 💪', 'Büyük direnç gösterdik!', 'Avrupa sahnesinde dik durduk!',
        'Helal olsun mücadelenize ★', 'Kıl payı kaçırdık galibiyeti!'
      ],
      bodies: [
        '{CLUB}, Şampiyonlar Ligi\'nde {OPP} karşısında {SCORE} ile değerli bir puan çıkardı.',
        'Avrupa\'da {OPP} gibi takıma karşı ezilmeden oynamak bile büyük iş ({SCORE}).',
        'Kafa kafaya oynadık, biraz şanslı olsak 3 puanı bile alıyorduk!',
        '{VENUE} {OPP} karşısında alınan bu {SCORE} beraberlik grupta/ligde çok işimize yarar.',
        '{MANAGER} takımı Avrupa seviyesine çok iyi hazırlamış, tebrikler.',
        'Hem ülke puanı hem UEFA primi geldi, helal olsun takıma!',
        'Mücadeleden hiç düşmedik, {OPP} karşısında sağlam durduk.'
      ],
      tails: [
        'Tur umudumuz dimdik ayakta! ★', 'Helal olsun çocuklara!', '#UCL #{TAG}',
        'Bir sonraki Avrupa gecesinde 3 puan bizim!', 'Gurur duyduk 👏', 'Yola devam! 🔥'
      ]
    },

    ucl_loss: {
      heads: [
        'Avrupa seviyesi affetmiyor...', 'Şampiyonlar Ligi\'nde zor gece.', 'Tecrübe farkı ortaya çıktı.',
        'Canımız sağ olsun, Avrupa zor arenadır.', 'Bu seviyede hata yaparsan cezayı kesiyorlar.',
        'Devler Ligi\'nde tempo çok yüksek...', 'Olmadı be, sağlık olsun...', 'Zorlu Avrupa sınavından puan çıkmadı.',
        'Üzüldük ama pes etmek yok!', 'Farkı kalite detayları belirledi.'
      ],
      bodies: [
        '{CLUB}, Şampiyonlar Ligi\'nde {OPP} karşısında {SCORE} ile sahadan ayrıldı.',
        '{OPP} çok kaliteli kadro ama biz de daha cesur oynayabilirdik ({SCORE}).',
        'Avrupa\'da yürümek için transferde kaliteyi biraz daha artırmamız şart Başkan {PRESIDENT}.',
        'Bireysel hatalar Devler Ligi\'nde direkt gol olarak dönüyor maalesef ({SCORE}).',
        'İlk yarı iyi direndik ama tempo yükselince oyundan düştük.',
        'Bu seviyede {USER_OT} isabetli şutla puan almak zor oluyor.',
        'Yine de {OPP} gibi devlere karşı oynaya oynaya tecrübe kazanacağız.',
        'Önümüzde hâlâ telafi edecek Avrupa maçları var, inancımızı kaybetmeyelim.'
      ],
      tails: [
        'Bir sonraki Avrupa gecesinde telafi ederiz!', 'Başınızı dik tutun!', '#UCL #{TAG}',
        'Önemli olan ders çıkarmak.', 'Desteğimiz her zaman sizinle ❤️', 'Hafta sonu lige odaklanalım!'
      ]
    },

    transfer_in: {
      heads: [
        'BOMBA PATLADI! 💣', 'BAŞKAN ÇILDIRDI! 🔥', 'HAVAALANINA AKIN VAR! 🛬',
        'YILIN TRANSFERİ!', 'RÜYA GİBİ TRANSFER! 😍', 'MASADAN GALİP KALKTIK!',
        'BU LİG BİTMİŞTİR ARKADAŞLAR! 🏆', 'GECE GECE UYKUMUZ KAÇTI!',
        'BÜYÜK BAŞKAN BÜYÜK HAMLE! 👑', 'RESMEN GÖVDE GÖSTERİSİ!',
        'HOŞ GELDİN YILDIZIM! ⭐', 'BU TRANSFER SES GETİRİR!'
      ],
      bodies: [
        '{PLAYER} artık {CLUB} forması giyecek! Başkan {PRESIDENT} taraftara büyük hediye verdi.',
        'Rakiplerin de peşinde olduğu {PLAYER}, {CLUB} ile el sıkıştı ({FEE}).',
        '{PLAYER} ({POS}) bu lige fazla gelir, şimdiden formayı sipariş verdim!',
        'Kadro kalitesi bir anda iki seviye atladı: Hoş geldin {PLAYER}!',
        'İhtiyacımız olan tam olarak {PLAYER} gibi bir isimdi, helal olsun yönetime!',
        '{FEE} karşılığında {PLAYER}\'ı bitirmek gerçekten büyük başkanlık vizyonu!',
        'Hoca {MANAGER} şimdi nasıl bir 11 çıkaracak, heyecandan duramıyorum!',
        '{OPP} taraftarları üzülüyordur ama {PLAYER} artık bizim renklerimizde!',
        'OVR {OVR} kalitesi sahaya inince rakipler ne yapacak çok merak ediyorum!',
        'Transfer döneminin tartışmasız en iyi hamlesi: {PLAYER} → {CLUB}!'
      ],
      tails: [
        'FORMALAR HAZIR MI?! 👕', 'Uçak takip linki atın çabuk! ✈️', 'Başkanım şov yapıyor 😎',
        'Hayırlı olsun camiamıza!', 'Rakipler kıskançlıktan çatlıyor 😂', '#{TAG} #Transfer',
        'İlk maçını iple çekiyorum 🔥', 'Efsane olacaksın burada {PLAYER}!'
      ]
    },

    transfer_out: {
      heads: [
        'Yolun açık olsun...', 'Güzel para girdi kasaya 💰', 'Satılmalı mıydı emin değilim...',
        'Transferde veda vakti.', 'Ticari olarak mantıklı hamle.', 'Yerini mutlaka doldurmalıyız!',
        'Duygusal bir ayrılık oldu...', 'Kasa rahatladı ama kadroya takviye şart!', 'Hayırlı olsun iki taraf için de.'
      ],
      bodies: [
        '{CLUB}, {PLAYER} için {OPP} kulübünden {FEE} bonservis aldı.',
        '{PLAYER} takımdan ayrıldı ({FEE}). Başkan {PRESIDENT} bu parayla daha iyisini getirmeli!',
        '{FEE} reddedilecek para değildi, kulüp ekonomisi ciddi rahatladı.',
        '{PLAYER} gidince {POS} bölgesinde boşluk oluştu, acil takviye bekliyoruz!',
        'Verdiğin emekler unutulmaz {PLAYER}, yeni takımında başarılar.',
        'Başkan {PRESIDENT} iyi pazarlık yapmış, {FEE} gayet tatmin edici rakam.',
        'Umarım {PLAYER}\'ın gidişini sezon içinde aramayız...',
        'Satıştan gelen {FEE} ile bomba bir transfer patlarsa harika olur!'
      ],
      tails: [
        'Emeğin için teşekkürler 👏', 'Şimdi bu parayla yıldız alalım!', 'Hayırlısı olsun.', '#{TAG}',
        'Yolun hep açık olsun ❤️', 'Yönetimden yerine bomba hamle bekliyoruz!'
      ]
    },

    manager_hire: {
      heads: [
        'YENİ DÖNEM BAŞLIYOR! 📋', 'HOCA DEĞİŞİKLİĞİ GELDİ!', 'DOĞRU KARAR BAŞKAN!',
        'SOYUNMA ODASINDA YENİ SES!', 'İŞTE BEKLEDİĞİMİZ HAMLE!', 'HOŞ GELDİN HOCAM! 👏',
        'OYUNUMUZ SEVİYE ATLAYACAK!', 'TAM İSABET TERCİH!', 'YENİ BİR SAYFA AÇILDI!'
      ],
      bodies: [
        '{CLUB}, {MANAGER} ile resmen anlaşma sağladı! Oyun sistemimiz değişiyor.',
        'Başkan {PRESIDENT} radikal kararı verdi: Takım artık {MANAGER} emanetinde.',
        '{MANAGER} hamlesi takıma yeni bir hava katacaktır, tam destek!',
        '{STYLE} futbolunu bizim kadroyla izlemek acayip keyifli olacak!',
        'Uzun zamandır böyle bir teknik direktör hamlesi bekliyorduk, hayırlı olsun!',
        '{MANAGER} disipliniyle bu kadrodan maksimum verim alır bence.',
        'Başkan {PRESIDENT} elini taşın altına koydu, şimdi söz {MANAGER} ve oyuncularda.',
        'Yeni hocayla birlikte ilk maçı heyecanla bekliyorum!'
      ],
      tails: [
        'Hoş geldin hocam! 👏', 'Şimdi sahada konuşma vakti!', 'Kupa seninle gelsin 🏆', '#{TAG}',
        'Arkanızdayız, tam destek! 🔥', 'Güzel günler yakında!'
      ]
    },

    referee_rant: {
      heads: [
        'BAŞKAN HAKEMİ TOPA TUTTU! 🎙️🔥', 'ORTALIK FENA KARIŞTI! 🚨', 'BU AÇIKLAMA GÜNDEMİ SALLAR!',
        'X ALEV ALDI! 🔥', 'FEDERASYON BU SÖZLERE NE DİYECEK?!', 'SONUNDA BİRİ KONUŞTU!',
        'HAKKIMIZI YEDİRTMEYİZ!', 'GÜNDEMİN BİR NUMARALI KONUSU!'
      ],
      bodies: [
        'Başkan {PRESIDENT} maç sonu hakem ve VAR kararlarına sert çıktı, taraftar arkasına geçti!',
        'Sonunda hakkımızı savunan bir başkan! {CLUB} camiası tek yumruk oldu.',
        'Rakip taraftarlar "ağlamayın" diyor ama {PRESIDENT} çok ağır konuştu, ceza gelebilir!',
        'Her hafta aynı hakem hatalarına susacak değildik, helal olsun Başkan {PRESIDENT}!',
        'Bu çıkıştan sonra hakemler bizim maçlara daha dikkatli çıkacaktır.',
        'Medya sabaha kadar bu açıklamaları konuşur artık!',
        'Başkan masaya yumruğunu vurdu, taraftarın duygularına tercüman oldu!'
      ],
      tails: [
        'ARKANDAYIZ BAŞKAN! 💪', 'Disiplin kurulu yarın toplanır 😂', 'Haklı isyan!', '#{TAG}',
        'Kimse {CLUB}\'un hakkını yiyemez!', 'Helal olsun, sonuna kadar destek!'
      ]
    },

    locker_hype: {
      heads: [
        'SOYUNMA ODASINDAN GÜZEL HABERLER VAR! 🔥', 'BAŞKAN TAKIMI ATEŞLEDİ!', 'İŞTE LİDERLİK BUDUR!',
        'TAKIM KENETLENDİ! 💪', 'BU BİRLİKTELİK KUPA GETİRİR!', 'TESİSLERDE HARİKA ATMOSFER!',
        'CAMİA TEK YUMRUK!', 'MORAL ZİRVEDE!'
      ],
      bodies: [
        'Başkan {PRESIDENT}\'ın soyunma odasındaki konuşması takımı resmen kenetlemiş!',
        '{CLUB} oyuncuları "Başkanımızın desteği bize büyük güç veriyor" diyor.',
        'Kulüp içi birlik beraberlik üst seviyede, {CLUB} aile gibi oldu.',
        'Yönetim, teknik heyet ve taraftar aynı hedefe kilitlenmiş durumda!',
        'Antrenman fotoğraflarına bakıyorum, herkesin yüzü gülüyor, harika ortam!',
        'Başkanın takımın yanında olması sahaya mutlaka ekstra hırs olarak yansır.',
        'Böyle kenetlenmiş bir {CLUB}\'u kolay kolay kimse yıkamaz!'
      ],
      tails: [
        'Bu ruhla şampiyonluk gelir! 🏆', 'Helal olsun Başkan!', '#{TAG}',
        'Hep birlikte zirveye! 🔥', 'İnancımız tam ❤️', 'Sahada görelim bu enerjiyi!'
      ]
    }
  };

  // Gol atan yıldıza özel 3 parçalı övgü havuzu (8 × 8 × 6 = 384 kombinasyon)
  var SCORER_POOL = {
    heads: [
      '{SCORER} BUGÜN BAŞKA SEVİYEDEYDİ! 🔥',
      'MAÇIN ADAMI NET {SCORER}! 👑',
      'ABİ {SCORER} NE OYNADI ÖYLE?! 🤯',
      'AYAKTA ALKIŞLIYORUM {SCORER}! 👏',
      'KRAL SAHNEYE ÇIKTI: {SCORER}! ⚽',
      '{SCORER} FARKINI KOYDU BUGÜN!',
      'KALİTE DİYE BUNA DERİM: {SCORER}!',
      'SAHADA ŞİİR YAZDI {SCORER}!'
    ],
    bodies: [
      'Attığı golü 20 kere başa sarıp izledim, bu nasıl bir bitiricilik ya!',
      'Başkan {PRESIDENT} şimdiden sözleşmesini uzatıp serbest kalma maddesini uçursun!',
      '{SCORER} sahadayken içim acayip rahat, her an skoru değiştirecek potansiyel var.',
      'Tribünler boşuna {SCORER} diye bağırmıyor, bugün yine takımı sırtladı.',
      '{OPP} savunması 90 dakika boyunca {SCORER}\'a çare bulamadı!',
      'Bu adamı satanın karşısında tüm tribün durur, o kadar net söylüyorum.',
      'Büyük maçların büyük oyuncusu olduğunu bir kez daha kanıtladı.',
      'Her topu aldığında stadyum ayağa kalktı, muazzam bir performans!'
    ],
    tails: [
      'Helal olsun aslanım! 🔥⚽',
      'Sırtına formayı yazdırıyorum 👕',
      'Ligin en iyilerinden! #{TAG}',
      'Nazar değmesin 🧿',
      'Böyle devam et kral 👑',
      'Avrupa devleri izlemesin aman 😂'
    ]
  };

  // Duruma göre rakip trol yorumları (44 keskin şablon)
  var RIVAL_TROLLS = {
    after_win: [
      '{CLUB} taraftarı yine 1 maçla şampiyonluk turuna çıkmış 😂',
      'Hakem olmasa {CLUB} {OPP}\'u zor geçerdi, herkes gördü!',
      '{OPP} zaten dağınıktı, bu galibiyeti fazla abartmayın {CLUB} 👀',
      'Başkan {PRESIDENT} şimdiden kupa provası yapıyordur kesin 😂',
      '3 hafta sonra form düşer, sezon sonu görüşürüz {CLUB}!',
      'Şansa bala 3 puan almışsınız, sanki Dünya Kupası kazandınız 😅',
      'Fikstür kolayken herkes konuşur, zor maçlar gelince göreceğiz {CLUB}!',
      'Balon patlamadan tadını çıkarın {CLUB} taraftarları 🎈😂',
      'VAR odasında çaylar {CLUB}\'dan gitmiş yine galiba 👀',
      'Bu oyunla Avrupa\'da ilk turda elenirsiniz, benden söylemesi.',
      '1 galibiyetle heykeli diktiniz yine, 2 hafta sonra istifa dersiniz 😂',
      'Rakip kendi kalesine yol açtı, siz de futbol oynadık sanıyorsunuz 😅'
    ],
    after_draw: [
      '{CLUB} şampiyon olacakmış ama {OPP}\'u bile yenemiyor 😂',
      'O kadar bütçeyle {SCORE} beraberlik... Başkan {PRESIDENT} ne düşünüyor acaba 😅',
      'Puan kaybı gelince sesler bir anda kısıldı, neredesiniz {CLUB} taraftarları? 👀',
      'Şampiyonluk hayalleri şimdiden başka bahara kaldı galiba {CLUB} 😂',
      '{OPP} karşısında 2 puan bırakan takım mı zirveyi zorlayacak?',
      'Hani bu kadro ligi süpürecekti, {SCORE} ne oldu? 😅',
      'Maç öncesi büyük konuşan {CLUB} hesapları tweetleri silmeye başlamış 👀',
      'Taraftarlar yine hakeme bahane arıyordur kesin 😂',
      'Milyon eurolar harcandı, sonuç {SCORE} beraberlik... Güzel proje (!)',
      'Haftaya da puan kaybederseniz stüdyolar şenlenir {CLUB} 🍿'
    ],
    after_loss: [
      'HAHAHA {CLUB} {SCORE} YENİLMİŞ, AKŞAMIMIZ ŞENLENDİ 😂🍿',
      'Milyon euroluk kadro {OPP} karşısında dağıldı gitti, geçmiş olsun {CLUB} 😅',
      'Başkan {PRESIDENT} transfer yaparken bunları hesaplamamış galiba 😂',
      '{CLUB} taraftarları telefonları kapatıp uyudu bile, iyi geceler 👋😂',
      'Bu oyunla Avrupa\'yı geçtim ligde ilk 5 bile zor {CLUB}!',
      'Hafta boyu konuşanlar şimdi arazi olmuş, ses verin {CLUB} 👀😂',
      'Teşekkürler {OPP}, haftamızı güzelleştirdiniz 👏😂',
      '{SCORE} sonrası {CLUB} tesislerinde acil durum ışıkları yanmıştır şimdi 🚨',
      'Sosyal medyada şampiyon oldunuz ama sahada {SCORE} yenildiniz 😅',
      'Başkan {PRESIDENT} biraz da takıma baksa, X\'te takılmayı bıraksa 😂',
      'Özetini kahvemi alıp 3 kere izleyeceğim, harika maçtı {OPP} ☕😂',
      'Kadro değeriyle maç kazanılmıyormuş demek ki {CLUB} 👀'
    ],
    transfer: [
      '{PLAYER} için {FEE} mi verdiniz?! Kulübün anahtarını da verseydiniz 😂',
      'Her sene yılın transferi diyorsunuz, sezon sonu hüsran {CLUB} 👀',
      'Başkan {PRESIDENT} bütçeyi şov transferlerine harcıyor, FFP kapıda 😅',
      '{PLAYER} 3 maç sonra yedek kulübesinde oturur, buraya yazıyorum 📌',
      'Medya şişirmesi bir transfer daha, hayırlı olsun (!) {CLUB} 😂',
      'O paraya 3 tane taş gibi oyuncu alınırdı, {FEE} nedir ya 😅',
      'Uçak indirdiniz de sahada koşacak mı bakalım {PLAYER} 👀',
      'Bizim elimizden aldığınızı sanıyorsunuz ama biz zaten vazgeçmiştik 😂',
      'Transfer şampiyonu yine {CLUB}, lig şampiyonu yine başka takım 😅',
      'Bakalım {PLAYER} maaşını görünce diğer oyuncular ne tepki verecek 👀'
    ]
  };

  // --------------------------------------------------------------------------
  // 2F) BAŞKAN YANIT HAVUZU (7 Tarz × 10-12 = 78 Hazır Yanıt & 122 Tepki)
  // --------------------------------------------------------------------------
  var PRESIDENT_REPLY_PRESETS = [
    {
      id: 'racon',
      label: '😎 Racon Kes',
      fans: 2, board: -1, morale: 1,
      texts: [
        'Biz işimizi sahada yaparız, klavye başından konuşanlara cevabımız skor tabelasında.',
        'Büyük camialar eleştirilir, biz kupa toplamaya devam ediyoruz.',
        'Kıskananlar izlemeye devam etsin, bu daha başlangıç!',
        'Laf değil icraat üretiyoruz, sezon sonu herkes tabloya bakar.',
        'Bizim büyüklüğümüzü konuşmaya kelimeler yetmez, sahada izleyin.',
        'Rüzgar kayadan sadece toz alır, yolumuzdan dönmeyiz.',
        'Masada da sahada da geri adım atmayız, herkes yerini bilsin.',
        'Bizi yıpratmaya çalışanlar sadece camiamızı daha fazla kenetliyor.',
        'Konuşan çok olur ama kupayı kaldıran tek bir takım olur.',
        'Başarıyı hazmedemeyenlere tavsiyem: şimdiden alışmaya başlayın.',
        'Büyük hedeflerin büyük düşmanları olur, biz işimize bakıyoruz.',
        'Skor tabelası konuşunca klavyeler susar, beklemede kalın.'
      ],
      fanReactions: [
        'BAŞKANIM RACONU KESTİ EKRAN GÖRÜNTÜSÜ ALIN 🔥🔥🔥',
        'Abooov başkan fena cevap verdi 😂👏',
        'İşte aradığımız karizma başkan be!',
        'Bunu çerçeveletip tesislere asın!',
        'Başkan tek cümleyle konuyu kapattı 😎',
        'Rakiplerin tansiyonu fırladı bu cevaptan sonra 😂',
        'Yürü be başkan, arkandayız sonuna kadar!',
        'Sert ama net, tam bizim kulübe yakışan duruş 🔥',
        'Bu cevaptan sonra karşı taraf hesabı kapattı herhalde 😂',
        'Helal olsun başkanım, dik duruş budur!'
      ]
    },
    {
      id: 'funny',
      label: '😂 Esprili / Troll',
      fans: 3, board: 0, morale: 0,
      texts: [
        'Çayını tazele kardeşim, sezon sonu kutlamaya seni de bekliyoruz 😉',
        'Kemerleri bağlayın, türbülans bitti uçuşa geçiyoruz ✈️',
        'Transfer listemi nereden gördün sen? 👀😂',
        'Sakin olun gençler, her şey kontrol altında 😎',
        'Maç özetini tekrar izle istersen, yanlış kanalı açmış olabilirsin 😅',
        'Bütçeyi sen değil ben yönetiyorum kardeşim, rahat ol 😂',
        'Bu kadar yakından takip ettiğin için sana kombine hediye edeyim mi? 😉',
        'Taktik tahtasına bir de seni çağıralım, kahveler benden ☕😂',
        'Gündemi takip etmekten uyumaya vakit kalmıyor ama keyfimiz yerinde 😄',
        'Sakin ol şampiyon, daha ligin uzun bir yolu var 😉',
        'Kulübün resmi hesabından değil bizzat benden duy: panik yok, şov var 😎',
        'Bildirimleri açmayı unutma, yakında güzel haberler düşebilir 👀😂'
      ],
      fanReactions: [
        'Başkan şaka maka X\'te mesai yapıyor ya 😂❤️',
        'Admin hesabı başkana mı verdiniz naptınız hahahaha',
        'Çok kral adamsın başkanım, 10 numara cevap 😂',
        'Başkanın mizah seviyesi ligin üstünde 😅',
        'Gece gece kahkaha attım, Allah iyiliğini versin başkanım 😂',
        'Hem kulüp yönetiyor hem mizah yapıyor, helal olsun 👏',
        'Başkanla sohbet etmek için X\'e giriyoruz artık 😂',
        'Bu samimiyeti hiçbir kulüpte bulamazsınız ❤️',
        'Başkanım biraz da transfer duyumu ver şaka bir yana 👀',
        'Espri kalitesi 99 OVR resmen 😂'
      ]
    },
    {
      id: 'formal',
      label: '🤝 Resmi & Ağırbaşlı',
      fans: 1, board: 2, morale: 0,
      texts: [
        'Taraftarımızın desteği en büyük gücümüz. Hedeflerimiz doğrultusunda kararlılıkla çalışıyoruz.',
        'Tüm eleştirilere saygımız var, sahada en iyi mücadeleyi vermeye devam edeceğiz.',
        'Camiamıza layık olmak için gece gündüz çalışıyoruz. Teşekkürler.',
        'Kulübümüzün menfaatleri doğrultusunda planlı ve sabırlı adımlar atıyoruz.',
        'Hem mali disiplinimizi koruyor hem sportif başarı için tüm imkanlarımızı seferber ediyoruz.',
        'Teknik ekibimize ve oyuncu grubumuza olan güvenimiz tamdır.',
        'Büyük hedefler günübirlik duygularla değil, istikrarlı bir yönetim anlayışıyla kazanılır.',
        'Değerli görüşleriniz için teşekkür ederiz; tüm odak noktamız sıradaki karşılaşmamızdır.',
        'Kulübümüzün kurumsal yapısını ve saha içi kalitesini birlikte büyütüyoruz.',
        'Zorlu süreçlerden birlik ve beraberlik içinde daha güçlü çıkacağımıza inanıyoruz.',
        'Sezon sonu hedeflerimizden hiçbir sapma yoktur, çalışmalarımız planlandığı gibi sürüyor.',
        'Sporun centilmenlik ruhu içinde mücadelemizi son haftaya kadar sürdüreceğiz.'
      ],
      fanReactions: [
        'Başkanlık ağırlığı budur, tebrikler 👏',
        'Saygılı ve net açıklama, arkanızdayız başkanım.',
        'Yönetim çizgisini bozmuyor, helal olsun.',
        'Kurumsal duruş budur, tebrikler.',
        'Sakin ve olgun liderlik tam da ihtiyacımız olan şey.',
        'Yönetim kurulu bu açıklamadan çok memnun kalmıştır.',
        'Üslubunuzla camiamızı en iyi şekilde temsil ediyorsunuz 👏',
        'Planlı ve sakin ilerlemek her zaman kazandırır.',
        'Başkan gibi başkan, saygılar.',
        'Ağırbaşlı ve güven veren bir mesaj, teşekkürler.'
      ]
    },
    {
      id: 'promise',
      label: '🔥 Söz Ver / Meydan Oku',
      fans: 3, board: -1, morale: 2,
      texts: [
        'Bize güvenin; sezon sonunda o kupayı bu stada getireceğiz!',
        'Bu taraftar en iyisini hak ediyor, gereğini yapacağız!',
        'Kimse merak etmesin, çok daha güçlü döneceğiz!',
        'Şampiyonluk sözü verdim, o sözü tutmadan rahat uyku yok!',
        'Önümüzdeki haftalarda sahada bambaşka bir takım izleyeceksiniz, söz veriyorum!',
        'Bu arma neredeyse hedef her zaman birinciliktir, kimsenin şüphesi olmasın!',
        'Son düdüğe kadar pes etmek yok; zirveyi söke söke alacağız!',
        'Taraftarımıza layık bir zafer serisi başlatacağız, hep birlikte göreceğiz!',
        'Büyük sözler veriyoruz çünkü bu kadronun ve camianın gücüne inanıyoruz!',
        'Yarım kalan hikaye bırakmayacağız; bu sezon bizim sezonumuz olacak!',
        'Stadyumu doldurun, gerisini bize ve sahadaki aslanlara bırakın!',
        'Tarih yazmak için geldik ve o tarihi hep birlikte yazacağız!'
      ],
      fanReactions: [
        'SÖZÜNÜ TUT BAŞKAN, BU TARAFTAR SENİNLE! 🏆',
        'İşte bu hırsı görmek istiyoruz 🔥',
        'Tüyler diken diken, kupaya yürüyoruz!',
        'Arkandayız büyük başkan, sonuna kadar inandık!',
        'Bu sözden sonra haftaya stat tıklım tıklım dolar!',
        'Böyle iddialı başkan görünce heyecanlanmamak elde değil 🔥',
        'Söz ağızdan çıktı başkanım, o kupa gelecek 🏆',
        'Oyuncular bunu okuduysa haftaya sahayı yerler!',
        'İnancımız tam, hep birlikte zafere!',
        'İşte lider dediğin böyle ateşler camiayı 👏🔥'
      ]
    },
    {
      id: 'tactical',
      label: '📊 Teknik & Vizyon',
      fans: 1, board: 2, morale: 1,
      texts: [
        'Tek bir maça değil, sezonun genel veri grafiğine ve oyun gelişimine bakıyoruz.',
        'Altyapı, tesisleşme ve doğru kadro mühendisliği ile kalıcı başarı kuruyoruz.',
        'İstatistikler de gösteriyor ki oyun gücümüz her hafta istikrarlı biçimde yükseliyor.',
        'Sadece bugünü değil, önümüzdeki 3 sezonun iskeletini inşa ediyoruz.',
        'Teknik ekibimizle tüm maç verilerini detaylı analiz edip eksik noktaları kapatıyoruz.',
        'Kadro derinliği ve kondisyon planlaması uzun maratonda en büyük avantajımız olacak.',
        'Genç yeteneklere alan açarken tecrübeli liderlerle dengeyi kurmaya devam ediyoruz.',
        'Sürdürülebilir mali yapı olmadan kalıcı sportif başarı gelmez; ikisini birlikte yürütüyoruz.',
        'Modern futbol veri ve sabır ister; doğru sistemin meyvelerini yakında toplayacağız.',
        'Oyuncu performans metriklerimiz yukarı yönlü, sadece son vuruşlarda biraz daha sakinlik lazım.'
      ],
      fanReactions: [
        'Avrupa kulübü başkanı gibi vizyoner açıklama 👏',
        'Veriye ve sisteme önem veren başkan görmek çok güzel!',
        'Uzun vadeli planlama olmadan başarı gelmez, çok doğru sözler.',
        'Başkan resmen futbol direktörü gibi konuştu 📊',
        'Tesis ve altyapı vurgusu beni çok mutlu etti!',
        'Modern yönetim anlayışı budur işte 👏',
        'Sadece günlük skora bakmayan bir başkanımız var, şanslıyız.',
        'Bu proje tutarsa yıllarca ambargo koyarız lige!',
        'Ayakları yere basan, gerçekçi bir analiz olmuş.',
        'Hem mali disiplin hem sportif vizyon, helal olsun!'
      ]
    },
    {
      id: 'grateful',
      label: '❤️ Gönül Al / Teşekkür',
      fans: 3, board: 1, morale: 1,
      texts: [
        'İyi günde de kötü günde de yanımızda olan büyük taraftarımıza sonsuz teşekkürler ❤️',
        'Bu kulübün gerçek sahibi sizlersiniz; desteğiniz bize her maç ekstra güç veriyor.',
        'Tribünlerdeki coşkunuz soyunma odasındaki en büyük motivasyon kaynağımız.',
        'Her bir taraftarımızın emeğine, sesine ve inancına layık olmaya çalışıyoruz.',
        'Siz yanımızda oldukça aşamayacağımız hiçbir engel yok, iyi ki varsınız!',
        'Zor anlarda bile takıma sahip çıkan bu camianın başkanı olmak en büyük gururum.',
        'Güzel mesajlarınız için yürekten teşekkürler, bu sevgiye sahada karşılık vereceğiz.',
        'Hep birlikte sevineceğiz, hep birlikte büyüyeceğiz. Destekleriniz çok kıymetli ❤️',
        'Çocukların gözündeki o kulüp sevgisi için gece gündüz çalışmaya değer.',
        'Taraftarımızın hakkını ödeyemeyiz; sıradaki galibiyetimiz sizlere armağan olsun!'
      ],
      fanReactions: [
        'Bizi unutmayan başkanın her zaman yanındayız ❤️',
        'Gözlerim doldu be, çok güzel konuştun başkanım 👏',
        'Taraftara değer veren yönetim her zaman kazanır!',
        'İyi ki bizim başkanımızsın, sonuna kadar destek ❤️',
        'Bu mesajdan sonra haftaya tribünleri yıkarız!',
        'Samimiyetin yeter büyük başkan!',
        'Bu camia sevgi ve birlikle her kupayı alır ❤️🏆',
        'İşte başkan-taraftar bağı budur!',
        'Kalpten gelen sözler, teşekkürler başkanım.',
        'Her zaman arkandayız, hep birlikte zafere!'
      ]
    },
    {
      id: 'transfer_tease',
      label: '✈️ Transfer İması',
      fans: 4, board: -1, morale: 0,
      texts: [
        'Uçaklar pistte ısınıyor, kemerleri takın... ✈️👀',
        'Bu gece erken uyumayın derim, telefonların sesi açık kalsın 📱🔥',
        'Scout ekibimiz boş durmuyor, yakında güzel bir sürpriz olabilir 👀',
        'Kadroda eksik gördüğünüz yeri biz de görüyoruz, çalışmalar sürüyor ✍️',
        'Transfer masasında sessiz çalışırız ama sesimiz büyük çıkar 😎✈️',
        'Taraftarın istediği profili çok iyi biliyoruz, beklemede kalın 🔥',
        'Pasaportlar hazır, imzalar yakın olabilir... Şimdilik bu kadar 😉',
        'Radarımız açık, fırsat transferi için her an düğmeye basabiliriz 👀',
        'Büyük yıldızlar büyük projelere gelir; yakında görüşürüz ✨',
        'Birkaç güne spor gündemi biraz hareketlenebilir, benden duymuş olmayın 🤫✈️'
      ],
      fanReactions: [
        'BAŞKAN SİNYALİ ÇAKTI! UÇAK TAKİP SİTESİNİ AÇIYORUM ✈️🔥',
        'BU GECE UYKU HARAM OLDU BİZE, KİM GELİYOR BAŞKANIM?! 👀',
        'F5 TUŞU KIRILACAK ŞİMDİ, İSİM VER BAŞKAN! 😂🔥',
        'Havaalanına şimdiden yola çıktım bekliyorum 🛬',
        'Abooov bomba patlamak üzere belli oldu 💣',
        'Başkanım bizi heyecanlandırmakta üstüne yok ya 😍',
        'Yağız ve Fabrizio bile şu an telefona sarılmıştır 😂',
        'Yıldız golcü mü yoksa orta saha mı geliyor acaba?! 👀',
        'Başkan bu imayı boşuna yapmaz, büyük isim yolda!',
        'Kalbim hızlandı resmen, haydi açıklayın artık! 🔥'
      ]
    }
  ];

  var PRES_POST_REACTIONS = [
    'Arkandayız büyük başkan! 🔥',
    'Bu paylaşım tüyleri diken diken etti 👏',
    'Başkanım transfer ne zaman geliyor 👀',
    'Helal olsun, bu camia seninle!',
    'Başkan konuştu, rakipler sustu 😎',
    'Haftaya 3 puanı alalım şenlik başlasın!',
    'Büyük başkansın vesselam ❤️',
    'Kupa bu sene bizim olacak 🏆',
    'Sosyal medyayı da yönetiyor adam 😂',
    'Taraftar bu mesajı çok sevdi!',
    'Başkanım stadyumu doldurmaya hazırız, söz sende!',
    'İşte camiasıyla birebir iletişim kuran lider 👏',
    'Rakipler bu paylaşımı kıskançlıkla izliyordur şimdi 😂',
    'Her zaman destek, tam destek! ❤️🔥',
    'Başkanım haftaya primleri unutma çocuklar uçsun 💰',
    'Bu enerji sahaya yansırsa bizi kimse tutamaz!',
    'Bildirimleri açtım, başkanın her paylaşımını bekliyorum 📱',
    'Vizyoner başkanlık budur işte!',
    'Şampiyonluk inancı tavan yaptı bu mesajla 🏆',
    'Helal olsun, kulübün sesini çok iyi duyuruyorsun!',
    'Başkanım altyapıdaki gençlere de şans verelim lütfen 🙏',
    'Sözünün eri başkan, güvenimiz tam!',
    'Bu paylaşımı sabaha kadar beğenesim var ❤️',
    'Hafta sonu maçı iple çekiyoruz başkanım! ⚽'
  ];

  var LIKE_VIRAL_REACTIONS = [
    'Başkan bu gönderiyi beğendi!! Ortalık karışır 😂',
    'HOOOOP başkan bizi takip ediyor arkadaşlar, herkes düzgün yazsın 👀',
    'Başkanım bunu yanlışlıkla mı beğendin yoksa mesaj mı veriyorsun? 🔥',
    'Ekran görüntüsü aldım, başkan gönderiyi favladı!',
    'Yönetim sosyal medyayı anlık takip ediyor belli oldu 😅',
    'Başkanın beğenisi gündeme bomba gibi düştü 🚨',
    'Spor programları yarın 2 saat bu beğeniyi konuşur 😂',
    'Başkanım gizli mesaj mı var burada, çözmeye çalışıyoruz 👀',
    'Sosyal medyada "Başkan Beğendi" etiketi trend oldu bile 🔥',
    'Trol hesaba beğeni atmak büyük özgüven valla 😂👏',
    'Başkan bizzat okumuş, cevap vermeden ince mesajı bırakmış 😎',
    'Admin değil bizzat başkan beğendi arkadaşlar, olay büyük!',
    'Bu beğeni yarın gazetelerin manşetine çıkar 😅',
    'Başkan her şeyi görüyor, kaçış yok 👀😂'
  ];

  var CUSTOM_REPLY_REACTIONS = [
    'BAŞKAN BİZZAT CEVAP VERDİ! Tarihi an 🔥',
    'Başkanım taraftarla birebir ilgileniyor, helal olsun 👏',
    'Abi adam gerçekten okuyor yazılanları 😂❤️',
    'Başkanım boş ver bunları, haftaya 3 puanı alalım yeter!',
    'Böyle samimi başkan zor bulunur, helal olsun!',
    'Çerçeveletip duvara asılacak cevap geldi başkandan 🖼️',
    'Kulüp başkanı direkt cevap verdi, günüm güzelleşti ❤️',
    'Bu cevaptan sonra herkes başkanı konuşuyor 🔥',
    'Taraftarın sesini duyan başkan her zaman kazanır 👏',
    'Başkanım sen bu işi biliyorsun, saygılar!',
    'X\'te bildirim geldi başkan yanıtlamış, şok oldum 😂',
    'Net ve doğrudan cevap, tebrikler başkanım!',
    'Diğer kulüp başkanları şu iletişimi örnek alsın 👏',
    'Başkanım harikasın, hep birlikte şampiyonluğa! 🏆'
  ];

  // --------------------------------------------------------------------------
  // 3) VERİ YÖNETİMİ & GÖNDERİ ÜRETİMİ
  // --------------------------------------------------------------------------
  function ensureSocialState(state) {
    if (!state) return;
    if (!Array.isArray(state.socialPosts)) state.socialPosts = [];
    if (typeof state.socialUnread !== 'number') state.socialUnread = 0;
    if (!Array.isArray(state.usedSocialHashes)) state.usedSocialHashes = [];
    if (typeof state.socialWeeklyLikes !== 'number') state.socialWeeklyLikes = 0;
    if (typeof state.socialWeeklyReplies !== 'number') state.socialWeeklyReplies = 0;
    if (typeof state.socialLastPostWeek !== 'number') state.socialLastPostWeek = 0;
    if (state.socialLastPostSeason !== state.season || state.socialLastPostWeek > state.week) {
      state.socialLastPostWeek = 0;
      state.socialLastPostSeason = state.season;
    }
  }

  function pushPost(state, postObj) {
    ensureSocialState(state);
    state.socialPosts.unshift(postObj);
    if (state.socialPosts.length > 80) state.socialPosts.length = 80;
    state.socialUnread = Math.min(99, (state.socialUnread || 0) + 1);
  }

  function createPostObj(state, acc, text, sentiment, likesMin, likesMax) {
    var likes = randInt(likesMin, likesMax);
    var rts = Math.round(likes * (0.10 + Math.random() * 0.16));
    return {
      id: 'sp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      week: state.week,
      season: state.season,
      authorName: acc.name,
      handle: acc.handle,
      role: acc.role,
      badge: acc.badge,
      avatarBg: acc.avatarBg,
      sentiment: sentiment || 'neutral',
      text: text,
      likes: likes,
      retweets: rts,
      likedByPres: false,
      likeRewarded: false,
      replies: []
    };
  }

  function getClubLeagueContext(state, club) {
    var leagueName = 'Lig';
    var rank = '-';
    var pts = club && club.stats ? (club.stats.pts || 0) : 0;
    if (state && state.db && club) {
      var lg = (state.db.leagues || []).find(function (l) { return l.id === club.leagueId; });
      if (lg) leagueName = lg.name;
      if (global.GAME_AI && global.GAME_AI.getLeagueStandings) {
        var st = global.GAME_AI.getLeagueStandings(state.db.clubs, club.leagueId);
        var idx = st.findIndex(function (c) { return c.id === club.id; });
        if (idx !== -1) rank = String(idx + 1);
      }
    }
    return { leagueName: leagueName, rank: rank, pts: pts };
  }

  // --------------------------------------------------------------------------
  // 4) OYUN OLAY TETİKLEYİCİLERİ (ROL BAZLI GERÇEKÇİ AKIŞ)
  // --------------------------------------------------------------------------
  function onMatchFinished(state, lm, isUcl, isDerby, derbyName) {
    if (!state || !lm) return;
    ensureSocialState(state);

    var club = state.db.clubs[state.userClubId];
    var isHome = lm.homeId === club.id;
    var homeClub = state.db.clubs[lm.homeId];
    var awayClub = state.db.clubs[lm.awayId];
    var opp = isHome ? awayClub : homeClub;
    var ug = isHome ? lm.homeGoals : lm.awayGoals;
    var og = isHome ? lm.awayGoals : lm.homeGoals;
    var diff = ug - og;
    var totalGoals = ug + og;

    var ctx = getClubLeagueContext(state, club);
    var st = lm.stats || {};
    var userPoss = isHome ? (st.possessionHome || 50) : (st.possessionAway || 50);
    var userShots = isHome ? (st.shotsHome || 10) : (st.shotsAway || 10);
    var userOT = isHome ? (st.onTargetHome || 4) : (st.onTargetAway || 4);
    var userXg = Number(isHome ? (st.xgHome || 1.2) : (st.xgAway || 1.2)).toFixed(2);
    var oppXg = Number(isHome ? (st.xgAway || 1.0) : (st.xgHome || 1.0)).toFixed(2);

    var userScorers = isHome ? (lm.scorersHome || []) : (lm.scorersAway || []);
    var topScorerName = userScorers.length > 0 ? userScorers[0].name : '';
    var scorerNote = topScorerName ? (topScorerName + ' golüyle maça damga vurdu.') : '';
    var scorerFan = topScorerName ? topScorerName : 'Takım';

    var vars = {
      CLUB: club.name,
      OPP: opp ? opp.name : 'Rakip',
      HOME: homeClub ? homeClub.name : club.name,
      AWAY: awayClub ? awayClub.name : 'Rakip',
      SCORE: lm.homeGoals + '-' + lm.awayGoals,
      VENUE: isHome ? 'evinde' : 'deplasmanda',
      DERBY: derbyName || 'Dev Derbi',
      PRESIDENT: state.presidentName || 'Başkan',
      MANAGER: (club.manager && club.manager.name) ? club.manager.name : 'Teknik Direktör',
      TAG: club.short || 'FK',
      LEAGUE: isUcl ? 'UEFA Şampiyonlar Ligi' : ctx.leagueName,
      WEEK: state.week,
      RANK: ctx.rank,
      PTS: ctx.pts,
      TOTAL_GOALS: totalGoals,
      USER_POSS: userPoss,
      USER_SHOTS: userShots,
      USER_OT: userOT,
      USER_XG: userXg,
      OPP_XG: oppXg,
      SCORER: topScorerName,
      SCORER_NOTE: scorerNote,
      SCORER_FAN: scorerFan
    };

    var scenario = 'draw';
    var broad = 'draw';
    var viral = false;

    if (diff > 0) broad = 'win';
    else if (diff < 0) broad = 'loss';

    if (isUcl) {
      scenario = diff > 0 ? 'ucl_win' : (diff === 0 ? 'ucl_draw' : 'ucl_loss');
      viral = diff > 0;
    } else if (isDerby) {
      scenario = diff > 0 ? 'derby_win' : (diff < 0 ? 'derby_loss' : 'draw');
      viral = true;
    } else if (diff >= 3) {
      scenario = 'win_big';
      viral = true;
    } else if (diff > 0 && og === 0 && ug >= 2) {
      scenario = 'win_clean';
    } else if (diff === 1) {
      scenario = 'win_tight';
    } else if (diff > 0) {
      scenario = 'win_normal';
    } else if (diff === 0) {
      if (totalGoals === 0) scenario = 'draw_goalless';
      else if (totalGoals >= 4) scenario = 'draw_high';
      else scenario = 'draw';
    } else if (diff <= -3) {
      scenario = 'loss_big';
      viral = true;
    } else if (diff === -1) {
      scenario = 'loss_tight';
    } else {
      scenario = 'loss_normal';
    }

    var sentiment = broad === 'win' ? 'positive' : (broad === 'loss' ? 'negative' : 'neutral');
    var usedHandles = [];
    var batchPosts = [];

    // 1) Kurumsal Medya (beIN SPORTS, TRT Spor, Sporx vb.) — 3 parçalı resmi dil
    var mediaAcc = pickVerified('media', usedHandles);
    usedHandles.push(mediaAcc.handle);
    var mediaPool = MEDIA_POOLS[scenario] || MEDIA_POOLS.win_normal;
    var mediaTxt = buildModularText(mediaPool, 'med:' + scenario, vars, state);
    batchPosts.push(createPostObj(state, mediaAcc, mediaTxt, sentiment, viral ? 6500 : 1800, viral ? 42000 : 14500));

    // 2) İstatistik (OptaCan / SofaScore) VEYA Taktik Analiz (VOLE / Socrates)
    if (Math.random() < 0.55) {
      var statsAcc = pickVerified('stats', usedHandles);
      usedHandles.push(statsAcc.handle);
      var stTxt = buildModularText(STATS_POOLS[broad], 'stat:' + broad, vars, state);
      batchPosts.push(createPostObj(state, statsAcc, stTxt, sentiment, 1400, 12500));
    } else {
      var analystAcc = pickVerified('analyst', usedHandles);
      usedHandles.push(analystAcc.handle);
      var anTxt = buildModularText(ANALYST_POOLS[broad], 'an:' + broad, vars, state);
      batchPosts.push(createPostObj(state, analystAcc, anTxt, sentiment, 1100, 9800));
    }

    // 3) Büyük maçlarda / derbide / yenilgide 1 kulis muhabiri paylaşımı
    if ((viral || broad === 'loss') && Math.random() < 0.65) {
      var insAcc = pickVerified('insider', usedHandles);
      usedHandles.push(insAcc.handle);
      var insKey = broad === 'loss' ? 'post_loss' : 'post_win';
      var insTxt = buildModularText(INSIDER_POOLS[insKey], 'ins:' + insKey, vars, state);
      batchPosts.push(createPostObj(state, insAcc, insTxt, sentiment, 2200, 18000));
    }

    // 4) Gol atan oyuncuya özel 3 parçalı taraftar övgüsü
    if (topScorerName && diff >= 0 && Math.random() < 0.65) {
      var sFan = makeFanAccount('fan', club.name);
      var sTxt = buildModularText(SCORER_POOL, 'scorer', vars, state);
      batchPosts.push(createPostObj(state, sFan, sTxt, 'positive', 120, 3400));
    }

    // 5) 2-3 tane özgün taraftar paylaşımı
    var fanCount = viral ? 3 : 2;
    var fanPool = FAN_POOLS[scenario] || FAN_POOLS.win_normal;
    for (var i = 0; i < fanCount; i++) {
      var fanAcc = makeFanAccount('fan', club.name);
      var fanTxt = buildModularText(fanPool, 'fan:' + scenario, vars, state);
      batchPosts.push(createPostObj(state, fanAcc, fanTxt, sentiment, viral ? 180 : 35, viral ? 4800 : 1900));
    }

    // 6) %65 ihtimalle sonuca uygun 1 rakip trol paylaşımı
    if (Math.random() < 0.65) {
      var trollAcc = makeFanAccount('troll', opp ? opp.name : 'Rakip');
      var trollKey = broad === 'win' ? 'after_win' : (broad === 'loss' ? 'after_loss' : 'after_draw');
      var trollTxt = fillVars(pickUniqueItem(RIVAL_TROLLS[trollKey], 'troll:' + trollKey, state), vars);
      batchPosts.push(createPostObj(state, trollAcc, trollTxt, 'negative', 45, 1600));
    }

    for (var j = batchPosts.length - 1; j >= 0; j--) {
      pushPost(state, batchPosts[j]);
    }
  }

  function onTransferIn(state, player, fromClub, fee) {
    if (!state || !player) return;
    ensureSocialState(state);
    var club = state.db.clubs[state.userClubId];
    var viral = player.ovr >= 80 || fee >= 10;
    var vars = {
      CLUB: club.name,
      PRESIDENT: state.presidentName || 'Başkan',
      MANAGER: (club.manager && club.manager.name) ? club.manager.name : 'Teknik Direktör',
      TAG: club.short || 'FK',
      PLAYER: player.name,
      POS: player.pos || 'OYU',
      AGE: player.age || 24,
      OVR: player.ovr || 75,
      OPP: fromClub ? fromClub.name : 'Serbest',
      FEE: fee > 0 ? (fee.toFixed(1) + ' M€') : 'Bedelsiz'
    };

    var posts = [];
    posts.push(createPostObj(state, pickVerified('insider'), buildModularText(INSIDER_POOLS.transfer_in, 'ins:tr_in', vars, state), 'positive', viral ? 9000 : 2500, viral ? 65000 : 18000));
    posts.push(createPostObj(state, pickVerified('media'), buildModularText(MEDIA_POOLS.transfer_in, 'med:tr_in', vars, state), 'positive', 2200, 19000));

    if (Math.random() < 0.5) {
      posts.push(createPostObj(state, pickVerified('stats'), buildModularText(STATS_POOLS.transfer_in, 'st:tr_in', vars, state), 'positive', 1100, 8500));
    } else {
      posts.push(createPostObj(state, pickVerified('analyst'), buildModularText(ANALYST_POOLS.transfer_in, 'an:tr_in', vars, state), 'positive', 1000, 7500));
    }

    var fCount = viral ? 2 : 1;
    for (var i = 0; i < fCount; i++) {
      posts.push(createPostObj(state, makeFanAccount('fan', club.name), buildModularText(FAN_POOLS.transfer_in, 'fan:tr_in', vars, state), 'positive', 120, 3200));
    }

    if (Math.random() < 0.55) {
      posts.push(createPostObj(state, makeFanAccount('troll', 'Rakip'), fillVars(pickUniqueItem(RIVAL_TROLLS.transfer, 'troll:tr', state), vars), 'negative', 40, 1100));
    }

    for (var j = posts.length - 1; j >= 0; j--) pushPost(state, posts[j]);
  }

  function onTransferOut(state, player, buyerName, fee) {
    if (!state || !player) return;
    ensureSocialState(state);
    var club = state.db.clubs[state.userClubId];
    var vars = {
      CLUB: club.name,
      PRESIDENT: state.presidentName || 'Başkan',
      TAG: club.short || 'FK',
      PLAYER: player.name,
      POS: player.pos || 'OYU',
      AGE: player.age || 25,
      OVR: player.ovr || 75,
      OPP: buyerName || 'Yeni Kulübü',
      FEE: fee > 0 ? (fee.toFixed(1) + ' M€') : 'Bedelsiz'
    };

    var posts = [];
    posts.push(createPostObj(state, pickVerified('media'), buildModularText(MEDIA_POOLS.transfer_out, 'med:tr_out', vars, state), 'neutral', 1600, 12000));
    posts.push(createPostObj(state, pickVerified('insider'), buildModularText(INSIDER_POOLS.transfer_out, 'ins:tr_out', vars, state), 'neutral', 1800, 14000));
    if (Math.random() < 0.5) {
      posts.push(createPostObj(state, pickVerified('stats'), buildModularText(STATS_POOLS.transfer_out, 'st:tr_out', vars, state), 'neutral', 900, 6500));
    }
    posts.push(createPostObj(state, makeFanAccount('fan', club.name), buildModularText(FAN_POOLS.transfer_out, 'fan:tr_out', vars, state), 'neutral', 60, 1400));

    for (var j = posts.length - 1; j >= 0; j--) pushPost(state, posts[j]);
  }

  function onManagerHired(state, cand) {
    if (!state || !cand) return;
    ensureSocialState(state);
    var club = state.db.clubs[state.userClubId];
    var vars = {
      CLUB: club.name,
      PRESIDENT: state.presidentName || 'Başkan',
      TAG: club.short || 'FK',
      MANAGER: cand.name,
      STYLE: cand.style || 'Dengeli'
    };

    var posts = [];
    posts.push(createPostObj(state, pickVerified('media'), buildModularText(MEDIA_POOLS.manager_hire, 'med:mgr', vars, state), 'positive', 2500, 22000));
    posts.push(createPostObj(state, pickVerified('insider'), buildModularText(INSIDER_POOLS.manager_hire, 'ins:mgr', vars, state), 'positive', 2100, 17000));
    posts.push(createPostObj(state, pickVerified('analyst'), buildModularText(ANALYST_POOLS.manager_hire, 'an:mgr', vars, state), 'positive', 1100, 8200));
    posts.push(createPostObj(state, makeFanAccount('fan', club.name), buildModularText(FAN_POOLS.manager_hire, 'fan:mgr', vars, state), 'positive', 90, 2100));

    for (var j = posts.length - 1; j >= 0; j--) pushPost(state, posts[j]);
  }

  function onCustomEvent(state, poolKey, vars, viral) {
    ensureSocialState(state);
    var club = state.db.clubs[state.userClubId];
    var ctx = getClubLeagueContext(state, club);
    vars = vars || {};
    vars.CLUB = vars.CLUB || (club ? club.name : 'Kulüp');
    vars.PRESIDENT = vars.PRESIDENT || state.presidentName || 'Başkan';
    vars.MANAGER = vars.MANAGER || (club && club.manager ? club.manager.name : 'Teknik Direktör');
    vars.TAG = vars.TAG || (club ? club.short : 'FK');
    vars.LEAGUE = vars.LEAGUE || ctx.leagueName;
    vars.WEEK = vars.WEEK || state.week;
    vars.RANK = vars.RANK || ctx.rank;
    vars.PTS = vars.PTS != null ? vars.PTS : ctx.pts;

    var posts = [];
    if (MEDIA_POOLS[poolKey]) {
      posts.push(createPostObj(state, pickVerified('media'), buildModularText(MEDIA_POOLS[poolKey], 'med:' + poolKey, vars, state), 'neutral', viral ? 4500 : 1500, viral ? 24000 : 9000));
    }
    if (FAN_POOLS[poolKey]) {
      var sent = FAN_POOLS[poolKey].sentiment || 'neutral';
      posts.push(createPostObj(state, makeFanAccount('fan', vars.CLUB), buildModularText(FAN_POOLS[poolKey], 'fan:' + poolKey, vars, state), sent, 60, 1800));
    }
    for (var j = posts.length - 1; j >= 0; j--) pushPost(state, posts[j]);
  }

  // --------------------------------------------------------------------------
  // 5) CSS STİLLERİ (OTOMATİK ENJEKSİYON)
  // --------------------------------------------------------------------------
  function injectStyles() {
    if (STYLE_INJECTED || document.getElementById('social-feed-styles')) return;
    STYLE_INJECTED = true;
    var css =
      '.social-wrap{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:14px;}' +
      '.social-composer{padding:14px 16px;display:flex;flex-direction:column;gap:10px;}' +
      '.social-composer textarea{width:100%;min-height:66px;resize:vertical;background:rgba(5,8,20,0.75);border:1px solid rgba(148,163,184,0.22);border-radius:10px;color:#f8fafc;padding:10px 12px;font-family:inherit;font-size:0.88rem;}' +
      '.social-composer textarea:focus{outline:none;border-color:var(--club-primary,#38bdf8);}' +
      '.social-post-card{padding:14px 16px;display:flex;flex-direction:column;gap:10px;transition:border-color 0.2s;}' +
      '.social-post-card.is-pres-post{border-color:rgba(56,189,248,0.55);background:linear-gradient(135deg,rgba(15,28,60,0.88),rgba(8,13,28,0.92));}' +
      '.social-post-card.is-media-post{border-color:rgba(234,179,8,0.28);}' +
      '.social-post-head{display:flex;align-items:center;gap:10px;}' +
      '.social-avatar{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:0.95rem;color:#fff;flex-shrink:0;border:2px solid rgba(255,255,255,0.14);}' +
      '.social-author-meta{display:flex;flex-direction:column;min-width:0;flex:1;}' +
      '.social-author-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}' +
      '.social-name{font-weight:800;font-size:0.92rem;color:#f8fafc;}' +
      '.social-handle{font-size:0.78rem;color:#94a3b8;}' +
      '.social-role-tag{font-size:0.65rem;font-weight:700;padding:2px 6px;border-radius:999px;background:rgba(148,163,184,0.16);color:#cbd5e1;letter-spacing:0.2px;}' +
      '.social-role-tag.media{background:rgba(234,179,8,0.16);color:#fde047;}' +
      '.social-role-tag.stats{background:rgba(20,184,166,0.18);color:#5eead4;}' +
      '.social-role-tag.insider{background:rgba(14,165,233,0.18);color:#7dd3fc;}' +
      '.social-role-tag.analyst{background:rgba(139,92,246,0.2);color:#c4b5fd;}' +
      '.social-vbadge{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;font-size:0.65rem;font-weight:900;color:#fff;}' +
      '.social-vbadge.blue{background:#0ea5e9;} .social-vbadge.gold{background:#eab308;color:#050814;}' +
      '.social-body{font-size:0.92rem;line-height:1.48;color:#e2e8f0;word-break:break-word;}' +
      '.social-actions{display:flex;align-items:center;gap:14px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.12);flex-wrap:wrap;}' +
      '.social-act-btn{background:transparent;border:none;color:#94a3b8;font-size:0.82rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:8px;transition:all 0.15s;}' +
      '.social-act-btn:hover{background:rgba(148,163,184,0.12);color:#f8fafc;}' +
      '.social-act-btn.liked{color:#f43f5e;background:rgba(244,63,94,0.12);}' +
      '.social-pres-liked-pill{font-size:0.72rem;color:#f43f5e;font-weight:700;margin-left:auto;}' +
      '.social-reply-box{background:rgba(5,8,20,0.68);border:1px solid rgba(148,163,184,0.18);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;}' +
      '.social-preset-row{display:flex;flex-wrap:wrap;gap:6px;}' +
      '.social-custom-reply-row{display:flex;gap:8px;}' +
      '.social-custom-reply-row input{flex:1;background:rgba(15,23,42,0.85);border:1px solid rgba(148,163,184,0.22);border-radius:8px;color:#fff;padding:7px 10px;font-size:0.82rem;}' +
      '.social-replies-list{display:flex;flex-direction:column;gap:7px;padding-left:14px;border-left:2px solid rgba(56,189,248,0.28);}' +
      '.social-reply-item{background:rgba(15,23,42,0.55);border-radius:8px;padding:8px 10px;font-size:0.83rem;}' +
      '.social-reply-item.is-pres{border:1px solid rgba(56,189,248,0.45);background:rgba(14,32,70,0.55);}';
    var style = document.createElement('style');
    style.id = 'social-feed-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  var ROLE_LABELS = {
    media: 'Resmi Medya',
    stats: 'İstatistik',
    insider: 'Muhabir',
    analyst: 'Analiz'
  };

  // --------------------------------------------------------------------------
  // 6) ARAYÜZ RENDER & ETKİLEŞİMLER
  // --------------------------------------------------------------------------
  var openReplyPostId = null;
  var activeFilter = 'all';

  function renderView(container, state, helpers) {
    if (!container || !state) return;
    injectStyles();
    ensureSocialState(state);

    if (state.socialUnread > 0) {
      state.socialUnread = 0;
      if (helpers && helpers.updateTopBar) helpers.updateTopBar();
      if (helpers && helpers.saveGame) helpers.saveGame();
    }

    var club = state.db.clubs[state.userClubId];
    if (state.socialPosts.length === 0) {
      onCustomEvent(state, 'locker_hype', { CLUB: club.name }, false);
      state.socialUnread = 0;
    }

    var canPostThisWeek = state.socialLastPostWeek < state.week;
    var list = state.socialPosts.filter(function (p) {
      if (activeFilter === 'media') return p.role === 'media' || p.role === 'insider' || p.role === 'stats' || p.role === 'analyst';
      if (activeFilter === 'fans') return p.role === 'fan' || p.role === 'troll';
      if (activeFilter === 'mine') return p.role === 'president' || p.likedByPres || (p.replies && p.replies.some(function (r) { return r.isPres; }));
      return true;
    });

    var postsHtml = list.map(function (p) {
      var initials = (p.authorName || 'X').slice(0, 2).toUpperCase();
      var badgeHtml = p.badge ? '<span class="social-vbadge ' + p.badge + '" title="Doğrulanmış Hesap">✓</span>' : '';
      var roleTag = ROLE_LABELS[p.role] ? '<span class="social-role-tag ' + esc(p.role) + '">' + ROLE_LABELS[p.role] + '</span>' : '';
      var isReplyOpen = openReplyPostId === p.id;
      var presReplied = p.replies && p.replies.some(function (r) { return r.isPres; });

      var repliesHtml = '';
      if (p.replies && p.replies.length > 0) {
        repliesHtml = '<div class="social-replies-list">' + p.replies.map(function (r) {
          return (
            '<div class="social-reply-item ' + (r.isPres ? 'is-pres' : '') + '">' +
              '<div class="social-author-row" style="margin-bottom:3px;">' +
                '<strong style="font-size:0.82rem;color:' + (r.isPres ? '#7dd3fc' : '#f8fafc') + ';">' + esc(r.authorName) + '</strong>' +
                (r.isPres ? '<span class="social-vbadge gold">✓</span>' : '') +
                '<span class="social-handle">@' + esc(r.handle) + '</span>' +
              '</div>' +
              '<div style="color:#e2e8f0;">' + esc(r.text) + '</div>' +
            '</div>'
          );
        }).join('') + '</div>';
      }

      var replyBoxHtml = '';
      if (isReplyOpen) {
        if (presReplied) {
          replyBoxHtml = '<div class="social-reply-box"><span class="muted-text" style="font-size:0.78rem;">Bu gönderiye zaten yanıt verdin.</span></div>';
        } else {
          var presetsHtml = PRESIDENT_REPLY_PRESETS.map(function (pr) {
            return '<button type="button" class="btn btn-sm btn-secondary" data-preset-reply="' + esc(p.id) + ':' + pr.id + '">' + pr.label + '</button>';
          }).join('');
          replyBoxHtml =
            '<div class="social-reply-box">' +
              '<div class="muted-text" style="font-size:0.75rem;">Başkan hesabıyla tek tıkla yanıtla (7 farklı üslup) veya kendi yorumunu yaz:</div>' +
              '<div class="social-preset-row">' + presetsHtml + '</div>' +
              '<div class="social-custom-reply-row">' +
                '<input type="text" id="custom-reply-input-' + esc(p.id) + '" maxlength="160" placeholder="Kendi yanıtını yaz..." />' +
                '<button type="button" class="btn btn-sm btn-primary" data-send-custom-reply="' + esc(p.id) + '">Gönder</button>' +
              '</div>' +
            '</div>';
        }
      }

      var cardCls = 'glass-card social-post-card' +
        (p.role === 'president' ? ' is-pres-post' : '') +
        (p.role === 'media' ? ' is-media-post' : '');

      return (
        '<article class="' + cardCls + '">' +
          '<div class="social-post-head">' +
            '<div class="social-avatar" style="background:' + esc(p.avatarBg || '#38bdf8') + ';">' + esc(initials) + '</div>' +
            '<div class="social-author-meta">' +
              '<div class="social-author-row">' +
                '<span class="social-name">' + esc(p.authorName) + '</span>' +
                badgeHtml +
                roleTag +
                '<span class="social-handle">@' + esc(p.handle) + ' • Hft ' + p.week + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="social-body">' + esc(p.text) + '</div>' +
          '<div class="social-actions">' +
            '<button type="button" class="social-act-btn ' + (p.likedByPres ? 'liked' : '') + '" data-like-post="' + esc(p.id) + '">' +
              (p.likedByPres ? '❤️' : '🤍') + ' ' + fmtCount(p.likes) +
            '</button>' +
            '<button type="button" class="social-act-btn" data-toggle-reply="' + esc(p.id) + '">' +
              '💬 Yanıtla (' + (p.replies ? p.replies.length : 0) + ')' +
            '</button>' +
            '<span class="social-handle">🔁 ' + fmtCount(p.retweets) + '</span>' +
            (p.likedByPres ? '<span class="social-pres-liked-pill">Başkan beğendi</span>' : '') +
          '</div>' +
          replyBoxHtml +
          repliesHtml +
        '</article>'
      );
    }).join('') || '<div class="glass-card card-pad" style="text-align:center;padding:28px;"><p class="muted-text">Bu filtrede gönderi yok.</p></div>';

    container.innerHTML =
      '<div class="social-wrap">' +
        '<div class="glass-card social-composer">' +
          '<div class="card-header" style="margin-bottom:2px;">' +
            '<h3 class="card-title"><span class="accent-bar"></span>Başkan Resmi Hesabı (@' + esc(club.short.toLowerCase() + '_baskan') + ')</h3>' +
            '<span class="badge-pill ' + (canPostThisWeek ? 'success' : 'info') + '">' + (canPostThisWeek ? 'BU HAFTA PAYLAŞIMA HAZIR' : 'HAFTALIK PAYLAŞIM YAPILDI') + '</span>' +
          '</div>' +
          '<textarea id="pres-new-post-text" maxlength="200" placeholder="Taraftara mesajını, transfer imasını veya maç iddianı paylaş..." ' + (!canPostThisWeek ? 'disabled' : '') + '></textarea>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span class="muted-text" style="font-size:0.75rem;">Paylaşımlarına taraftarlar anında yorum ve beğeni yağdırır.</span>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-pres-publish-post" ' + (!canPostThisWeek ? 'disabled' : '') + '>Paylaş →</button>' +
          '</div>' +
        '</div>' +

        '<div class="glass-card squad-toolbar" style="margin-bottom:0;">' +
          '<div class="sub-tabs" style="margin-bottom:0;">' +
            '<button class="sub-tab-btn ' + (activeFilter === 'all' ? 'active' : '') + '" data-sfilter="all">Tümü (' + state.socialPosts.length + ')</button>' +
            '<button class="sub-tab-btn ' + (activeFilter === 'media' ? 'active' : '') + '" data-sfilter="media">Medya &amp; Analiz</button>' +
            '<button class="sub-tab-btn ' + (activeFilter === 'fans' ? 'active' : '') + '" data-sfilter="fans">Taraftarlar</button>' +
            '<button class="sub-tab-btn ' + (activeFilter === 'mine' ? 'active' : '') + '" data-sfilter="mine">Etkileşimlerim</button>' +
          '</div>' +
        '</div>' +

        postsHtml +
      '</div>';

    container.querySelectorAll('[data-sfilter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-sfilter');
        renderView(container, state, helpers);
      });
    });

    var pubBtn = document.getElementById('btn-pres-publish-post');
    if (pubBtn) {
      pubBtn.addEventListener('click', function () {
        var ta = document.getElementById('pres-new-post-text');
        var txt = (ta && ta.value ? ta.value : '').trim();
        if (txt.length < 4) {
          if (helpers.showToast) helpers.showToast('En az 4 karakterlik bir mesaj yaz.', 'warning');
          return;
        }
        state.socialLastPostWeek = state.week;
        state.socialLastPostSeason = state.season;
        var fan1 = makeFanAccount('fan', club.name);
        var fan2 = makeFanAccount('fan', club.name);
        var r1Txt = pickUniqueItem(PRES_POST_REACTIONS, 'ppost_r', state);
        var r2Txt = pickUniqueItem(PRES_POST_REACTIONS, 'ppost_r', state);
        pushPost(state, {
          id: 'sp_pres_' + Date.now().toString(36),
          week: state.week,
          season: state.season,
          authorName: (state.presidentName || 'Başkan') + ' (' + club.short + ' Başkanı)',
          handle: club.short.toLowerCase() + '_baskan',
          role: 'president',
          badge: 'gold',
          avatarBg: club.color1 || '#38bdf8',
          sentiment: 'positive',
          text: txt,
          likes: randInt(4200, 29000),
          retweets: randInt(600, 4800),
          likedByPres: false,
          likeRewarded: true,
          replies: [
            { authorName: fan1.name, handle: fan1.handle, isPres: false, text: r1Txt },
            { authorName: fan2.name, handle: fan2.handle, isPres: false, text: r2Txt }
          ]
        });
        state.socialUnread = 0;
        state.fans = clamp(state.fans + 2, 5, 100);
        if (helpers.showToast) helpers.showToast('Paylaşımın binlerce beğeni aldı (+2 Taraftar)!', 'success');
        if (helpers.updateTopBar) helpers.updateTopBar();
        if (helpers.saveGame) helpers.saveGame();
        renderView(container, state, helpers);
      });
    }

    container.querySelectorAll('[data-like-post]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-like-post');
        var post = state.socialPosts.find(function (x) { return x.id === pid; });
        if (!post) return;
        post.likedByPres = !post.likedByPres;
        post.likes += post.likedByPres ? 1 : -1;

        if (post.likedByPres && !post.likeRewarded) {
          post.likeRewarded = true;
          if (post.role === 'troll' || post.sentiment === 'negative') {
            var rf = makeFanAccount('fan', club.name);
            post.replies.push({ authorName: rf.name, handle: rf.handle, isPres: false, text: pickUniqueItem(LIKE_VIRAL_REACTIONS, 'like_viral', state) });
            if (helpers.showToast) helpers.showToast('Başkanın bu gönderiyi beğenmesi sosyal medyada gündem oldu! 👀', 'info');
          } else if (state.socialWeeklyLikes < 3) {
            state.socialWeeklyLikes++;
            state.fans = clamp(state.fans + 1, 5, 100);
            if (helpers.showToast) helpers.showToast('Taraftar gönderisini beğendin (+1 Taraftar).', 'success');
          }
        }
        if (helpers.updateTopBar) helpers.updateTopBar();
        if (helpers.saveGame) helpers.saveGame();
        renderView(container, state, helpers);
      });
    });

    container.querySelectorAll('[data-toggle-reply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-toggle-reply');
        openReplyPostId = openReplyPostId === pid ? null : pid;
        renderView(container, state, helpers);
      });
    });

    container.querySelectorAll('[data-preset-reply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-preset-reply').split(':');
        var post = state.socialPosts.find(function (x) { return x.id === parts[0]; });
        var preset = PRESIDENT_REPLY_PRESETS.find(function (pr) { return pr.id === parts[1]; });
        if (!post || !preset) return;

        post.replies.push({
          authorName: (state.presidentName || 'Başkan') + ' (' + club.short + ' Başkanı)',
          handle: club.short.toLowerCase() + '_baskan',
          isPres: true,
          text: pickUniqueItem(preset.texts, 'pres_rep:' + preset.id, state)
        });
        var rf = makeFanAccount('fan', club.name);
        post.replies.push({
          authorName: rf.name,
          handle: rf.handle,
          isPres: false,
          text: pickUniqueItem(preset.fanReactions, 'pres_react:' + preset.id, state)
        });
        post.likes += randInt(250, 2800);

        if (state.socialWeeklyReplies < 3) {
          state.socialWeeklyReplies++;
          if (preset.fans) state.fans = clamp(state.fans + preset.fans, 5, 100);
          if (preset.board) state.board = clamp(state.board + preset.board, 5, 100);
          if (preset.morale) {
            club.roster.forEach(function (id) {
              var pl = state.db.players[id];
              if (pl) pl.morale = clamp((pl.morale || 75) + preset.morale, 30, 99);
            });
          }
        }
        openReplyPostId = null;
        if (helpers.showToast) helpers.showToast('Başkan yanıtı gönderildi, taraftarlar etkileşime girdi!', 'success');
        if (helpers.updateTopBar) helpers.updateTopBar();
        if (helpers.saveGame) helpers.saveGame();
        renderView(container, state, helpers);
      });
    });

    container.querySelectorAll('[data-send-custom-reply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-send-custom-reply');
        var post = state.socialPosts.find(function (x) { return x.id === pid; });
        var inp = document.getElementById('custom-reply-input-' + pid);
        var txt = (inp && inp.value ? inp.value : '').trim();
        if (!post || txt.length < 2) return;

        post.replies.push({
          authorName: (state.presidentName || 'Başkan') + ' (' + club.short + ' Başkanı)',
          handle: club.short.toLowerCase() + '_baskan',
          isPres: true,
          text: txt
        });
        var rf = makeFanAccount('fan', club.name);
        post.replies.push({
          authorName: rf.name,
          handle: rf.handle,
          isPres: false,
          text: pickUniqueItem(CUSTOM_REPLY_REACTIONS, 'cust_react', state)
        });
        post.likes += randInt(400, 3200);
        if (state.socialWeeklyReplies < 3) {
          state.socialWeeklyReplies++;
          state.fans = clamp(state.fans + 2, 5, 100);
        }
        openReplyPostId = null;
        if (helpers.showToast) helpers.showToast('Özel yanıtın paylaşıldı (+2 Taraftar)!', 'success');
        if (helpers.updateTopBar) helpers.updateTopBar();
        if (helpers.saveGame) helpers.saveGame();
        renderView(container, state, helpers);
      });
    });
  }

  global.GAME_SOCIAL = {
    ensureSocialState: ensureSocialState,
    onMatchFinished: onMatchFinished,
    onTransferIn: onTransferIn,
    onTransferOut: onTransferOut,
    onManagerHired: onManagerHired,
    onCustomEvent: onCustomEvent,
    renderView: renderView
  };
})(window);