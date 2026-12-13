export type SeedProduct = {
  slug: string;
  image: string;
  product: {
    type: 'experience' | 'stay' | 'transfer';
    durationMinutes: number;
    minParticipants: number;
    maxParticipants: number;
    instantConfirmation: boolean;
    freeCancellationHours: number;
    meetingPoint: string;
    featured: boolean;
    sortOrder: number;
  };
  translations: Record<
    string,
    {
      title: string;
      summary: string;
      description: string;
      highlights: string[];
      included: string[];
      excluded: string[];
      whatToBring: string[];
      metaTitle?: string;
      metaDescription?: string;
    }
  >;
  option: {
    code: string;
    name: string;
    nameTranslations: Record<string, string>;
    durationMinutes: number;
    minParticipants: number;
    maxParticipants: number;
    serviceLanguage?: string;
    sortOrder: number;
    isActive: boolean;
  };
  prices: Array<{
    audience: 'adult' | 'child';
    amountMinor: number;
    currency: string;
    per?: 'person' | 'night';
  }>;
  slots: Array<{
    startTime: string;
    endTime?: string;
    capacity: number;
    booked: number;
    cutoffHours: number;
  }>;
};

const common = {
  included: ['Professional guide', 'Hotel pickup available', 'Refreshments'],
  excluded: ['Gratuities', 'Personal expenses'],
  whatToBring: ['Swimwear', 'Towel', 'Sunscreen', 'Comfortable shoes'],
};

