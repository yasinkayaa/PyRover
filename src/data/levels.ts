import { LevelDefinition } from '../types/game';

export const LEVELS: LevelDefinition[] = [
  // ==========================================================================
  // MODÜL 1: ÇIKTI VE DEĞİŞKENLER (Seviye 1 - 4)
  // ==========================================================================
  {
    id: 1,
    moduleNumber: 1,
    moduleTitle: 'Çıktı ve Değişkenler',
    topic: 'print',
    topicLabel: 'print() Başlangıç',
    title: 'Rover’ı Uyandır',
    subtitle: 'İlk print() komutunu yaz ve 2 adım ilerleyerek çıkış portalına ulaş.',
    estimatedMinutes: 2,
    difficulty: 'Başlangıç',
    width: 4,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 2, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 },
      { x: 3, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 },
    ],
    crystals: [],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önce print("Hazır") ile iletişim sinyalini başlat, ardından iki kez ileri() yazarak hemen önündeki portala ulaş.',
    briefing: {
      conceptTitle: 'İlk Python Komutun: print()',
      summary:
        'Python’da konsola yazı yazdırmak için print() fonksiyonu kullanılır. Göndermek istediğin metni tırnak işaretleri ("...") içine yazmalısın. Bu ilk ısınma görevinde sadece mesaj gönderip 2 kare ilerleyeceksin.',
      syntaxTitle: 'Örnek Yazım',
      syntaxCode: 'print("Hazır")\nileri()\nileri()',
      commands: [
        { name: 'print("metin")', description: 'Konsola mesaj yazar ve rover antenini çalıştırır.' },
        { name: 'ileri()', description: 'Rover’ı baktığı yönde 1 kare ileri taşır.' },
      ],
    },
    starterCode: `# İletişim sinyalini gönder ve 2 kare ilerle
print("Hazır")
ileri()
`,
    hints: [
      'Rover şu an (0, 1) konumunda ve portal (2, 1) konumunda, yani tam 2 kare önünde.',
      'Başlangıç kodunda 1 tane ileri() zaten var. Altına 1 tane daha ileri() eklemen yeterli!',
      'Tam çözüm:\nprint("Hazır")\nileri()\nileri()',
    ],
    examples: [
      {
        title: 'Konsola Mesaj Yazdırma',
        description: 'Tırnak içindeki her ifade ekrana aynen yazdırılır.',
        code: 'print("PyRover aktif!")\nprint("Göreve başlıyoruz.")',
      },
    ],
    parLines: 3,
    xpReward: 70,
    requiresPrint: true,
    requiredKeywords: ['print'],
    requiredKeywordLabels: { print: 'print() komutu' },
  },
  {
    id: 2,
    moduleNumber: 1,
    moduleTitle: 'Çıktı ve Değişkenler',
    topic: 'print',
    topicLabel: 'print() ve Toplama',
    title: 'İlk Sinyal',
    subtitle: 'İletişim antenini print() ile uyandır ve ilk enerji kristalini topla.',
    estimatedMinutes: 3,
    difficulty: 'Başlangıç',
    width: 5,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 4, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 },
    ],
    crystals: [{ x: 2, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önce print() ile ekrana bir sinyal mesajı yazdır, ardından 2 kare ilerleyip kristali topla ve 2 kare daha giderek çıkış portalına ulaş.',
    briefing: {
      conceptTitle: 'Sıralı Komutlar: print(), ileri() ve topla()',
      summary:
        'Python kodları yukarıdan aşağıya doğru sırayla çalışır. Enerji kristalinin bulunduğu karenin tam üzerine geldiğinde topla() komutunu çağırmalı, sonra portala doğru yürümeye devam etmelisin.',
      syntaxTitle: 'Sıralı Akış',
      syntaxCode: 'print("Merhaba PyRover")\nileri()\nileri()\ntopla()',
      commands: [
        { name: 'print("mesaj")', description: 'Konsola metin veya sayı yazdırır.' },
        { name: 'ileri()', description: 'Rover’ı baktığı yönde 1 kare ileri hareket ettirir.' },
        { name: 'topla()', description: 'Rover’ın üzerinde durduğu enerji kristalini toplar.' },
      ],
    },
    starterCode: `# 1. İletişim sinyalini print() ile gönder
print("Merhaba PyRover")

# 2. İki kare ilerle, kristali topla ve portala ulaş
ileri()
`,
    hints: [
      'Kristal 2 kare önünde, çıkış portalı ise kristalden 2 kare ileride.',
      'Kristalin üzerine gelince topla() komutunu çağırmayı unutma. Ardından 2 kez daha ileri() yazmalısın.',
      'Akış: print("Merhaba PyRover"), ileri(), ileri(), topla(), ileri(), ileri().',
    ],
    examples: [
      {
        title: 'Sıralı Hareket Komutları',
        description: 'Her satır bir önceki adım bittiğinde çalışır.',
        code: 'print("Sinyal hazır")\nileri()\nileri()\ntopla()',
      },
    ],
    parLines: 6,
    xpReward: 100,
    requiresPrint: true,
    requiredKeywords: ['print'],
    requiredKeywordLabels: { print: 'print() komutu' },
  },
  {
    id: 3,
    moduleNumber: 1,
    moduleTitle: 'Çıktı ve Değişkenler',
    topic: 'degisken',
    topicLabel: 'İlk Değişken',
    title: 'Adım Değişkeni',
    subtitle: 'Bir sayı değişkeni tanımla, ekrana yazdır ve rover’ı tek komutla sür.',
    estimatedMinutes: 2,
    difficulty: 'Başlangıç',
    width: 5,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 4, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 },
    ],
    crystals: [{ x: 3, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'adim = 3 değişkenini tanımla, print(adim) ile konsola yazdır. Ardından ileri(adim) ile tek seferde kristale git, topla() ve 1 adım daha ileri giderek portala ulaş.',
    briefing: {
      conceptTitle: 'Değişken Tanımlama (=)',
      summary:
        'Değişkenler sayıları veya metinleri bellekte isimlendirerek saklamamıza yarar. adim = 3 yazdığında artık ileri(adim) diyerek rover’ı tek satırda 3 kare ilerletebilirsin.',
      syntaxTitle: 'Değişken Kullanımı',
      syntaxCode: 'adim = 3\nprint(adim)\nileri(adim)\ntopla()',
      commands: [
        { name: 'adim = 3', description: 'adim adlı değişkene 3 tam sayısını atar.' },
        { name: 'ileri(adim)', description: 'Değişkenin tuttuğu sayı kadar kare ileri gider.' },
      ],
    },
    starterCode: `# Değişken tanımla ve ekrana yazdır
adim = 3
print(adim)

# ileri(adim) ile kristale git, topla ve portala geç
ileri(adim)
`,
    hints: [
      'ileri(adim) komutu seni doğrudan (3, 1) karesindeki kristalin üzerine getirir.',
      'Kristali almak için topla(), ardından portala girmek için ileri() eklemen yeterli.',
      'Tam çözüm:\nadim = 3\nprint(adim)\nileri(adim)\ntopla()\nileri()',
    ],
    examples: [
      {
        title: 'Sayı Değişkeni Yazdırma',
        description: 'Değişken adını print() içine tırnaksız yazarsan değeri görünür.',
        code: 'mesafe = 4\nprint("Mesafe:", mesafe)\nileri(mesafe)',
      },
    ],
    parLines: 5,
    xpReward: 90,
    requiresPrint: true,
    expectedPrintContains: ['3'],
    requiredKeywords: ['assign', 'print'],
    requiredKeywordLabels: { assign: 'Değişken ataması (=)', print: 'print() komutu' },
  },
  {
    id: 4,
    moduleNumber: 1,
    moduleTitle: 'Çıktı ve Değişkenler',
    topic: 'degisken',
    topicLabel: 'Değişkenler & İşlemler',
    title: 'Veri Kapsülleri',
    subtitle: 'Değişkenlerle çarpma işlemi yap, toplam enerjiyi yazdır ve iki kristali topla.',
    estimatedMinutes: 3,
    difficulty: 'Başlangıç',
    width: 6,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 5, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 },
    ],
    crystals: [
      { x: 2, z: 1 },
      { x: 4, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Her kristal 50 enerji verir. Değişken kullanarak 2 kristalin toplam enerjisini (100) hesaplayıp print() ile yazdır. Ardından mesafe değişkeniyle iki kristali toplayıp portala ulaş.',
    briefing: {
      conceptTitle: 'Değişkenlerle Aritmetik İşlemler',
      summary:
        'Sayısal değişkenlerle +, -, *, / işlemleri yapıp sonucu yeni bir değişkende saklayabilirsin. Aynı değişkeni kod içinde birden fazla kez tekrar kullanmak hem hız hem düzen kazandırır.',
      syntaxTitle: 'Çarpma ve Tekrar Kullanım',
      syntaxCode: 'enerji = 50\nadet = 2\ntoplam = enerji * adet\nprint(toplam)',
      commands: [
        { name: 'a * b', description: 'İki sayı değişkenini çarpar.' },
        { name: 'ileri(mesafe)', description: 'Belirtilen sayı kadar adım atar.' },
      ],
    },
    starterCode: `# Enerji değişkenlerini tanımla ve toplamı (100) yazdır
enerji = 50
adet = 2
toplam = enerji * adet
print("Toplam enerji:", toplam)

# mesafe = 2 kullanarak iki kristali topla ve hedefe ulaş
mesafe = 2
ileri(mesafe)
`,
    hints: [
      'İlk kristal 2 kare ileride, ikinci kristal ondan 2 kare ileride ve hedef 1 kare daha ileride.',
      'ileri(mesafe) yazdıktan sonra topla() çağır. Sonra tekrar ileri(mesafe), topla() ve ileri(1) yaz.',
      'Konsol çıktısında mutlaka 100 değeri yer almalı: print("Toplam enerji:", toplam)',
    ],
    examples: [
      {
        title: 'Toplama ve Çarpma',
        description: 'Değişken değerlerini matematiksel operatörlerle işleyebilirsin.',
        code: 'hiz = 15\nsure = 4\nyol = hiz * sure\nprint("Alınan yol:", yol)',
      },
    ],
    parLines: 9,
    xpReward: 120,
    requiresPrint: true,
    expectedPrintContains: ['100'],
    requiredKeywords: ['print', 'assign'],
    requiredKeywordLabels: { print: 'print() komutu', assign: 'Değişken ataması (=)' },
  },

  // ==========================================================================
  // MODÜL 2: KULLANICI ETKİLEŞİMİ (Seviye 5 - 8)
  // ==========================================================================
  {
    id: 5,
    moduleNumber: 2,
    moduleTitle: 'Kullanıcı Etkileşimi',
    topic: 'input',
    topicLabel: 'input() Başlangıç',
    title: 'Komut Merkezi',
    subtitle: 'input() ile pilot adını al, selamla ve kristali toplayarak hedefe geç.',
    estimatedMinutes: 2,
    difficulty: 'Temel',
    width: 5,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 3, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 4, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 },
    ],
    crystals: [{ x: 2, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önce input() ile pilot adını sor ve print() ile selamla. Ardından 2 adım ilerleyip kristali topla ve 1 adım daha gidip portala ulaş.',
    briefing: {
      conceptTitle: 'Kullanıcıdan Veri Alma: input()',
      summary:
        'input("Soru: ") komutu çalıştığında program duraklar ve konsoldaki kutucuktan kullanıcının bir metin girmesini bekler. Girilen metin bir değişkende saklanır ve print() ile yazdırılabilir.',
      syntaxTitle: 'Selamlama Örneği',
      syntaxCode: 'pilot = input("Adın nedir? ")\nprint("Hoş geldin,", pilot)',
      commands: [
        { name: 'input("soru")', description: 'Kullanıcıdan metin girdisi alır.' },
        { name: 'print("Hoş geldin,", pilot)', description: 'Sabit metinle değişkeni yan yana yazdırır.' },
      ],
    },
    starterCode: `# Kullanıcıdan adını al ve ekrana yazdır
pilot = input("Pilot adı: ")
print("Hoş geldin,", pilot)

# Şimdi 2 kare ilerle, kristali topla ve portala ulaş
`,
    hints: [
      'Çalıştır’a bastığında konsolda açılan kutuya kendi adını yazıp Enter’a bas.',
      'Kristal 2 kare ileride, portal ise kristalden 1 kare ileride.',
      'print satırının altına ileri(2), topla(), ileri() eklemen yeterli.',
    ],
    examples: [
      {
        title: 'Etkileşimli Karşılama',
        description: 'input() ile alınan veri hemen print() içinde kullanılabilir.',
        code: 'okul = input("Okulunun adı: ")\nprint("Başarılar,", okul)',
      },
    ],
    parLines: 5,
    xpReward: 100,
    requiresInput: true,
    requiresPrint: true,
    inputHintText: 'Konsol sorduğunda istediğin bir pilot adı yazıp Enter’a bas.',
    requiredKeywords: ['input', 'print'],
    requiredKeywordLabels: { input: 'input() fonksiyonu', print: 'print() komutu' },
  },
  {
    id: 6,
    moduleNumber: 2,
    moduleTitle: 'Kullanıcı Etkileşimi',
    topic: 'input',
    topicLabel: 'input() ve Kapı Kilidi',
    title: 'Güvenlik Kapısı',
    subtitle: 'input() ile erişim kodunu al ve kilitli lazer kapısını aç.',
    estimatedMinutes: 4,
    difficulty: 'Temel',
    width: 6,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 5, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 },
    ],
    crystals: [{ x: 4, z: 1 }],
    gates: [{ id: 'gate_6', x: 2, z: 1, password: 'PY2026', orientation: 'vertical' }],
    colorTiles: [],
    objectiveText:
      'Önce 1 kare ilerleyip kapının önüne gel. input() ile şifreyi al (Kapı şifresi: PY2026), kapi_ac(sifre) ile lazer kapısını aç, kristali topla ve portala ulaş.',
    briefing: {
      conceptTitle: 'Kullanıcı Girdisiyle Sistem Kontrolü',
      summary:
        'Kullanıcıdan input() ile aldığın şifreyi doğrudan kapi_ac(sifre) fonksiyonuna aktararak 3D sahnedeki lazer bariyerini kaldırabilirsin.',
      syntaxTitle: 'input() ve Kapı Açma',
      syntaxCode: 'ileri()\nsifre = input("Şifreyi gir: ")\nkapi_ac(sifre)',
      commands: [
        { name: 'input("soru")', description: 'Kullanıcıdan metin (str) verisi alır.' },
        { name: 'kapi_ac(kod)', description: 'Rover’ın hemen önündeki lazer kapısını verilen şifreyle açar.' },
      ],
    },
    starterCode: `# Kapının önüne gel (1 kare ileri)
ileri()

# Kullanıcıdan kapı şifresini al (Şifre: PY2026)
sifre = input("Güvenlik kodunu gir: ")
print("Kod gönderiliyor:", sifre)

# Kapıyı aç, kristale ilerle, topla ve portala ulaş
kapi_ac(sifre)
`,
    hints: [
      'Çalıştır’a bastığında konsol kutusuna büyük harflerle PY2026 yazıp Enter’a bas.',
      'Kapı açıldıktan sonra kristal 3 kare ileride, portal ise 1 kare daha ileridedir.',
      'kapi_ac(sifre) satırından sonra ileri(3), topla(), ileri(1) ekleyerek görevi bitir.',
    ],
    examples: [
      {
        title: 'Şifre ile Kapı Açma',
        description: 'Kapının hemen önündeyken kapi_ac() çağrılmalıdır.',
        code: 'ileri()\nkod = input("Kod: ")\nkapi_ac(kod)\nileri(2)',
      },
    ],
    parLines: 8,
    xpReward: 140,
    requiresInput: true,
    inputHintText: 'Konsol sorusunda kapı şifresi olarak PY2026 yaz.',
    suggestedInputs: ['PY2026'],
    requiredKeywords: ['input'],
    requiredKeywordLabels: { input: 'input() fonksiyonu' },
  },
  {
    id: 7,
    moduleNumber: 2,
    moduleTitle: 'Kullanıcı Etkileşimi',
    topic: 'input',
    topicLabel: 'int(input()) Isınma',
    title: 'Sayısal Mesafe',
    subtitle: 'Kullanıcının girdiği sayıyı int() ile tam sayıya çevirip tek seferde kristale ulaş.',
    estimatedMinutes: 3,
    difficulty: 'Temel',
    width: 6,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 4, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 5, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 },
    ],
    crystals: [{ x: 3, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Kristal tam 3 kare ileride. adim = int(input("Kaç adım? ")) ile metin girdisini tam sayıya çevir (3 gir), ileri(adim) ile kristale gel, topla() ve 1 adım ilerleyip portala ulaş.',
    briefing: {
      conceptTitle: 'Metni Tam Sayıya Çevirme: int()',
      summary:
        'input() her zaman metin ("3") döndürür. ileri() komutu ise sayı (3) bekler. Bu yüzden input() sonucunu int(...) içine sararak tam sayıya dönüştürürüz.',
      syntaxTitle: 'int(input()) Kalıbı',
      syntaxCode: 'adim = int(input("Kaç adım? "))\nileri(adim)\ntopla()',
      commands: [
        { name: 'int(metin)', description: '"3" gibi metinleri 3 tam sayısına çevirir.' },
      ],
    },
    starterCode: `# Girdiyi int() ile tam sayıya dönüştür (Konsola 3 gir)
adim = int(input("Kristal kaç kare ileride? "))
ileri(adim)
`,
    hints: [
      'Çalıştır’a bastığında konsola 3 yazıp Enter’a bas.',
      'ileri(adim) seni (3, 1) konumundaki kristalin üzerine getirir.',
      'Sonuna topla() ve ileri() ekleyerek portala ulaş.',
    ],
    examples: [
      {
        title: 'Sayısal Girdi Alma',
        description: 'int() dönüşümü sayesinde sayı değerini komutlara verebilirsin.',
        code: 'sayi = int(input("Sayı gir: "))\nprint("Girilen sayı:", sayi)',
      },
    ],
    parLines: 4,
    xpReward: 110,
    requiresInput: true,
    inputHintText: 'Konsol sorusunda kristal mesafesi olarak 3 yaz.',
    suggestedInputs: ['3'],
    requiredKeywords: ['input', 'int'],
    requiredKeywordLabels: { input: 'input() fonksiyonu', int: 'int() tip dönüşümü' },
  },
  {
    id: 8,
    moduleNumber: 2,
    moduleTitle: 'Kullanıcı Etkileşimi',
    topic: 'input',
    topicLabel: 'int(input()) ve Hesaplama',
    title: 'Akıllı Kalibrasyon',
    subtitle: 'Tam sayıya çevirdiğin girdiyle kalan yolu hesapla ve hassas sürüş yap.',
    estimatedMinutes: 4,
    difficulty: 'Temel',
    width: 7,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 6, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 }, { x: 6, z: 2 },
    ],
    crystals: [{ x: 4, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Kristal 4 kare, portal toplam 6 kare ileride. input() ile kristal mesafesini (4) al, int() ile tam sayıya çevir, kalan = 6 - mesafe hesabını print() ile yazdır ve iki etabı da ileri() ile tamamla.',
    briefing: {
      conceptTitle: 'Sayısal Girdilerle Matematik',
      summary:
        'Bir girdiyi int(input(...)) ile tam sayıya çevirdikten sonra onunla çıkarma, toplama veya çarpma işlemleri yapabilirsin. Metinlerde çıkarma yapılamayacağı için int() dönüşümü şarttır.',
      syntaxTitle: 'Kalan Mesafe Hesabı',
      syntaxCode: 'mesafe = int(input("Mesafe: "))\nkalan = 6 - mesafe\nprint("Kalan:", kalan)',
      commands: [
        { name: 'int(deger)', description: 'Metin biçimindeki sayıyı tam sayıya çevirir.' },
        { name: 'kalan = 6 - mesafe', description: 'Toplam yoldan ilk etabı çıkarır.' },
      ],
    },
    starterCode: `# Kullanıcıdan kristal mesafesini al ve tam sayıya çevir (4 gir)
mesafe = int(input("Kristal kaç kare ileride? "))
kalan = 6 - mesafe
print("Kalan yol:", kalan)

# Şimdi ileri(mesafe), topla() ve ileri(kalan) kullan
`,
    hints: [
      'Konsol sorduğunda 4 yazıp Enter’a bas; böylece mesafe=4 ve kalan=2 olur.',
      'Kristale ulaşmak için ileri(mesafe), almak için topla() yaz.',
      'Son satıra ileri(kalan) ekleyerek 2 adım daha ilerleyip portala ulaş.',
    ],
    examples: [
      {
        title: 'Yaş Hesaplama',
        description: 'Metni tam sayıya çevirince çıkarma işlemi yapabiliriz.',
        code: 'dogum = int(input("Doğum yılı: "))\nyas = 2026 - dogum\nprint("Yaşın:", yas)',
      },
    ],
    parLines: 7,
    xpReward: 150,
    requiresInput: true,
    requiresPrint: true,
    expectedPrintContains: ['2'],
    inputHintText: 'Konsol sorusunda kristal mesafesi olarak 4 yaz.',
    suggestedInputs: ['4'],
    requiredKeywords: ['input', 'int'],
    requiredKeywordLabels: { input: 'input() fonksiyonu', int: 'int() tip dönüşümü' },
  },

  // ==========================================================================
  // MODÜL 3: KARAR YAPILARI (Seviye 9 - 12)
  // ==========================================================================
  {
    id: 9,
    moduleNumber: 3,
    moduleTitle: 'Karar Yapıları',
    topic: 'if',
    topicLabel: 'Basit if Koşulu',
    title: 'Kristal Sensörü',
    subtitle: 'İlk if koşulunu yazarak sensör kristal algıladığında topla() komutunu çalıştır.',
    estimatedMinutes: 3,
    difficulty: 'Temel',
    width: 5,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 3, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 4, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 },
    ],
    crystals: [{ x: 1, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önce 1 kare ilerle. if kristal_var(): koşuluyla altında kristal olup olmadığını kontrol et; varsa girintili (4 boşluk) blokta topla() çalıştır, ardından 2 adım daha ilerleyip portala ulaş.',
    briefing: {
      conceptTitle: 'İlk Karar Yapın: if ve Girintileme',
      summary:
        'if kelimesinden sonra bir koşul ve iki nokta (:) yazılır. Alt satırdaki komutlar 4 boşluk içeriden başlar ve yalnızca koşul True (Doğru) olduğunda çalışır.',
      syntaxTitle: 'Tek Koşullu if Bloğu',
      syntaxCode: 'ileri()\nif kristal_var():\n    topla()\nileri(2)',
      commands: [
        { name: 'kristal_var()', description: 'Rover’ın bulunduğu karede kristal varsa True döner.' },
        { name: 'if koşul:', description: 'Koşul doğruysa altındaki girintili komutları çalıştırır.' },
      ],
    },
    starterCode: `# 1 kare ilerle ve kristal sensörünü if ile kontrol et
ileri()
if kristal_var():
    # Buraya (4 boşluk içeride) topla() yaz
    

# Şimdi girintisiz olarak 2 kare ilerleyip portala ulaş
`,
    hints: [
      'if kristal_var(): satırının altında 4 boşluk bırakıp topla() yazmalısın.',
      'Blok dışına çıkmak için girintiyi sıfırla (en sola yasla) ve ileri(2) yaz.',
      'Tam çözüm:\nileri()\nif kristal_var():\n    topla()\nileri(2)',
    ],
    examples: [
      {
        title: 'Basit if Kontrolü',
        description: 'Koşul doğru olduğunda girintili tüm satırlar çalışır.',
        code: 'if kristal_var():\n    topla()\n    print("Kristal alındı!")',
      },
    ],
    parLines: 4,
    xpReward: 120,
    requiredKeywords: ['if'],
    requiredKeywordLabels: { if: 'if koşul yapısı' },
  },
  {
    id: 10,
    moduleNumber: 3,
    moduleTitle: 'Karar Yapıları',
    topic: 'if',
    topicLabel: 'if / else Koşulları',
    title: 'Engel Sensörü',
    subtitle: 'Öndeki engeli if / else ile algıla ve alternatif üst rotaya sap.',
    estimatedMinutes: 4,
    difficulty: 'Orta',
    width: 6,
    height: 5,
    start: { x: 1, z: 2 },
    startDir: 1,
    goal: { x: 4, z: 2 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 0, z: 1 }, { x: 5, z: 1 },
      { x: 0, z: 2 }, { x: 2, z: 2 }, { x: 5, z: 2 },
      { x: 0, z: 3 }, { x: 1, z: 3 }, { x: 2, z: 3 }, { x: 3, z: 3 }, { x: 4, z: 3 }, { x: 5, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 }, { x: 5, z: 4 },
    ],
    crystals: [{ x: 3, z: 1 }],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önünde duvar olup olmadığını if engel_var(): ile kontrol et. Engel varsa sola dönerek üst koridordaki kristali topla ve çıkış portalına in; else bloğunda ise düz ilerleme yaz.',
    briefing: {
      conceptTitle: 'İki Yollu Karar: if ve else',
      summary:
        'if yanındaki koşul True ise ilk blok, False ise else bloğu çalışır. Robotun sensöründen gelen engel_var() cevabına göre rota değiştirmesini sağla.',
      syntaxTitle: 'if / else Yapısı',
      syntaxCode: 'if engel_var():\n    sola_don()\n    ileri()\nelse:\n    ileri()',
      commands: [
        { name: 'engel_var()', description: 'Ön karede duvar veya kapalı kapı varsa True döner.' },
        { name: 'sola_don()', description: 'Rover’ı 90° sola döndürür.' },
        { name: 'saga_don()', description: 'Rover’ı 90° sağa döndürür.' },
      ],
    },
    starterCode: `# Önündeki engeli sensörle kontrol et
if engel_var():
    print("Engel algılandı! Üst rota seçiliyor.")
    sola_don()
    ileri()
    saga_don()
    # Kristali toplayıp portala ulaşacak komutları tamamla
    
else:
    print("Yol açık!")
    ileri()
`,
    hints: [
      'sola_don(), ileri(), saga_don() sonrası Rover (1, 1) karesinde ve Doğu’ya bakıyor. Kristal 2 kare önünde!',
      'Kristali aldıktan sonra saga_don() ile Güney’e dön, 1 kare in, sonra sola_don() ile Doğu’ya dönüp 1 kare ilerle.',
      'if bloğu içine (4 boşluk girintili): ileri(2), topla(), saga_don(), ileri(), sola_don(), ileri() ekle.',
    ],
    examples: [
      {
        title: 'Sayı Karşılaştırma',
        description: 'Koşul yanlışsa else bloğu devreye girer.',
        code: 'pil = 20\nif pil < 30:\n    print("Şarj düşük!")\nelse:\n    print("Pil yeterli.")',
      },
    ],
    parLines: 14,
    xpReward: 160,
    requiredKeywords: ['if'],
    requiredKeywordLabels: { if: 'if karar yapısı' },
  },
  {
    id: 11,
    moduleNumber: 3,
    moduleTitle: 'Karar Yapıları',
    topic: 'if',
    topicLabel: 'if / elif Isınma',
    title: 'İki Renkli Pist',
    subtitle: 'Kırmızı ve yeşil zemin renklerini if / elif ile ayırarak kısa L pistini aş.',
    estimatedMinutes: 3,
    difficulty: 'Orta',
    width: 5,
    height: 5,
    start: { x: 1, z: 3 },
    startDir: 1,
    goal: { x: 2, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 3, z: 1 }, { x: 4, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 },
      { x: 0, z: 3 }, { x: 3, z: 3 }, { x: 4, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 },
    ],
    crystals: [{ x: 2, z: 2 }],
    gates: [],
    colorTiles: [
      { x: 2, z: 3, color: 'kirmizi' },
      { x: 2, z: 2, color: 'yesil' },
    ],
    objectiveText:
      'Hazır verilen 3 adımlık tarama döngüsünde zemin rengini oku: "kirmizi" ise sola_don(), elif ile "yesil" ise topla() komutunu çalıştır.',
    briefing: {
      conceptTitle: 'İkinci Bir Koşul Eklemek: elif',
      summary:
        'Birinci if koşulu tutmadığında ikinci bir durumu test etmek için elif kullanılır. Metinlerin eşitliğini kontrol ederken çift eşittir (==) kullanmayı unutma.',
      syntaxTitle: 'İki Renkli Karar',
      syntaxCode: 'renk = zemin_rengi()\nif renk == "kirmizi":\n    sola_don()\nelif renk == "yesil":\n    topla()',
      commands: [
        { name: 'zemin_rengi()', description: 'Altındaki karenin rengini döndürür ("kirmizi", "yesil", "normal").' },
        { name: 'elif koşul:', description: 'Önceki if sağlanmazsa bu yeni koşulu kontrol eder.' },
      ],
    },
    starterCode: `# Kısa L pistini 3 adımda tara
for adim in range(3):
    ileri()
    renk = zemin_rengi()
    if renk == "kirmizi":
        sola_don()
    # "yesil" zemin için elif bloğunu ekle
    
`,
    hints: [
      'Kırmızı üçgenli karo seni sola (Kuzey’e) çevirir; yeşil elmaslı karoda ise kristal var.',
      'elif satırını if ile aynı hizaya (4 boşluk), içindeki topla() komutunu ise 8 boşluk içeri yaz.',
      'Eklenecek blok:\n    elif renk == "yesil":\n        topla()',
    ],
    examples: [
      {
        title: 'İki Durumlu elif',
        description: 'Koşullar yukarıdan aşağıya kontrol edilir.',
        code: 'renk = zemin_rengi()\nif renk == "kirmizi":\n    sola_don()\nelif renk == "yesil":\n    topla()',
      },
    ],
    parLines: 8,
    xpReward: 140,
    requiredKeywords: ['if', 'elif'],
    requiredKeywordLabels: { if: 'if yapısı', elif: 'elif koşulu' },
  },
  {
    id: 12,
    moduleNumber: 3,
    moduleTitle: 'Karar Yapıları',
    topic: 'if',
    topicLabel: 'if / elif / else',
    title: 'Renk Sınıflandırıcı',
    subtitle: 'Zemin sensöründen gelen üç farklı renge göre çoklu karar ver.',
    estimatedMinutes: 5,
    difficulty: 'Orta',
    width: 6,
    height: 5,
    start: { x: 1, z: 3 },
    startDir: 1,
    goal: { x: 4, z: 3 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 5, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 3, z: 2 }, { x: 5, z: 2 },
      { x: 0, z: 3 }, { x: 3, z: 3 }, { x: 5, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 }, { x: 5, z: 4 },
    ],
    crystals: [
      { x: 2, z: 2 },
      { x: 3, z: 1 },
    ],
    gates: [],
    colorTiles: [
      { x: 2, z: 3, color: 'kirmizi' },
      { x: 2, z: 2, color: 'yesil' },
      { x: 2, z: 1, color: 'mavi' },
      { x: 3, z: 1, color: 'yesil' },
      { x: 4, z: 1, color: 'mavi' },
    ],
    objectiveText:
      'Hazır verilen 7 adımlık tarama döngüsünün içine if / elif yaz: Zemin "kirmizi" ise sola_don(), "mavi" ise saga_don(), "yesil" ise topla() komutunu çalıştır.',
    briefing: {
      conceptTitle: 'Çoklu Karar Ağacı: if / elif / else',
      summary:
        'Üç veya daha fazla olasılık olduğunda art arda elif blokları kullanabilirsin. Her adımda sensörden okunan renk değişkeni kontrol edilerek doğru manevra seçilir.',
      syntaxTitle: 'Üç Renkli Karar Ağacı',
      syntaxCode: 'renk = zemin_rengi()\nif renk == "kirmizi":\n    sola_don()\nelif renk == "mavi":\n    saga_don()\nelif renk == "yesil":\n    topla()',
      commands: [
        { name: 'zemin_rengi()', description: '"kirmizi", "mavi", "yesil" veya "normal" döndürür.' },
        { name: '==', description: 'Eşitlik karşılaştırma operatörü.' },
      ],
    },
    starterCode: `# Döngü 7 kez tekrarlanarak Rover'ı pist boyunca ilerletir
for adim in range(7):
    ileri()
    renk = zemin_rengi()
    if renk == "kirmizi":
        sola_don()
    # "mavi" ve "yesil" durumları için elif bloklarını ekle
    
`,
    hints: [
      'Kırmızı karo sola dönüş, mavi karo sağa dönüş, yeşil karo kristal toplamadır.',
      'elif bloklarının if ile aynı girinti hizasında (4 boşluk) olmasına dikkat et.',
      'Eklenecek blok:\n    elif renk == "mavi":\n        saga_don()\n    elif renk == "yesil":\n        topla()',
    ],
    examples: [
      {
        title: 'Not Harf Sistemi (elif)',
        description: 'Birden çok aralığı sırayla kontrol etmek için elif kullanılır.',
        code: 'puan = 85\nif puan >= 85:\n    print("Takdir")\nelif puan >= 70:\n    print("Teşekkür")\nelse:\n    print("Daha çok çalış")',
      },
    ],
    parLines: 10,
    xpReward: 180,
    requiredKeywords: ['if', 'elif'],
    requiredKeywordLabels: { if: 'if yapısı', elif: 'elif çoklu koşul yapısı' },
  },

  // ==========================================================================
  // MODÜL 4: SAYMALI DÖNGÜLER (Seviye 13 - 16)
  // ==========================================================================
  {
    id: 13,
    moduleNumber: 4,
    moduleTitle: 'Saymalı Döngüler',
    topic: 'for',
    topicLabel: 'for Döngüsü Başlangıç',
    title: 'Üçlü Işın Yolu',
    subtitle: 'İlk for döngünü kur ve 3 ardışık kristali kısa kodla topla.',
    estimatedMinutes: 3,
    difficulty: 'Orta',
    width: 6,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 4, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 },
      { x: 5, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 },
    ],
    crystals: [
      { x: 1, z: 1 },
      { x: 2, z: 1 },
      { x: 3, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önünde 3 kristal sıralanmış durumda. for i in range(3): döngüsü içinde ileri() ve topla() yaz, döngü bitince girintisiz olarak ileri() ile portala geç.',
    briefing: {
      conceptTitle: 'İlk Döngün: for i in range(3)',
      summary:
        'Aynı iki komutu 3 kez kopyalayıp yapıştırmak yerine for döngüsü kullanırız. range(3) bloğu 3 tur çalıştırır ve seni zahmetten kurtarır.',
      syntaxTitle: '3 Turluk for Döngüsü',
      syntaxCode: 'for i in range(3):\n    ileri()\n    topla()\nileri()',
      commands: [
        { name: 'for i in range(3):', description: 'İçindeki girintili bloğu tam 3 kez çalıştırır.' },
      ],
    },
    starterCode: `# 3 kristali for döngüsüyle topla
for i in range(3):
    ileri()
    # Kristali topla
    

# Döngüden sonra (en sola hizalı) 1 adım ilerle
`,
    hints: [
      'Döngü içinde ileri() satırının hemen altına (4 boşluk içeride) topla() yaz.',
      '3 kristal toplandıktan sonra portal 1 kare ileridedir; en sola hizalı olarak ileri() ekle.',
      'Tam çözüm:\nfor i in range(3):\n    ileri()\n    topla()\nileri()',
    ],
    examples: [
      {
        title: '3 Kez Yazdırma',
        description: 'range(3) içindeki blok 0, 1 ve 2 değerleriyle 3 kez çalışır.',
        code: 'for i in range(3):\n    print("Adım:", i + 1)',
      },
    ],
    parLines: 4,
    xpReward: 140,
    requiredKeywords: ['for'],
    requiredKeywordLabels: { for: 'for döngüsü' },
  },
  {
    id: 14,
    moduleNumber: 4,
    moduleTitle: 'Saymalı Döngüler',
    topic: 'for',
    topicLabel: 'for ve range()',
    title: 'Enerji Koridoru',
    subtitle: '5 ardışık kristali for döngüsüyle topla ve her adımı konsola yazdır.',
    estimatedMinutes: 4,
    difficulty: 'Orta',
    width: 8,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 6, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 }, { x: 7, z: 0 },
      { x: 7, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 }, { x: 6, z: 2 }, { x: 7, z: 2 },
    ],
    crystals: [
      { x: 1, z: 1 },
      { x: 2, z: 1 },
      { x: 3, z: 1 },
      { x: 4, z: 1 },
      { x: 5, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önünde sırayla 5 adet enerji kristali var. for i in range(5): döngüsü kur, her adımda kristali topla ve döngü bitince portala adım at.',
    briefing: {
      conceptTitle: 'Döngü Sayacı: range(5) ve i Değişkeni',
      summary:
        'range(5) ifadesi 0, 1, 2, 3, 4 sayılarını üretir ve blok toplam 5 kez çalışır. Sayaç değişkeni i’yi kullanarak hangi turda olduğunu print("Kristal:", i + 1) ile takip edebilirsin.',
      syntaxTitle: 'for Döngüsü ve Sayaç',
      syntaxCode: 'for i in range(5):\n    ileri()\n    topla()\n    print("Toplanan:", i + 1)',
      commands: [
        { name: 'for i in range(N):', description: 'İçindeki girintili bloğu N kez tekrarlar.' },
        { name: 'i', description: '0’dan N-1’e kadar artan döngü sayacı.' },
      ],
    },
    starterCode: `# 5 kristali for döngüsüyle topla
for i in range(5):
    # Buraya ileri() ve topla() yaz
    

# Döngü bittikten sonra (girintisiz) portala 1 adım ilerle
`,
    hints: [
      'Döngü içindeki komutlar 4 boşluk içeride, döngü sonrası komutlar en solda olmalıdır.',
      'Her turda önce ileri() ile kristal karesine git, sonra topla() ile kristali al.',
      '5 kristal toplandıktan sonra en sola hizalı ileri() yazarak (6,1) portalına ulaş.',
    ],
    examples: [
      {
        title: '1’den 5’e Sayma',
        description: 'range(5) sıfırdan başlar; i + 1 yazarak 1’den 5’e sayabilirsin.',
        code: 'for i in range(5):\n    print("Tur:", i + 1)',
      },
    ],
    parLines: 5,
    xpReward: 180,
    requiredKeywords: ['for'],
    requiredKeywordLabels: { for: 'for döngüsü' },
  },
  {
    id: 15,
    moduleNumber: 4,
    moduleTitle: 'Saymalı Döngüler',
    topic: 'for',
    topicLabel: 'Mini Desen Tekrarı',
    title: 'Mini Merdiven',
    subtitle: '2 basamaklı kısa merdivende zikzak desenini for döngüsüyle keşfet.',
    estimatedMinutes: 3,
    difficulty: 'Orta',
    width: 5,
    height: 5,
    start: { x: 1, z: 3 },
    startDir: 1,
    goal: { x: 3, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 2, z: 1 }, { x: 4, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 4, z: 2 },
      { x: 0, z: 3 }, { x: 3, z: 3 }, { x: 4, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 },
    ],
    crystals: [
      { x: 2, z: 3 },
      { x: 3, z: 2 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Önünde 2 özdeş merdiven basamağı var. Tek bir basamağın hareketini (ileri, topla, sola_don, ileri, saga_don) for basamak in range(2): içine yazarak zirveye çık.',
    briefing: {
      conceptTitle: 'Tekrarlanan Hareket Desenini Bulma',
      summary:
        'Bir merdiven basamağı hep aynı 5 adımdan oluşur: 1 kare ileri git, kristali topla, sola dön, 1 kare yukarı çık ve bir sonraki basamak için sağa dönerek başlangıç yönüne geri gel.',
      syntaxTitle: '2 Basamaklı Desen',
      syntaxCode: 'for basamak in range(2):\n    ileri()\n    topla()\n    sola_don()\n    ileri()\n    saga_don()',
      commands: [
        { name: 'range(2)', description: 'Merdiven desenini tam 2 kez uygular.' },
      ],
    },
    starterCode: `# 2 basamaklı mini merdiven desenini tamamla
for basamak in range(2):
    ileri()
    topla()
    sola_don()
    # Yukarı çıkıp tekrar sağa dönecek 2 komutu ekle
    
`,
    hints: [
      'sola_don() yaptıktan sonra Rover Kuzey’e (yukarı) bakıyor.',
      'Yukarı çıkmak için ileri(), ardından tekrar Doğu’ya bakmak için saga_don() ekle.',
      'Tam döngü gövdesi: ileri(), topla(), sola_don(), ileri(), saga_don().',
    ],
    examples: [
      {
        title: 'İki Kenarlı Köşe',
        description: 'Dönüşleri döngü içine koyarak simetrik şekiller çizebilirsin.',
        code: 'for k in range(2):\n    ileri()\n    saga_don()',
      },
    ],
    parLines: 6,
    xpReward: 150,
    requiredKeywords: ['for'],
    requiredKeywordLabels: { for: 'for döngüsü' },
  },
  {
    id: 16,
    moduleNumber: 4,
    moduleTitle: 'Saymalı Döngüler',
    topic: 'for',
    topicLabel: 'Algoritmik Desen & for',
    title: 'Güneş Merdiveni',
    subtitle: '4 basamaklı büyük zikzak merdiveni aynı temiz for algoritmasıyla aş.',
    estimatedMinutes: 5,
    difficulty: 'İleri',
    width: 7,
    height: 7,
    start: { x: 1, z: 5 },
    startDir: 1,
    goal: { x: 5, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 2, z: 1 }, { x: 3, z: 1 }, { x: 4, z: 1 }, { x: 6, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 6, z: 2 },
      { x: 0, z: 3 }, { x: 1, z: 3 }, { x: 2, z: 3 }, { x: 5, z: 3 }, { x: 6, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 4, z: 4 }, { x: 5, z: 4 }, { x: 6, z: 4 },
      { x: 0, z: 5 }, { x: 3, z: 5 }, { x: 4, z: 5 }, { x: 5, z: 5 }, { x: 6, z: 5 },
      { x: 0, z: 6 }, { x: 1, z: 6 }, { x: 2, z: 6 }, { x: 3, z: 6 }, { x: 4, z: 6 }, { x: 5, z: 6 }, { x: 6, z: 6 },
    ],
    crystals: [
      { x: 2, z: 5 },
      { x: 3, z: 4 },
      { x: 4, z: 3 },
      { x: 5, z: 2 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Güneş merdiveni 4 basamaklı! Önceki seviyede öğrendiğin basamak desenini for basamak in range(4): döngüsüyle uygulayarak 4 kristali topla ve zirvedeki portala çık.',
    briefing: {
      conceptTitle: 'Ölçeklenebilir Algoritma Tasarımı',
      summary:
        'İyi bir algoritmanın gücü burada ortaya çıkar: 2 basamak yerine 4 (hatta 40) basamak olduğunda kodun uzunluğu hiç artmaz; yalnızca range(4) sayısını değiştirmek yeterlidir.',
      syntaxTitle: '4 Basamaklı Döngü',
      syntaxCode: 'for basamak in range(4):\n    ileri()\n    topla()\n    sola_don()\n    ileri()\n    saga_don()',
      commands: [
        { name: 'range(4)', description: 'Aynı basamak desenini 4 kez üst üste çalıştırır.' },
      ],
    },
    starterCode: `# 4 basamaklı merdiven desenini for döngüsü içine yaz
for basamak in range(4):
    ileri()
    topla()
    # Basamağı tırmanıp tekrar Doğu'ya bakacak komutları ekle
    
`,
    hints: [
      'Kristali topladıktan sonra yukarı (Kuzey) çıkmak için sola_don() ve ileri() yapmalısın.',
      'Yukarı çıktıktan sonra bir sonraki basamağa hazır olmak için saga_don() ile tekrar Doğu’ya bak!',
      'Tam döngü gövdesi: ileri(), topla(), sola_don(), ileri(), saga_don().',
    ],
    examples: [
      {
        title: 'Kare Çizme Deseni',
        description: '4 özdeş kenarı for döngüsüyle kolayca dolaşabilirsin.',
        code: 'for kenar in range(4):\n    ileri(2)\n    saga_don()',
      },
    ],
    parLines: 6,
    xpReward: 200,
    requiredKeywords: ['for'],
    requiredKeywordLabels: { for: 'for döngüsü' },
  },

  // ==========================================================================
  // MODÜL 5: KOŞULLU DÖNGÜLER VE USTALIK (Seviye 17 - 20)
  // ==========================================================================
  {
    id: 17,
    moduleNumber: 5,
    moduleTitle: 'Koşullu Döngüler ve Ustalık',
    topic: 'while',
    topicLabel: 'while Döngüsü Başlangıç',
    title: 'Portala Kadar İlerle',
    subtitle: 'Adım saymadan while not hedefte_mi(): döngüsüyle düz koridoru otonom geç.',
    estimatedMinutes: 3,
    difficulty: 'Orta',
    width: 7,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 5, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 },
      { x: 6, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 }, { x: 6, z: 2 },
    ],
    crystals: [
      { x: 2, z: 1 },
      { x: 4, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Koridorun kaç kare olduğunu sayma! while not hedefte_mi(): döngüsü içinde ileri() git ve if kristal_var(): ile karşılaştığın kristalleri topla.',
    briefing: {
      conceptTitle: 'Koşul Sağlandığı Sürece: while',
      summary:
        'Hedefe kaç adım kaldığını bilmediğimizde while döngüsü kullanırız. while not hedefte_mi(): ifadesi "hedefte olmadığın sürece tekrarla" anlamına gelir ve portala bastığın anda durur.',
      syntaxTitle: 'Düz Otonom Sürüş',
      syntaxCode: 'while not hedefte_mi():\n    ileri()\n    if kristal_var():\n        topla()',
      commands: [
        { name: 'hedefte_mi()', description: 'Rover çıkış portalındaysa True, değilse False döner.' },
        { name: 'not', description: 'True değerini False, False değerini True yapar.' },
      ],
    },
    starterCode: `# Hedefe ulaşana kadar ilerle ve gördüğün kristalleri topla
while not hedefte_mi():
    ileri()
    # Kristal varsa topla() çağır
    
`,
    hints: [
      'Döngü içinde her adımdan sonra kristal olup olmadığını if kristal_var(): ile kontrol et.',
      'if kristal_var(): satırı 4 boşluk, içindeki topla() satırı 8 boşluk içeride olmalıdır.',
      'Tam çözüm:\nwhile not hedefte_mi():\n    ileri()\n    if kristal_var():\n        topla()',
    ],
    examples: [
      {
        title: 'Duvara Kadar İlerle',
        description: 'Koşul False olduğunda while döngüsü kendiliğinden biter.',
        code: 'while not engel_var():\n    ileri()',
      },
    ],
    parLines: 4,
    xpReward: 160,
    requiredKeywords: ['while'],
    requiredKeywordLabels: { while: 'while döngüsü' },
  },
  {
    id: 18,
    moduleNumber: 5,
    moduleTitle: 'Koşullu Döngüler ve Ustalık',
    topic: 'while',
    topicLabel: 'while + Engel Dönüşü',
    title: 'Otonom Tarayıcı',
    subtitle: 'while not hedefte_mi(): ve engel sensörüyle kıvrımlı kanyonu otonom aş.',
    estimatedMinutes: 4,
    difficulty: 'İleri',
    width: 7,
    height: 6,
    start: { x: 1, z: 4 },
    startDir: 1,
    goal: { x: 2, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 6, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 6, z: 2 },
      { x: 0, z: 3 }, { x: 1, z: 3 }, { x: 2, z: 3 }, { x: 3, z: 3 }, { x: 4, z: 3 }, { x: 6, z: 3 },
      { x: 0, z: 4 }, { x: 6, z: 4 },
      { x: 0, z: 5 }, { x: 1, z: 5 }, { x: 2, z: 5 }, { x: 3, z: 5 }, { x: 4, z: 5 }, { x: 5, z: 5 }, { x: 6, z: 5 },
    ],
    crystals: [
      { x: 3, z: 4 },
      { x: 5, z: 2 },
      { x: 3, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'Kanyon sola kıvrılan bir U koridorudur. while not hedefte_mi(): içinde kristal varsa topla, önünde engel varsa sola_don(), yoksa ileri() git!',
    briefing: {
      conceptTitle: 'Otonom Engelden Kaçınma',
      summary:
        'while döngüsünün içine if engel_var(): eklersen rover duvarı kendi algılayıp köşelerden otomatik döner. Böylece tek bir kısa algoritma her uzunluktaki koridoru çözer.',
      syntaxTitle: 'Otonom Kanyon Algoritması',
      syntaxCode: 'while not hedefte_mi():\n    if kristal_var():\n        topla()\n    if engel_var():\n        sola_don()\n    else:\n        ileri()',
      commands: [
        { name: 'engel_var()', description: 'Köşedeki duvarı algıladığında True döner.' },
        { name: 'hedefte_mi()', description: 'Portala ulaşıldığında döngüyü bitirir.' },
      ],
    },
    starterCode: `# Hedefe ulaşana kadar çalışan otonom while döngüsü kur
while not hedefte_mi():
    if kristal_var():
        topla()
    # Önünde engel varsa sola_don(), yoksa ileri() git
    
`,
    hints: [
      'while döngüsü içinde if engel_var(): kullanarak köşeye gelindiğini anlayabilirsin.',
      'Köşede sola_don(), yol açık olduğunda ise else: bloğunda ileri() çalışmalı.',
      'Tam yapı:\n    if engel_var():\n        sola_don()\n    else:\n        ileri()',
    ],
    examples: [
      {
        title: 'Sayaçlı while Döngüsü',
        description: 'Koşul bir süre sonra False olmalıdır, yoksa sonsuz döngü oluşur.',
        code: 'sayac = 3\nwhile sayac > 0:\n    print("Geri sayım:", sayac)\n    sayac -= 1',
      },
    ],
    parLines: 7,
    xpReward: 220,
    requiredKeywords: ['while'],
    requiredKeywordLabels: { while: 'while döngüsü' },
  },
  {
    id: 19,
    moduleNumber: 5,
    moduleTitle: 'Koşullu Döngüler ve Ustalık',
    topic: 'while',
    topicLabel: 'Sayaç ve Raporlama',
    title: 'Sayaçlı Devriye',
    subtitle: 'Final öncesi prova: while döngüsünde toplanan kristalleri say ve print() ile raporla.',
    estimatedMinutes: 3,
    difficulty: 'İleri',
    width: 7,
    height: 3,
    start: { x: 0, z: 1 },
    startDir: 1,
    goal: { x: 5, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 },
      { x: 6, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 }, { x: 6, z: 2 },
    ],
    crystals: [
      { x: 1, z: 1 },
      { x: 3, z: 1 },
      { x: 4, z: 1 },
    ],
    gates: [],
    colorTiles: [],
    objectiveText:
      'toplanan = 0 sayacını başlat. while not hedefte_mi(): içinde ilerle, kristal gördüğünde topla() çağırıp toplanan += 1 ile sayacı artır. Döngü bitince print("Toplanan:", toplanan) ile 3 çıktısını yazdır.',
    briefing: {
      conceptTitle: 'Döngü İçinde Sayaç Tutma (+= 1)',
      summary:
        'Bir olayın kaç kez gerçekleştiğini saymak için döngüden önce 0 değerli bir sayaç değişkeni tanımlanır. Olay her gerçekleştiğinde toplanan += 1 satırıyla sayaç 1 artırılır.',
      syntaxTitle: 'Sayaçlı Döngü',
      syntaxCode: 'toplanan = 0\nwhile not hedefte_mi():\n    ileri()\n    if kristal_var():\n        topla()\n        toplanan += 1\nprint("Toplanan:", toplanan)',
      commands: [
        { name: 'toplanan += 1', description: 'toplanan = toplanan + 1 işleminin kısa yazımıdır.' },
      ],
    },
    starterCode: `# Sayaç değişkenini başlat
toplanan = 0

while not hedefte_mi():
    ileri()
    if kristal_var():
        topla()
        # Sayacı 1 artır
        

# Döngü bitince toplam sayıyı konsola yazdır
`,
    hints: [
      'topla() satırının hemen altına (8 boşluk içeride) toplanan += 1 yaz.',
      'Döngü bittikten sonra en sola hizalı olarak print("Toplanan:", toplanan) ekle.',
      'Konsol çıktısında 3 sayısı görünmeli.',
    ],
    examples: [
      {
        title: 'Sayaç Artırma',
        description: '+= operatörü mevcut değeri artırır.',
        code: 'puan = 0\nfor i in range(3):\n    puan += 10\nprint("Toplam puan:", puan)',
      },
    ],
    parLines: 7,
    xpReward: 190,
    requiresPrint: true,
    expectedPrintContains: ['3'],
    requiredKeywords: ['while', 'if', 'print'],
    requiredKeywordLabels: { while: 'while döngüsü', if: 'if koşulu', print: 'print() raporu' },
  },
  {
    id: 20,
    moduleNumber: 5,
    moduleTitle: 'Koşullu Döngüler ve Ustalık',
    topic: 'final',
    topicLabel: 'Büyük Final Sınavı',
    title: 'İstasyon Finali',
    subtitle: 'input, sayaç, while, if/elif ve print kavramlarının tamamını birleştir!',
    estimatedMinutes: 5,
    difficulty: 'Uzman',
    width: 8,
    height: 7,
    start: { x: 1, z: 5 },
    startDir: 1,
    goal: { x: 6, z: 1 },
    walls: [
      { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }, { x: 4, z: 0 }, { x: 5, z: 0 }, { x: 6, z: 0 }, { x: 7, z: 0 },
      { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 2, z: 1 }, { x: 7, z: 1 },
      { x: 0, z: 2 }, { x: 1, z: 2 }, { x: 2, z: 2 }, { x: 4, z: 2 }, { x: 5, z: 2 }, { x: 6, z: 2 }, { x: 7, z: 2 },
      { x: 0, z: 3 }, { x: 1, z: 3 }, { x: 2, z: 3 }, { x: 6, z: 3 }, { x: 7, z: 3 },
      { x: 0, z: 4 }, { x: 1, z: 4 }, { x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 }, { x: 6, z: 4 }, { x: 7, z: 4 },
      { x: 0, z: 5 }, { x: 6, z: 5 }, { x: 7, z: 5 },
      { x: 0, z: 6 }, { x: 1, z: 6 }, { x: 2, z: 6 }, { x: 3, z: 6 }, { x: 4, z: 6 }, { x: 5, z: 6 }, { x: 6, z: 6 }, { x: 7, z: 6 },
    ],
    crystals: [
      { x: 3, z: 5 },
      { x: 5, z: 4 },
      { x: 3, z: 2 },
      { x: 5, z: 1 },
    ],
    gates: [{ id: 'gate_final', x: 2, z: 5, password: 'FINAL', orientation: 'vertical' }],
    colorTiles: [
      { x: 5, z: 5, color: 'kirmizi' },
      { x: 5, z: 3, color: 'kirmizi' },
      { x: 3, z: 3, color: 'mavi' },
      { x: 3, z: 1, color: 'mavi' },
    ],
    objectiveText:
      'Final Görevi: 1) input() ile ana kapı kodunu (FINAL) al ve kapıyı aç. 2) toplanan = 0 sayacı oluştur. 3) while not hedefte_mi(): içinde ilerle, kristal varsa toplayıp sayacı artır, kırmızı zeminde sola, mavi zeminde sağa dön. 4) Sonunda print() ile toplanan kristal sayısını (4) raporla!',
    briefing: {
      conceptTitle: 'Büyük Final: Tüm Python Yapılarını Birleştirme',
      summary:
        'Gerçek yazılım projelerinde tüm temel yapılar birlikte çalışır: kullanıcı girdisi (input), durum takibi (sayaç), koşullu döngü (while), sensör kararları (if/elif) ve raporlama (print). Bu görevi tamamladığında Python Akademi Mezunu rozetini kazanacaksın!',
      syntaxTitle: 'Final Algoritma İskeleti',
      syntaxCode:
        'kod = input("Kod: ")\nkapi_ac(kod)\ntoplanan = 0\nwhile not hedefte_mi():\n    ileri()\n    ...\nprint("Toplam:", toplanan)',
      commands: [
        { name: 'toplanan += 1', description: 'Sayaç değişkeninin değerini 1 artırır.' },
        { name: 'zemin_rengi()', description: '"kirmizi" -> sola_don(), "mavi" -> saga_don().' },
      ],
    },
    starterCode: `# 1. Ana kapı şifresini al ve aç (Şifre: FINAL)
kod = input("Ana kapı şifresi: ")
kapi_ac(kod)
toplanan = 0

# 2. Hedefe ulaşana kadar ilerle, kristalleri say ve renklere göre dön
while not hedefte_mi():
    ileri()
    if kristal_var():
        topla()
        toplanan += 1
    # Zemin rengine göre if / elif karar yapısını ekle
    

# 3. Görev raporunu konsola yazdır
print("Toplanan kristal:", toplanan)
`,
    hints: [
      'Çalıştırdığında alt konsoldaki giriş kutusuna FINAL yazıp Enter’a bas.',
      'while döngüsü içinde renk = zemin_rengi() ile rengi oku; "kirmizi" ise sola_don(), "mavi" ise saga_don().',
      'İstenen blok (4 boşluk girintili):\n    renk = zemin_rengi()\n    if renk == "kirmizi":\n        sola_don()\n    elif renk == "mavi":\n        saga_don()',
    ],
    examples: [
      {
        title: 'Sayaç Artırma (+=)',
        description: 'Her kristal toplandığında sayaç değişkeni 1 artırılır.',
        code: 'sayac = 0\nfor i in range(4):\n    sayac += 1\nprint("Sonuç:", sayac)',
      },
    ],
    parLines: 14,
    xpReward: 300,
    requiresInput: true,
    requiresPrint: true,
    expectedPrintContains: ['4'],
    inputHintText: 'Konsol sorusunda ana kapı kodu olarak FINAL yaz.',
    suggestedInputs: ['FINAL'],
    requiredKeywords: ['input', 'while', 'if', 'elif', 'print'],
    requiredKeywordLabels: {
      input: 'input()',
      while: 'while döngüsü',
      if: 'if koşulu',
      elif: 'elif koşulu',
      print: 'print() raporu',
    },
  },
];

export const LEVEL_MAP: Record<number, LevelDefinition> = Object.fromEntries(
  LEVELS.map((l) => [l.id, l]),
);
