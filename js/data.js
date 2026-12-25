/* ==========================================================================
   KULÜP BAŞKANI 26/27 — ÇEKİRDEK VERİ YÖNETİCİSİ (6 LİG MODÜLER YAPI)
   ========================================================================== */
(function (global) {
  'use strict';

  var POSITION_GROUP = {
    KL: 'KL',
    STP: 'DEF',
    SLB: 'DEF',
    SĞB: 'DEF',
    MDO: 'MID',
    MO: 'MID',
    MOO: 'MID',
    SLK: 'FWD',
    SĞK: 'FWD',
    SNT: 'FWD'
  };

  var POSITION_COMPAT = {
    KL:  { KL: 1.00 },
    STP: { STP: 1.00, SLB: 0.88, SĞB: 0.88, MDO: 0.85 },
    SLB: { SLB: 1.00, SĞB: 0.90, STP: 0.88, SLK: 0.86, MDO: 0.82 },
    SĞB: { SĞB: 1.00, SLB: 0.90, STP: 0.88, SĞK: 0.86, MDO: 0.82 },
    MDO: { MDO: 1.00, MO: 0.94, STP: 0.88, MOO: 0.84, SLB: 0.80, SĞB: 0.80 },
    MO:  { MO: 1.00, MDO: 0.94, MOO: 0.94, SLK: 0.84, SĞK: 0.84 },
    MOO: { MOO: 1.00, MO: 0.93, SLK: 0.91, SĞK: 0.91, SNT: 0.88, MDO: 0.82 },
    SLK: { SLK: 1.00, SĞK: 0.94, MOO: 0.91, SNT: 0.90, SLB: 0.82, MO: 0.82 },
    SĞK: { SĞK: 1.00, SLK: 0.94, MOO: 0.91, SNT: 0.90, SĞB: 0.82, MO: 0.82 },
    SNT: { SNT: 1.00, SLK: 0.90, SĞK: 0.90, MOO: 0.87 }
  };

  var FORMATIONS = {
    '4-2-3-1': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'SLB', x: 15, y: 74 },
      { pos: 'STP', x: 38, y: 76 },
      { pos: 'STP', x: 62, y: 76 },
      { pos: 'SĞB', x: 85, y: 74 },
      { pos: 'MDO', x: 36, y: 57 },
      { pos: 'MDO', x: 64, y: 57 },
      { pos: 'SLK', x: 18, y: 36 },
      { pos: 'MOO', x: 50, y: 38 },
      { pos: 'SĞK', x: 82, y: 36 },
      { pos: 'SNT', x: 50, y: 16 }
    ],
    '4-3-3': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'SLB', x: 15, y: 74 },
      { pos: 'STP', x: 38, y: 76 },
      { pos: 'STP', x: 62, y: 76 },
      { pos: 'SĞB', x: 85, y: 74 },
      { pos: 'MDO', x: 50, y: 58 },
      { pos: 'MO',  x: 29, y: 46 },
      { pos: 'MO',  x: 71, y: 46 },
      { pos: 'SLK', x: 18, y: 23 },
      { pos: 'SNT', x: 50, y: 15 },
      { pos: 'SĞK', x: 82, y: 23 }
    ],
    '4-4-2': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'SLB', x: 15, y: 74 },
      { pos: 'STP', x: 38, y: 76 },
      { pos: 'STP', x: 62, y: 76 },
      { pos: 'SĞB', x: 85, y: 74 },
      { pos: 'SLK', x: 16, y: 47 },
      { pos: 'MO',  x: 38, y: 50 },
      { pos: 'MO',  x: 62, y: 50 },
      { pos: 'SĞK', x: 84, y: 47 },
      { pos: 'SNT', x: 37, y: 18 },
      { pos: 'SNT', x: 63, y: 18 }
    ],
    '3-5-2': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'STP', x: 24, y: 75 },
      { pos: 'STP', x: 50, y: 77 },
      { pos: 'STP', x: 76, y: 75 },
      { pos: 'MDO', x: 50, y: 58 },
      { pos: 'SLK', x: 15, y: 47 },
      { pos: 'MO',  x: 35, y: 45 },
      { pos: 'MO',  x: 65, y: 45 },
      { pos: 'SĞK', x: 85, y: 47 },
      { pos: 'SNT', x: 37, y: 18 },
      { pos: 'SNT', x: 63, y: 18 }
    ],
    '4-1-4-1': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'SLB', x: 15, y: 74 },
      { pos: 'STP', x: 38, y: 76 },
      { pos: 'STP', x: 62, y: 76 },
      { pos: 'SĞB', x: 85, y: 74 },
      { pos: 'MDO', x: 50, y: 60 },
      { pos: 'SLK', x: 16, y: 40 },
      { pos: 'MO',  x: 38, y: 42 },
      { pos: 'MO',  x: 62, y: 42 },
      { pos: 'SĞK', x: 84, y: 40 },
      { pos: 'SNT', x: 50, y: 16 }
    ],
    '3-4-3': [
      { pos: 'KL',  x: 50, y: 90 },
      { pos: 'STP', x: 24, y: 75 },
      { pos: 'STP', x: 50, y: 77 },
      { pos: 'STP', x: 76, y: 75 },
      { pos: 'SLK', x: 15, y: 50 },
      { pos: 'MO',  x: 38, y: 52 },
      { pos: 'MO',  x: 62, y: 52 },
      { pos: 'SĞK', x: 85, y: 50 },
      { pos: 'SLK', x: 20, y: 23 },
      { pos: 'SNT', x: 50, y: 15 },
      { pos: 'SĞK', x: 80, y: 23 }
    ]
  };

  var ALL_LEAGUES = [
    { id: 'super_lig',      name: 'Trendyol Süper Lig', country: 'Türkiye',   flag: 'TR', prizeBase: 18, euroSlots: 4, relegSlots: 3 },
    { id: 'premier_league', name: 'Premier League',     country: 'İngiltere', flag: 'EN', prizeBase: 56, euroSlots: 4, relegSlots: 3 },
    { id: 'la_liga',        name: 'La Liga',            country: 'İspanya',   flag: 'ES', prizeBase: 44, euroSlots: 4, relegSlots: 3 },
    { id: 'serie_a',        name: 'Serie A',            country: 'İtalya',    flag: 'IT', prizeBase: 38, euroSlots: 4, relegSlots: 3 },
    { id: 'bundesliga',     name: 'Bundesliga',         country: 'Almanya',   flag: 'DE', prizeBase: 40, euroSlots: 4, relegSlots: 3 },
    { id: 'ligue_1',        name: 'Ligue 1',            country: 'Fransa',    flag: 'FR', prizeBase: 32, euroSlots: 4, relegSlots: 3 }
  ];

  // Yüklenmiş lig dosyalarından tüm kulüpleri otomatik birleştir
  var packs = global.LEAGUE_PACKS || {};
  var RAW_CLUBS = [];
  var LEAGUES = [];

  ALL_LEAGUES.forEach(function (lg) {
    if (Array.isArray(packs[lg.id]) && packs[lg.id].length > 0) {
      LEAGUES.push(lg);
      packs[lg.id].forEach(function (club) {
        club.leagueId = lg.id;
        RAW_CLUBS.push(club);
      });
    }
  });

  if (LEAGUES.length === 0) {
    LEAGUES = ALL_LEAGUES.slice();
  }

  // Serbest Oyuncular Havuzu (2026/27)
  var RAW_FREE_AGENTS = [
    ['Sergio Ramos', 'STP', 40, 77, 0, 2.0],
    ['Hakim Ziyech', 'SĞK', 33, 78, 0, 2.5],
    ['Wissam Ben Yedder', 'SNT', 36, 77, 0, 2.2],
    ['Mario Balotelli', 'SNT', 36, 74, 0, 1.4],
    ['Dele Alli', 'MOO', 30, 73, 0, 1.3],
    ['Serge Aurier', 'SĞB', 34, 75, 0, 1.4],
    ['Layvin Kurzawa', 'SLB', 34, 73, 0, 1.1],
    ['Miralem Pjanić', 'MO', 36, 75, 0, 1.7],
    ['Juan Bernat', 'SLB', 33, 75, 0, 1.5],
    ['Alex Oxlade-Chamberlain', 'MO', 33, 75, 0, 1.6],
    ['Tiemoué Bakayoko', 'MDO', 32, 74, 0, 1.5],
    ['Rafinha Alcântara', 'MO', 33, 75, 0, 1.6],
    ['Yusuf Yazıcı', 'MOO', 29, 77, 0, 1.9],
    ['Emre Mor', 'SĞK', 29, 74, 0, 1.1],
    ['Serdar Aziz', 'STP', 36, 72, 0, 0.8],
    ['Loris Karius', 'KL', 33, 75, 0, 1.3],
    ['Sinan Bolat', 'KL', 38, 72, 0, 0.8],
    ['Paco Alcácer', 'SNT', 33, 75, 0, 1.6],
    ['Diego Costa', 'SNT', 38, 72, 0, 1.1],
    ['Mauro Icardi', 'SNT', 33, 81, 0, 5.2]
  ];

  // Teknik Direktör Havuzu
  var MANAGERS_POOL = [
    { id: 'm1',  name: 'Fatih Terim',       style: 'Hücum & Motivasyon',   rating: 82, wage: 3.4, signFee: 2.0 },
    { id: 'm2',  name: 'José Mourinho',     style: 'Sonuç Odaklı Savunma', rating: 85, wage: 7.5, signFee: 4.5 },
    { id: 'm3',  name: 'Zinedine Zidane',   style: 'Yıldız Yönetimi',      rating: 89, wage: 11.0, signFee: 6.0 },
    { id: 'm4',  name: 'Jürgen Klopp',      style: 'Gegenpressing',        rating: 90, wage: 12.0, signFee: 6.5 },
    { id: 'm5',  name: 'Vincenzo Montella', style: 'Modern Geçiş',         rating: 81, wage: 3.0, signFee: 1.8 },
    { id: 'm6',  name: 'Abdullah Avcı',     style: 'Organize Savunma',     rating: 78, wage: 2.0, signFee: 1.0 },
    { id: 'm7',  name: 'İsmail Kartal',     style: 'Dengeli Hücum',        rating: 79, wage: 2.1, signFee: 1.0 },
    { id: 'm8',  name: 'Şenol Güneş',       style: 'Tecrübeli Hücum',      rating: 79, wage: 2.2, signFee: 1.0 },
    { id: 'm9',  name: 'Sergen Yalçın',     style: 'Hücum Futbolu',        rating: 78, wage: 2.0, signFee: 1.0 },
    { id: 'm10', name: 'Arda Turan',        style: 'Genç & Dinamik Pres',  rating: 79, wage: 2.2, signFee: 1.2 },
    { id: 'm11', name: 'Fatih Tekke',       style: 'Topa Sahip Olma',      rating: 77, wage: 1.6, signFee: 0.8 },
    { id: 'm12', name: 'Burak Yılmaz',      style: 'Direkt Hücum',         rating: 74, wage: 1.1, signFee: 0.6 },
    { id: 'm13', name: 'Thiago Motta',      style: 'Pozisyon Oyunu',       rating: 82, wage: 4.8, signFee: 2.5 },
    { id: 'm14', name: 'Ange Postecoglou',  style: 'Cesur Hücum',          rating: 81, wage: 4.5, signFee: 2.2 },
    { id: 'm15', name: 'Marco Rose',        style: 'Yüksek Tempo',         rating: 82, wage: 4.6, signFee: 2.4 },
    { id: 'm16', name: 'Edin Terzić',       style: 'Dengeli Geçiş',        rating: 81, wage: 4.0, signFee: 2.0 }
  ];

  // Sponsorluk Anlaşmaları
  var SPONSORS = {
    shirt: [
      { id: 'sh_1', name: 'Anadolu Air',       annualPay: 8.5,  minRep: 65, bonusGoal: 'İlk 4',       bonusPay: 2.0, desc: 'Güvenilir ulusal havayolu göğüs sponsoru.' },
      { id: 'sh_2', name: 'NovaTech Global',   annualPay: 14.0, minRep: 76, bonusGoal: 'İlk 2',       bonusPay: 3.5, desc: 'Avrupa pazarına açılan teknoloji devi.' },
      { id: 'sh_3', name: 'Apex Finance',      annualPay: 24.0, minRep: 83, bonusGoal: 'Şampiyonluk', bonusPay: 6.0, desc: 'Şampiyonluk baskısı yüksek dev finans anlaşması.' }
    ],
    stadium: [
      { id: 'st_1', name: 'Marmara Arena',     annualPay: 5.5,  minRep: 60, bonusGoal: 'Doluluk %80', bonusPay: 1.2, desc: 'Stadyum isim hakkı için istikrarlı yerli ortak.' },
      { id: 'st_2', name: 'Vortex Energy Park', annualPay: 10.5, minRep: 75, bonusGoal: 'Avrupa',      bonusPay: 2.5, desc: 'Uluslararası enerji markasıyla 3 yıllık isim hakkı.' },
      { id: 'st_3', name: 'Helios Prime Arena', annualPay: 18.0, minRep: 84, bonusGoal: 'Şampiyonluk', bonusPay: 4.5, desc: 'Elit kulüpler için premium stadyum sponsorluğu.' }
    ],
    sleeve: [
      { id: 'sl_1', name: 'Kuzey Lojistik',    annualPay: 2.8,  minRep: 55, bonusGoal: 'Ligde Kalma', bonusPay: 0.5, desc: 'Forma kol ve antrenman kiti desteği.' },
      { id: 'sl_2', name: 'Pulse Sportswear',  annualPay: 5.5,  minRep: 72, bonusGoal: 'İlk 5',       bonusPay: 1.2, desc: 'Global spor ekipmanları kol sponsoru.' },
      { id: 'sl_3', name: 'Quantum Crypto',    annualPay: 9.2,  minRep: 80, bonusGoal: 'İlk 3',       bonusPay: 2.2, desc: 'Yüksek gelirli dijital finans kol sponsoru.' }
    ]
  };

  var FACILITIES_CONFIG = [
    { key: 'stadium',  name: 'Stadyum & Tribünler',        desc: 'Her seviyede tribün kapasitesini %12 artırır ve maç günü hasılatını yükseltir.', baseCost: 8.0, costMult: 1.65 },
    { key: 'training', name: 'Antrenman Tesisleri',        desc: 'Oyuncuların maç sonrası kondisyon toparlanmasını hızlandırır ve genç gelişimini destekler.', baseCost: 6.0, costMult: 1.55 },
    { key: 'academy',  name: 'Altyapı Akademisi',          desc: 'Her sezon sonunda A takıma yükselen genç yeteneklerin OVR potansiyelini artırır.', baseCost: 5.5, costMult: 1.55 },
    { key: 'medical',  name: 'Sağlık & Performans Merkezi', desc: 'Sakatlık riskini düşürür ve sakatlanan oyuncuların iyileşme süresini kısaltır.', baseCost: 4.5, costMult: 1.5 }
  ];

  var PRESS_QUESTIONS = [
    {
      reporter: 'SPOR GAZETESİ',
      question: 'Sayın Başkan, yeni dönemde kulübün bu sezonki ana hedefi nedir? Taraftara nasıl bir söz veriyorsunuz?',
      options: [
        { title: '"Şampiyonluktan başka hiçbir sonuç bizi tatmin etmez!"', hint: 'Taraftar +8, Yönetim +2 (Baskı yükselir)', effects: { fans: 8, board: 2, budget: 0 } },
        { title: '"Ayakları yere basan, sürdürülebilir bir başarı ve Avrupa hedefi kuracağız."', hint: 'Taraftar +3, Yönetim +7', effects: { fans: 3, board: 7, budget: 0 } },
        { title: '"Önceliğimiz mali disiplin ve altyapıdan yeni yıldızlar çıkarmak."', hint: 'Yönetim +8, Taraftar -2, Kasa +1.5 M€ (ek fon)', effects: { fans: -2, board: 8, budget: 1.5 } }
      ]
    },
    {
      reporter: 'TV SPOR YAYINI',
      question: 'Transfer politikası konusunda sosyal medyada büyük beklenti var. Kasayı zorlayacak yıldız transferler görecek miyiz?',
      options: [
        { title: '"Taraftarımız merak etmesin, ses getirecek yıldızları bu formayla buluşturacağız."', hint: 'Taraftar +7, Yönetim -3', effects: { fans: 7, board: -3, budget: 0 } },
        { title: '"Teknik ekibin raporuna göre nokta atışı, akılcı transferler yapacağız."', hint: 'Taraftar +3, Yönetim +5', effects: { fans: 3, board: 5, budget: 0 } },
        { title: '"Finansal Fair Play kırmızı çizgimizdir; satmadan almayacağız."', hint: 'Yönetim +6, Taraftar -3, Kasa +1.0 M€', effects: { fans: -3, board: 6, budget: 1.0 } }
      ]
    },
    {
      reporter: 'TARAFTAR PLATFORMU',
      question: 'Mevcut teknik direktörümüz ve kadro iskeletiyle ilgili ilk izleniminiz nedir?',
      options: [
        { title: '"Hocamızın arkasındayız, bu kadroya sonuna kadar güveniyoruz."', hint: 'Yönetim +4, Taraftar +4, Takım Morali +6', effects: { fans: 4, board: 4, morale: 6 } },
        { title: '"Kimsenin yeri garanti değil; formayı hak eden giyecek."', hint: 'Taraftar +5, Yönetim +2, Takım Morali -2', effects: { fans: 5, board: 2, morale: -2 } },
        { title: '"Kapsamlı bir revizyon bizi bekliyor, gerekirse sert kararlar alırız."', hint: 'Yönetim +5, Taraftar +1, Takım Morali -4', effects: { fans: 1, board: 5, morale: -4 } }
      ]
    }
  ];

  var CRISIS_EVENTS = [
    {
      id: 'c_referee', tag: 'HAKEM TARTIŞMASI', title: 'Kritik Penaltı Pozisyonu Gündemi Salladı',
      desc: 'Son maçtaki tartışmalı karar sonrası taraftar grupları yönetimden sert bir federasyon açıklaması bekliyor.',
      choices: [
        { label: 'Federasyona çok sert resmi bildiri yayınla', hint: 'Taraftar +7, Yönetim -3, Para Cezası -0.4 M€', effects: { fans: 7, board: -3, budget: -0.4 } },
        { label: 'Sağduyulu ve hukuki bir başvuru ile yetin', hint: 'Yönetim +4, Taraftar -1', effects: { fans: -1, board: 4, budget: 0 } },
        { label: 'Sessiz kalıp sahaya odaklan mesajı ver', hint: 'Yönetim +2, Taraftar -5, Moral +3', effects: { fans: -5, board: 2, morale: 3 } }
      ]
    },
    {
      id: 'c_star_nightlife', tag: 'SOYUNMA ODASI', title: 'Yıldız Oyuncu Gece Görüntülendi',
      desc: 'İlk 11 oyuncularından birinin maçtan iki gün önce geç saatte görüntülendiği haberleri basına sızdı.',
      choices: [
        { label: 'Ağır disiplin ve para cezası kes', hint: 'Yönetim +5, Taraftar +3, Takım Morali -5, Kasa +0.3 M€', effects: { fans: 3, board: 5, morale: -5, budget: 0.3 } },
        { label: 'Kapalı kapılar ardında uyar, olayı kapat', hint: 'Takım Morali +4, Taraftar -3', effects: { fans: -3, board: 0, morale: 4 } },
        { label: 'Teknik direktörün kararına bırak', hint: 'Yönetim +2, Takım Morali +1', effects: { fans: 0, board: 2, morale: 1 } }
      ]
    },
    {
      id: 'c_ticket_protest', tag: 'TRİBÜN TEPKİSİ', title: 'Taraftar Gruplarından Bilet Fiyatı Çağrısı',
      desc: 'Tribün liderleri iç saha bilet fiyatlarında öğrenci ve kombine indirimi talep eden bir kampanya başlattı.',
      choices: [
        { label: 'Maçlık özel %25 taraftar indirimi uygula', hint: 'Taraftar +8, Kasa -0.8 M€', effects: { fans: 8, board: -1, budget: -0.8 } },
        { label: 'Maliyetleri gerekçe gösterip fiyatı koru', hint: 'Yönetim +4, Taraftar -6', effects: { fans: -6, board: 4, budget: 0 } },
        { label: 'Stadyumda ücretsiz taraftar festivali düzenle', hint: 'Taraftar +5, Yönetim +2, Kasa -0.4 M€', effects: { fans: 5, board: 2, budget: -0.4 } }
      ]
    },
    {
      id: 'c_bonus_demand', tag: 'KADRO TALEBİ', title: 'Kaptanlardan Galibiyet Primi Talebi',
      desc: 'Takım kaptanları yaklaşan kritik maç serisi öncesinde ekstra galibiyet primi talep ediyor.',
      choices: [
        { label: '1.2 M€ prim havuzunu onayla', hint: 'Takım Morali +10, Kondisyon +5, Kasa -1.2 M€', effects: { morale: 10, stamina: 5, budget: -1.2, board: -2 } },
        { label: 'Sadece lig hedefi tutarsa prim verileceğini söyle', hint: 'Yönetim +4, Takım Morali +2', effects: { board: 4, morale: 2 } },
        { label: 'Talebi reddet, sözleşmeler zaten yüksek de', hint: 'Yönetim +3, Takım Morali -7', effects: { board: 3, morale: -7 } }
      ]
    },
    {
      id: 'c_local_sponsor', tag: 'TİCARİ FIRSAT', title: 'Sürpriz Sosyal Medya & Reklam Teklifi',
      desc: 'Uluslararası bir marka, yıldız oyuncularının yer alacağı reklam çekimi için acil teklif sundu.',
      choices: [
        { label: 'Anlaşmayı hemen imzala', hint: 'Kasa +2.2 M€, Kondisyon -4, Yönetim +4', effects: { budget: 2.2, stamina: -4, board: 4 } },
        { label: 'Sadece maç sonrası izin gününde kabul et', hint: 'Kasa +1.1 M€, Yönetim +2', effects: { budget: 1.1, board: 2 } },
        { label: 'Takımın konsantrasyonunu bozmamak için reddet', hint: 'Takım Morali +4, Taraftar +2', effects: { morale: 4, fans: 2 } }
      ]
    },
    {
      id: 'c_youth_call', tag: 'ALTYAPI RAPORU', title: 'Akademiden Parlayan Genç Yetenek',
      desc: 'Altyapı koordinatörü, U19 takımından çok yetenekli bir gencin A takımla idmana çıkmasını öneriyor.',
      choices: [
        { label: 'Genç oyuncuyu profesyonel yapıp kadroya kat', hint: 'Kadroya genç oyuncu eklenir, Taraftar +4, Kasa -0.3 M€', effects: { fans: 4, board: 3, budget: -0.3, promoteYouth: true } },
        { label: 'U19\'da gelişimini sürdürsün, ek bütçe ayır', hint: 'Yönetim +3, Kasa -0.5 M€', effects: { board: 3, budget: -0.5 } }
      ]
    },
    {
      id: 'c_ffp_audit', tag: 'MALİ DENETİM', title: 'Finansal Fair Play Ön İncelemesi',
      desc: 'Lig mali kurulu kulübün gelir-gider dengesi ve maaş bütçesi hakkında detaylı rapor istedi.',
      choices: [
        { label: 'Bağımsız denetim firmasıyla tam şeffaflık sağla', hint: 'Yönetim +7, Kasa -0.6 M€', effects: { board: 7, budget: -0.6 } },
        { label: 'İç muhasebe ekibiyle standart raporu gönder', hint: 'Yönetim +2', effects: { board: 2 } }
      ]
    },
    {
      id: 'c_pitch_damage', tag: 'STADYUM BAKIMI', title: 'Zemin Kalitesi Alarm Veriyor',
      desc: 'Yoğun yağış ve konser organizasyonu sonrası stadyum çiminde ciddi bozulmalar oluştu.',
      choices: [
        { label: 'Hibrit çim yenileme ekibini acil çağır', hint: 'Kasa -1.0 M€, Kondisyon +4, Taraftar +3', effects: { budget: -1.0, stamina: 4, fans: 3 } },
        { label: 'Kısmi yama bakım yaptır', hint: 'Kasa -0.3 M€, Yönetim +1', effects: { budget: -0.3, board: 1 } }
      ]
    },
    {
      id: 'c_transfer_leak', tag: 'BASIN SIZINTISI', title: 'Transfer Listesi Medyaya Sızdı',
      desc: 'Kulübün takip ettiği oyuncuların listesi spor programlarında konuşulmaya başladı.',
      choices: [
        { label: 'Resmi siteden iddiaları kesin dille yalanla', hint: 'Yönetim +3, Taraftar -2', effects: { board: 3, fans: -2 } },
        { label: 'Büyük hedeflerimiz var diyerek heyecanı yükselt', hint: 'Taraftar +6, Yönetim -2', effects: { fans: 6, board: -2 } }
      ]
    },
    {
      id: 'c_charity_match', tag: 'SOSYAL SORUMLULUK', title: 'Kulüp Vakfından Yardım Kampanyası',
      desc: 'Taraftar dernekleri şehirdeki okullar için kulüp destekli bir spor malzemesi kampanyası önerdi.',
      choices: [
        { label: 'Kulüp olarak tüm masrafı üstlen', hint: 'Taraftar +9, Yönetim +4, Kasa -0.7 M€', effects: { fans: 9, board: 4, budget: -0.7 } },
        { label: 'Ortak bağış kampanyası başlat', hint: 'Taraftar +5, Yönetim +2, Kasa -0.2 M€', effects: { fans: 5, board: 2, budget: -0.2 } }
      ]
    },
    {
      id: 'c_agent_pressure', tag: 'MENAJER BASKISI', title: 'Menajerlerden Maaş İyileştirme Talebi',
      desc: 'Takımın formda oyuncularının menajerleri basına Avrupa kulüplerinden ilgi olduğunu servis etti.',
      choices: [
        { label: 'Küçük bir sadakat primi dağıt', hint: 'Takım Morali +7, Kasa -0.9 M€', effects: { morale: 7, budget: -0.9 } },
        { label: 'Sözleşmelere sadık kalınacağını sertçe bildir', hint: 'Yönetim +5, Takım Morali -4', effects: { board: 5, morale: -4 } }
      ]
    },
    {
      id: 'c_merch_boom', tag: 'MAĞAZACILIK', title: 'Özel Seri Forma Tasarımı Hazır',
      desc: 'Pazarlama ekibi kulübün kuruluş tarihine özel koleksiyon forması çıkarmak için onay bekliyor.',
      choices: [
        { label: 'Büyük lansmanla satışa sun', hint: 'Kasa +1.8 M€, Taraftar +5', effects: { budget: 1.8, fans: 5 } },
        { label: 'Sınırlı üretimle düşük risk al', hint: 'Kasa +0.9 M€, Yönetim +2', effects: { budget: 0.9, board: 2 } }
      ]
    },
    {
      id: 'c_rival_banter', tag: 'EZELİ REKABET', title: 'Rakip Kulüp Başkanından İmalı Açıklama',
      desc: 'Ligdeki doğrudan rakiplerden birinin başkanı televizyonda senin kulübüne göndermede bulundu.',
      choices: [
        { label: 'Aynı sertlikte esprili bir yanıt ver', hint: 'Taraftar +7, Yönetim -2', effects: { fans: 7, board: -2 } },
        { label: '"Biz cevabı sahada veririz" de', hint: 'Yönetim +4, Takım Morali +4, Taraftar +2', effects: { board: 4, morale: 4, fans: 2 } }
      ]
    },
    {
      id: 'c_medical_tech', tag: 'SAĞLIK EKİBİ', title: 'Yeni Nesil Toparlanma Cihazı Teklifi',
      desc: 'Performans departmanı oyuncuların maç sonrası yorgunluğunu azaltacak kriyoterapi ünitesi istiyor.',
      choices: [
        { label: 'Üniteyi satın al', hint: 'Tüm kadro Kondisyon +12, Kasa -1.1 M€', effects: { stamina: 12, budget: -1.1, board: 2 } },
        { label: 'Sezon sonuna ertele', hint: 'Yönetim +2, Takım Morali -2', effects: { board: 2, morale: -2 } }
      ]
    },
    {
      id: 'c_board_rumor', tag: 'YÖNETİM KURULU', title: 'Yönetim İçinde Fikir Ayrılığı',
      desc: 'İki yönetim kurulu üyesi transfer harcamaları konusunda görüş ayrılığına düştü.',
      choices: [
        { label: 'Acil toplantı yapıp ortak strateji belirle', hint: 'Yönetim +6, Kasa -0.2 M€', effects: { board: 6, budget: -0.2 } },
        { label: 'Başkanlık ağırlığını koyup tartışmayı kes', hint: 'Yönetim +2, Taraftar +2', effects: { board: 2, fans: 2 } }
      ]
    },
    {
      id: 'c_tv_rights', tag: 'YAYIN GELİRİ', title: 'Uluslararası Yayın Bonusu',
      desc: 'Ligin yurt dışı yayın anlaşmalarındaki izlenme artışı nedeniyle kulüplere ek dağıtım yapıldı.',
      choices: [
        { label: 'Geliri doğrudan transfer kasasına aktar', hint: 'Kasa +1.6 M€, Yönetim +3', effects: { budget: 1.6, board: 3 } },
        { label: 'Yarısını altyapı ve personele prim olarak dağıt', hint: 'Kasa +0.8 M€, Takım Morali +5, Taraftar +4', effects: { budget: 0.8, morale: 5, fans: 4 } }
      ]
    }
  ];

  var REGEN_NAMES = {
    firstTR: ['Emir', 'Kerem', 'Arda', 'Yusuf', 'Efe', 'Mert', 'Kaan', 'Can', 'Berat', 'Umut', 'Ali', 'Berkay', 'Eren', 'Taha', 'Yiğit', 'Onur', 'Burak', 'Deniz', 'Poyraz', 'Doruk'],
    lastTR:  ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Koç', 'Kurt', 'Özkan', 'Aksoy', 'Güneş', 'Polat', 'Karaca', 'Turan'],
    firstEU: ['Lucas', 'Mateo', 'Liam', 'Noah', 'Leo', 'Hugo', 'Julian', 'Marco', 'Enzo', 'Gabriel', 'Theo', 'Milan', 'Nico', 'Oliver', 'Alex', 'Rafael', 'Sander', 'Viktor'],
    lastEU:  ['Silva', 'Moreau', 'Weber', 'Rossi', 'Navarro', 'Bauer', 'Costa', 'Varga', 'Lindholm', 'Keller', 'Mendes', 'Dupont', 'Conti', 'Richter', 'Soler', 'Bianchi']
  };

  var playerSeq = 1;
  function buildPlayerFromTuple(tuple, clubId) {
    return {
      id: 'p_' + (playerSeq++),
      name: tuple[0],
      pos: tuple[1],
      age: tuple[2],
      ovr: tuple[3],
      value: tuple[4],
      wage: tuple[5],
      clubId: clubId,
      stamina: 92 + Math.floor(Math.random() * 9),
      morale: 76 + Math.floor(Math.random() * 14),
      goals: 0,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
      injuredWeeks: 0,
      contractYears: 2 + Math.floor(Math.random() * 3)
    };
  }

  function generatePlayer(pos, age, ovr, isTurkish, clubId) {
    var fList = isTurkish ? REGEN_NAMES.firstTR : REGEN_NAMES.firstEU;
    var lList = isTurkish ? REGEN_NAMES.lastTR : REGEN_NAMES.lastEU;
    var name = fList[Math.floor(Math.random() * fList.length)] + ' ' + lList[Math.floor(Math.random() * lList.length)];
    var ageFactor = age <= 22 ? 1.35 : (age <= 27 ? 1.1 : (age <= 31 ? 0.8 : 0.45));
    var baseVal = Math.pow(Math.max(1, ovr - 62), 1.85) * 0.08 * ageFactor;
    var value = Math.max(0.4, Math.round(baseVal * 10) / 10);
    var wage = Math.max(0.3, Math.round((value * 0.14 + Math.max(0, ovr - 65) * 0.06) * 10) / 10);
    var p = buildPlayerFromTuple([name, pos, age, ovr, value, wage], clubId);
    p.id = 'p_' + Date.now().toString(36) + (++playerSeq) + Math.random().toString(36).slice(2, 6);
    return p;
  }

  function createInitialDatabase() {
    playerSeq = 1;
    var clubs = {};
    var players = {};

    RAW_CLUBS.forEach(function (rc) {
      var rosterIds = [];
      rc.players.forEach(function (pt) {
        var p = buildPlayerFromTuple(pt, rc.id);
        players[p.id] = p;
        rosterIds.push(p.id);
      });

      var totalWage = rosterIds.reduce(function (sum, pid) { return sum + players[pid].wage; }, 0);
      clubs[rc.id] = {
        id: rc.id,
        leagueId: rc.leagueId,
        name: rc.name,
        short: rc.short,
        color1: rc.color1,
        color2: rc.color2,
        budget: rc.budget,
        stadiumCap: rc.stadiumCap,
        ticketPrice: rc.leagueId === 'super_lig' ? 28 : 55,
        formation: rc.formation || '4-2-3-1',
        targetRank: rc.targetRank || 8,
        manager: {
          name: rc.manager.name,
          style: rc.manager.style,
          rating: rc.manager.rating,
          wage: rc.manager.wage,
          trust: 75
        },
        roster: rosterIds,
        lineup: [],
        facilities: {
          stadium: rc.budget >= 80 ? 3 : (rc.budget >= 25 ? 2 : 1),
          training: rc.budget >= 80 ? 3 : (rc.budget >= 25 ? 2 : 1),
          academy: rc.budget >= 80 ? 3 : (rc.budget >= 25 ? 2 : 1),
          medical: rc.budget >= 80 ? 3 : (rc.budget >= 25 ? 2 : 1)
        },
        sponsors: { shirt: null, stadium: null, sleeve: null },
        stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
        annualWageBill: Math.round(totalWage * 10) / 10,
        seasonNetTransfer: 0,
        isCustom: false
      };
    });

    var freeAgents = [];
    RAW_FREE_AGENTS.forEach(function (ft) {
      var p = buildPlayerFromTuple(ft, null);
      players[p.id] = p;
      freeAgents.push(p.id);
    });

    return {
      leagues: JSON.parse(JSON.stringify(LEAGUES)),
      clubs: clubs,
      players: players,
      freeAgents: freeAgents,
      nextPlayerSeq: playerSeq
    };
  }

  function injectCustomClub(db, config) {
    var leagueId = config.leagueId || (db.leagues[0] ? db.leagues[0].id : 'super_lig');
    var tierMap = {
      low:  { ovrBase: 71, budget: 12, cap: 18500, target: 10, fac: 1 },
      mid:  { ovrBase: 76, budget: 35, cap: 34000, target: 5,  fac: 2 },
      high: { ovrBase: 81, budget: 85, cap: 52000, target: 1,  fac: 3 }
    };
    var t = tierMap[config.tier] || tierMap.mid;
    var isTR = leagueId === 'super_lig';

    var leagueClubs = Object.keys(db.clubs)
      .map(function (id) { return db.clubs[id]; })
      .filter(function (c) { return c.leagueId === leagueId; })
      .sort(function (a, b) { return a.budget - b.budget; });

    if (leagueClubs.length > 0) {
      var removed = leagueClubs[0];
      removed.roster.forEach(function (pid) {
        if (db.players[pid]) {
          db.players[pid].clubId = null;
          db.freeAgents.push(pid);
        }
      });
      delete db.clubs[removed.id];
    }

    var customId = 'custom_club';
    var templatePositions = [
      'KL', 'KL',
      'STP', 'STP', 'STP', 'SLB', 'SLB', 'SĞB', 'SĞB',
      'MDO', 'MDO', 'MO', 'MO', 'MOO',
      'SLK', 'SĞK', 'SNT', 'SNT'
    ];
    playerSeq = db.nextPlayerSeq || 5000;
    var rosterIds = [];
    templatePositions.forEach(function (pos, idx) {
      var variance = idx < 11 ? (Math.floor(Math.random() * 5) - 1) : (Math.floor(Math.random() * 4) - 4);
      var ovr = Math.max(66, Math.min(88, t.ovrBase + variance));
      var age = 19 + Math.floor(Math.random() * 13);
      var p = generatePlayer(pos, age, ovr, isTR || Math.random() < 0.45, customId);
      db.players[p.id] = p;
      rosterIds.push(p.id);
    });
    db.nextPlayerSeq = playerSeq;

    var shortCode = (config.short || 'ÖZL').toUpperCase().replace(/[^A-ZÇĞİÖŞÜ0-9]/g, '').slice(0, 3) || 'ÖZL';
    var totalWage = rosterIds.reduce(function (s, pid) { return s + db.players[pid].wage; }, 0);

    db.clubs[customId] = {
      id: customId,
      leagueId: leagueId,
      name: (config.name || 'Özel Kulüp FK').trim(),
      short: shortCode,
      color1: config.color1 || '#e11d48',
      color2: config.color2 || '#f8fafc',
      budget: t.budget,
      stadiumCap: t.cap,
      ticketPrice: isTR ? 28 : 50,
      formation: '4-2-3-1',
      targetRank: t.target,
      manager: {
        name: isTR ? 'Arda Turan' : 'Marco Silva',
        style: 'Modern Pres',
        rating: t.ovrBase,
        wage: Math.round((t.budget * 0.04 + 0.8) * 10) / 10,
        trust: 80
      },
      roster: rosterIds,
      lineup: [],
      facilities: { stadium: t.fac, training: t.fac, academy: t.fac, medical: t.fac },
      sponsors: { shirt: null, stadium: null, sleeve: null },
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
      annualWageBill: Math.round(totalWage * 10) / 10,
      seasonNetTransfer: 0,
      isCustom: true
    };

    return customId;
  }

  global.GAME_DATA = {
    POSITION_GROUP: POSITION_GROUP,
    POSITION_COMPAT: POSITION_COMPAT,
    FORMATIONS: FORMATIONS,
    LEAGUES: LEAGUES,
    RAW_CLUBS: RAW_CLUBS,
    MANAGERS_POOL: MANAGERS_POOL,
    SPONSORS: SPONSORS,
    FACILITIES_CONFIG: FACILITIES_CONFIG,
    PRESS_QUESTIONS: PRESS_QUESTIONS,
    CRISIS_EVENTS: CRISIS_EVENTS,
    REGEN_NAMES: REGEN_NAMES,
    createInitialDatabase: createInitialDatabase,
    injectCustomClub: injectCustomClub,
    generatePlayer: generatePlayer
  };
})(window);