export const seedProducts: SeedProduct[] = [
  {
    slug: 'hurghada-scuba-diving-day-trip',
    image:
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=85',
    product: {
      type: 'experience',
      durationMinutes: 240,
      minParticipants: 1,
      maxParticipants: 12,
      instantConfirmation: true,
      freeCancellationHours: 24,
      meetingPoint: 'Hurghada Marina',
      featured: true,
      sortOrder: 1,
    },
    translations: {
      en: {
        title: 'Hurghada Scuba Diving Day Trip',
        summary: 'Explore the crystal-clear waters of the Red Sea with TALAGO.',
        description:
          'Experience the underwater world of Hurghada on a guided scuba diving day trip. Suitable for beginners and certified divers.',
        highlights: [
          'PADI-certified instructors',
          'Two dive sites',
          'Lunch on board',
          'Equipment included',
        ],
        ...common,
        metaTitle: 'Hurghada Scuba Diving Day Trip | TALAGO',
        metaDescription:
          'Book a scuba diving day trip in Hurghada with TALAGO and explore the Red Sea.',
      },
      de: {
        title: 'Hurghada Tauchausflug – Ganztagesausflug',
        summary: 'Entdecke die kristallklaren Gewässer des Roten Meeres.',
        description:
          'Erlebe die Unterwasserwelt von Hurghada bei einem geführten Tauchausflug für Anfänger und zertifizierte Taucher.',
        highlights: ['PADI-zertifizierte Instruktoren', 'Zwei Tauchplätze', 'Mittagessen an Bord'],
        ...common,
      },
      ru: {
        title: 'Дайвинг в Хургаде — однодневный тур',
        summary: 'Погрузитесь в кристально чистые воды Красного моря.',
        description: 'Откройте подводный мир Хургады с опытными инструкторами.',
        highlights: ['Инструкторы PADI', 'Два места погружения', 'Обед на борту'],
        ...common,
      },
      ar: {
        title: 'رحلة غوص يومية في الغردقة',
        summary: 'اكتشف المياه الصافية للبحر الأحمر مع تالاجو.',
        description: 'استمتع بعالم الغوص تحت الماء في الغردقة مع مرشدين محترفين.',
        highlights: ['مدربون معتمدون', 'موقعان للغوص', 'غداء على القارب'],
        ...common,
      },
    },
    option: {
      code: 'diving-standard',
      name: 'Standard Diving (2 dives)',
      nameTranslations: {
        de: 'Standard-Tauchen (2 Tauchgänge)',
        ru: 'Стандартный дайвинг',
        ar: 'غوص قياسي',
      },
      durationMinutes: 240,
      minParticipants: 1,
      maxParticipants: 12,
      serviceLanguage: 'en',
      sortOrder: 1,
      isActive: true,
    },
    prices: [
      { audience: 'adult', amountMinor: 6500, currency: 'EUR' },
      { audience: 'child', amountMinor: 4500, currency: 'EUR' },
    ],
    slots: [{ startTime: '09:00', endTime: '13:00', capacity: 12, booked: 0, cutoffHours: 12 }],
  },
  {
    slug: 'hurghada-glass-bottom-boat-snorkeling',
    image:
      'https://images.unsplash.com/photo-1546500840-ae38253aba9b?auto=format&fit=crop&w=1200&q=85',
    product: {
      type: 'experience',
      durationMinutes: 180,
      minParticipants: 1,
      maxParticipants: 30,
      instantConfirmation: true,
      freeCancellationHours: 24,
      meetingPoint: 'Hurghada Marina, Pier 5',
      featured: true,
      sortOrder: 2,
    },
    translations: {
      en: {
        title: 'Glass Bottom Boat & Snorkeling Trip',
        summary: "Explore Hurghada's coral reefs without getting wet.",
        description:
          'See vibrant coral reefs through a glass-bottom boat, then enjoy snorkeling at the best spots.',
        highlights: ['Glass-bottom boat', 'Guided snorkeling', 'Equipment included'],
        ...common,
        metaTitle: 'Glass Bottom Boat & Snorkeling Hurghada | TALAGO',
        metaDescription:
          'See Red Sea coral reefs on a glass-bottom boat and snorkeling trip in Hurghada.',
      },
      de: {
        title: 'Glasbodenboot & Schnorcheln in Hurghada',
        summary: 'Entdecke Hurghadas Korallenriffe ohne nass zu werden.',
        description:
          'Bestaune die Korallenriffe des Roten Meeres und schnorchle an den schönsten Stellen.',
        highlights: ['Glasbodenboot', 'Geführtes Schnorcheln', 'Ausrüstung inklusive'],
        ...common,
      },
      ru: {
        title: 'Лодка со стеклянным дном и снорклинг',
        summary: 'Исследуйте коралловые рифы Хургады.',
        description: 'Наблюдайте за рифами через стеклянное дно, а затем насладитесь снорклингом.',
        highlights: ['Стеклянное дно', 'Снорклинг с инструктором', 'Снаряжение включено'],
        ...common,
      },
      ar: {
        title: 'رحلة قارب الزجاج والغطس في الغردقة',
        summary: 'استكشف الشعاب المرجانية دون أن تبتل.',
        description: 'شاهد الشعاب المرجانية من قارب ذي قاع زجاجي ثم استمتع بالغطس.',
        highlights: ['قارب ذو قاع زجاجي', 'غطس موجه', 'المعدات متضمنة'],
        ...common,
      },
    },
    option: {
      code: 'boat-standard',
      name: 'Glass Bottom Boat + Snorkeling',
      nameTranslations: {
        de: 'Glasbodenboot + Schnorcheln',
        ru: 'Лодка + снорклинг',
        ar: 'قارب الزجاج + غطس',
      },
      durationMinutes: 180,
      minParticipants: 1,
      maxParticipants: 30,
      sortOrder: 1,
      isActive: true,
    },
    prices: [
      { audience: 'adult', amountMinor: 2500, currency: 'EUR' },
      { audience: 'child', amountMinor: 1500, currency: 'EUR' },
    ],
    slots: [
      { startTime: '09:00', capacity: 30, booked: 0, cutoffHours: 4 },
      { startTime: '14:00', capacity: 30, booked: 0, cutoffHours: 4 },
    ],
  },
  {
    slug: 'hurghada-desert-safari-quad-bike',
    image:
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=85',
    product: {
      type: 'experience',
      durationMinutes: 300,
      minParticipants: 2,
      maxParticipants: 20,
      instantConfirmation: true,
      freeCancellationHours: 24,
      meetingPoint: 'Hotel pickup included',
      featured: false,
      sortOrder: 3,
    },
    translations: {
      en: {
        title: 'Desert Safari & Quad Bike Adventure',
        summary: 'Race through the Egyptian desert and experience Bedouin culture.',
        description:
          'Ride quad bikes through golden dunes, watch the sunset, enjoy a Bedouin dinner and traditional entertainment.',
        highlights: ['Quad biking', 'Camel riding', 'Sandboarding', 'Bedouin dinner'],
        ...common,
        metaTitle: 'Desert Safari & Quad Bike Hurghada | TALAGO',
        metaDescription: 'Book a desert safari and quad bike adventure in Hurghada with TALAGO.',
      },
      de: {
        title: 'Wüstensafari & Quad-Bike-Abenteuer',
        summary: 'Erlebe die ägyptische Wüste und beduinische Kultur.',
        description:
          'Fahre mit dem Quad durch goldene Dünen und genieße ein Beduinen-Abendessen unter den Sternen.',
        highlights: ['Quad-Bike', 'Kamelreiten', 'Beduinen-Abendessen'],
        ...common,
      },
      ru: {
        title: 'Сафари в пустыне и квадроциклы',
        summary: 'Мчитесь по египетской пустыне и познайте культуру бедуинов.',
        description:
          'Катайтесь на квадроциклах по золотым дюнам и наслаждайтесь бедуинским ужином.',
        highlights: ['Квадроциклы', 'Катание на верблюдах', 'Бедуинский ужин'],
        ...common,
      },
      ar: {
        title: 'سفاري الصحراء ومغامرة الدراجة الرباعية',
        summary: 'استمتع بالصحراء المصرية والثقافة البدوية.',
        description: 'اركب الدراجات الرباعية عبر الكثبان واستمتع بعشاء بدوي تحت النجوم.',
        highlights: ['دراجة رباعية', 'ركوب الجمال', 'عشاء بدوي'],
        ...common,
      },
    },
    option: {
      code: 'desert-quad',
      name: 'Desert Safari + Quad Bike',
      nameTranslations: {
        de: 'Wüstensafari + Quad',
        ru: 'Сафари + квадроцикл',
        ar: 'سفاري + دراجة رباعية',
      },
      durationMinutes: 300,
      minParticipants: 2,
      maxParticipants: 20,
      sortOrder: 1,
      isActive: true,
    },
    prices: [
      { audience: 'adult', amountMinor: 4500, currency: 'EUR' },
      { audience: 'child', amountMinor: 3000, currency: 'EUR' },
    ],
    slots: [{ startTime: '15:00', endTime: '20:00', capacity: 20, booked: 0, cutoffHours: 4 }],
  },
  {
    slug: 'hurghada-red-sea-resort',
    image:
      'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1200&q=85',
    product: {
      type: 'stay',
      durationMinutes: 0,
      minParticipants: 1,
      maxParticipants: 4,
      instantConfirmation: false,
      freeCancellationHours: 48,
      meetingPoint: 'Hurghada, Red Sea',
      featured: true,
      sortOrder: 10,
    },
    translations: {
      en: {
        title: 'Red Sea Resort — Sea View Suite',
        summary: 'A calm beachfront resort with a private reef and slow mornings.',
        description:
          'Wake up to the Red Sea, step from your suite to the beach, and spend the day between the pool and the house reef. The rate includes breakfast, airport transfer and one guided snorkelling session.',
        highlights: ['Beachfront suite', 'House reef', 'Breakfast included', 'Airport transfer'],
        included: ['Breakfast', 'Airport transfer', 'Snorkelling session', 'Wi-Fi'],
        excluded: ['Diving courses', 'Spa treatments'],
        whatToBring: ['Passport', 'Swimwear', 'Sunscreen'],
      },
      de: {
        title: 'Red Sea Resort — Suite mit Meerblick',
        summary: 'Ein ruhiges Strandresort mit eigenem Riff und langen Morgenstunden.',
        description:
          'Wachen Sie am Roten Meer auf, gehen Sie direkt vom Suite zum Strand und verbringen Sie den Tag zwischen Pool und Hausriff. Frühstück, Flughafentransfer und eine Schnorchelstunde sind inklusive.',
        highlights: ['Suite am Strand', 'Hausriff', 'Frühstück inklusive', 'Flughafentransfer'],
        included: ['Frühstück', 'Flughafentransfer', 'Schnorchelausflug', 'WLAN'],
        excluded: ['Tauchkurse', 'Spa-Behandlungen'],
        whatToBring: ['Reisepass', 'Badekleidung', 'Sonnencreme'],
      },
      ru: {
        title: 'Курорт на Красном море — люкс с видом на море',
        summary: 'Тихий курорт на берегу с домашним рифом и неспешными утрами.',
        description:
          'Просыпайтесь у Красного моря, выходите из номера прямо на пляж и проводите день между бассейном и рифом. Завтрак, трансфер из аэропорта и снорклинг включены.',
        highlights: ['Люкс у пляжа', 'Домашний риф', 'Завтрак включён', 'Трансфер'],
        included: ['Завтрак', 'Трансфер из аэропорта', 'Снорклинг', 'Wi-Fi'],
        excluded: ['Курсы дайвинга', 'Спа-процедуры'],
        whatToBring: ['Паспорт', 'Купальник', 'Солнцезащитный крем'],
      },
      ar: {
        title: 'منتجع البحر الأحمر — جناح بإطلالة على البحر',
        summary: 'منتجع هادئ على الشاطئ مع شعاب مرجانية خاصة وصباحات هادئة.',
        description:
          'استيقظ على البحر الأحمر، واخرج من جناحك إلى الشاطئ مباشرة، واقضِ يومك بين المسبح والشعاب المرجانية. يشمل السعر الإفطار والتحويل من المطار وجلسة سنوركلينج.',
        highlights: ['جناح على الشاطئ', 'شعاب خاصة', 'إفطار مشمول', 'تحويل المطار'],
        included: ['الإفطار', 'تحويل المطار', 'جلسة سنوركلينج', 'واي فاي'],
        excluded: ['دورات الغوص', 'علاجات السبا'],
        whatToBring: ['جواز السفر', 'ملابس السباحة', 'واقي الشمس'],
      },
    },
    option: {
      code: 'sea-view-suite',
      name: 'Sea View Suite',
      nameTranslations: {
        de: 'Suite mit Meerblick',
        ru: 'Люкс с видом на море',
        ar: 'جناح بإطلالة على البحر',
      },
      durationMinutes: 0,
      minParticipants: 1,
      maxParticipants: 4,
      sortOrder: 1,
      isActive: true,
    },
    prices: [{ audience: 'adult', amountMinor: 12000, currency: 'EUR', per: 'night' }],
    slots: [],
  },
  {
    slug: 'hurghada-desert-rose-hotel',
    image:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85',
    product: {
      type: 'stay',
      durationMinutes: 0,
      minParticipants: 1,
      maxParticipants: 3,
      instantConfirmation: false,
      freeCancellationHours: 24,
      meetingPoint: 'Hurghada city centre',
      featured: false,
      sortOrder: 11,
    },
    translations: {
      en: {
        title: 'Desert Rose Hotel — City & Beach',
        summary: 'Friendly four-star base a short walk from the marina and the beach.',
        description:
          'A comfortable four-star hotel in central Hurghada, close to the marina, restaurants and the public beach. Breakfast and Wi-Fi are included, and our team can arrange any day trip for you.',
        highlights: ['Central location', 'Pool', 'Breakfast included', 'Walk to marina'],
        included: ['Breakfast', 'Wi-Fi', 'Pool access'],
        excluded: ['Airport transfer', 'Excursions'],
        whatToBring: ['Passport', 'Swimwear'],
      },
      de: {
        title: 'Desert Rose Hotel — Stadt & Strand',
        summary: 'Freundliches Vier-Sterne-Hotel wenige Minuten von Marina und Strand.',
        description:
          'Ein komfortables Vier-Sterne-Hotel im Zentrum von Hurghada, nahe Marina, Restaurants und öffentlichem Strand. Frühstück und WLAN inklusive, Ausflüge organisieren wir gerne.',
        highlights: ['Zentrale Lage', 'Pool', 'Frühstück inklusive', 'Marina zu Fuß'],
        included: ['Frühstück', 'WLAN', 'Poolnutzung'],
        excluded: ['Flughafentransfer', 'Ausflüge'],
        whatToBring: ['Reisepass', 'Badekleidung'],
      },
      ru: {
        title: 'Отель Desert Rose — город и пляж',
        summary: 'Уютный отель 4* в нескольких минутах от марины и пляжа.',
        description:
          'Комфортный отель 4* в центре Хургады рядом с мариной, ресторанами и городским пляжем. Завтрак и Wi-Fi включены, экскурсии организуем по запросу.',
        highlights: ['Центр города', 'Бассейн', 'Завтрак включён', 'Марина рядом'],
        included: ['Завтрак', 'Wi-Fi', 'Бассейн'],
        excluded: ['Трансфер', 'Экскурсии'],
        whatToBring: ['Паспорт', 'Купальник'],
      },
      ar: {
        title: 'فندق ديزرت روز — المدينة والشاطئ',
        summary: 'فندق أربع نجوم ودود على بعد دقائق من المارينا والشاطئ.',
        description:
          'فندق مريح في وسط الغردقة قريب من المارينا والمطاعم والشاطئ العام. يشمل السعر الإفطار والواي فاي، ويمكننا ترتيب أي رحلة يومية لكم.',
        highlights: ['موقع مركزي', 'مسبح', 'إفطار مشمول', 'قريب من المارينا'],
        included: ['الإفطار', 'واي فاي', 'المسبح'],
        excluded: ['تحويل المطار', 'الرحلات'],
        whatToBring: ['جواز السفر', 'ملابس السباحة'],
      },
    },
    option: {
      code: 'double-room',
      name: 'Double Room',
      nameTranslations: {
        de: 'Doppelzimmer',
        ru: 'Двухместный номер',
        ar: 'غرفة مزدوجة',
      },
      durationMinutes: 0,
      minParticipants: 1,
      maxParticipants: 3,
      sortOrder: 1,
      isActive: true,
    },
    prices: [{ audience: 'adult', amountMinor: 8500, currency: 'EUR', per: 'night' }],
    slots: [],
  },
];
