/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   بيانات المتجر، الكتالوج الأولي، وطبقة الحفظ (LocalStorage)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    PRODUCTS: 'bella_perfumes_products_v6',
    LEGACY_PRODUCTS_V5: 'bella_perfumes_products_v5',
    LEGACY_PRODUCTS_V4: 'bella_perfumes_products_v4',
    LEGACY_PRODUCTS_V3: 'bella_perfumes_products_v3',
    LEGACY_PRODUCTS_V2: 'bella_perfumes_products_v2',
    LEGACY_PRODUCTS: 'bella_perfumes_products_v1',
    SLIDES: 'bella_perfumes_slides_v1',
    ORDERS: 'bella_perfumes_orders_v1',
    CART: 'bella_perfumes_cart_v1',
    ADMIN_SESSION: 'bella_admin_session_v1',
    SETTINGS: 'bella_perfumes_settings_v1'
  };

  const LEGACY_SEED_IDS = [
    'p-georgina-pkg',
    'p-imperial-valley',
    'p-dg-king',
    'p-creed-aventus',
    'p-si-red',
    'p-good-girl',
    'p-212-sexy',
    'p-miss-dior',
    'p-baby-powder',
    'p-misk-alkhitam',
    'p-jadore-dior',
    'p-quizas',
    'p-raghba',
    'p-dior-homme',
    'p-amouage-purpose',
    'p-bella-vip',
    'p-baccarat-540',
    'p-libre-intense',
    'p-sauvage-elixir',
    'p-delina',
    'p-oud-maracuja',
    'p-billie-eilish',
    'p-burberry-her',
    'p-boss-bottled',
    'p-versace-eros',
    'p-gucci-bloom',
    'p-royale-blue',
    'p-acqua-di-gio-black',
    'p-le-male-elixir',
    'p-hudson-valley',
    'p-black-afgano',
    'p-la-luna',
    'p-black-opium'
  ];

  const DEFAULT_SETTINGS = {
    christmasMode: false,
    halloweenMode: false
  };

  const STORE_CONFIG = {
    nameAr: 'بيلا للعطور',
    nameEn: 'BELLA PERFUMES',
    tagline: 'بدائل زيتية فاخرة لعطورك المفضلة، بثبات عالٍ يدوم حتى 48 ساعة.',
    longevityDefault: '48 ساعة',
    deliveryText: 'التوصيل متوفر لجميع محافظات العراق',
    paymentMethod: 'الدفع عند الاستلام',
    instagramHandle: '@bella.perfumes1',
    instagramUrl: 'https://www.instagram.com/bella.perfumes1/',
    adminName: 'المهندس حسام الشبلي',
    logoPath: 'assets/images/logo.png'
  };

  const IRAQ_GOVERNORATES = [
    'بغداد',
    'البصرة',
    'نينوى',
    'أربيل',
    'السليمانية',
    'دهوك',
    'النجف الأشرف',
    'كربلاء المقدسة',
    'بابل',
    'الأنبار',
    'ديالى',
    'ذي قار',
    'واسط',
    'ميسان',
    'المثنى',
    'القادسية (الديوانية)',
    'صلاح الدين',
    'كركوك'
  ];

  const CATEGORIES = [
    { id: 'all', label: 'الكل' },
    { id: 'men', label: 'عطور رجالية' },
    { id: 'women', label: 'عطور نسائية' },
    { id: 'unisex', label: 'للجنسين' },
    { id: 'packages', label: 'البكجات' }
  ];

  const CATEGORY_LABELS = {
    men: 'رجالي',
    women: 'نسائي',
    unisex: 'للجنسين',
    packages: 'بكج فاخر'
  };

  const TRAIT_PRESETS = [
    'هادئ',
    'فواح وقوي',
    'شتوي دافئ',
    'صيفي منعش',
    'رسمي',
    'شرقي',
    'خشبي',
    'زهري',
    'فانيليا ومسك',
    'للإهداء'
  ];

  const DEFAULT_PERFUME_SIZES = [
    { id: '33ml', label: '33 مل', price: 15000 },
    { id: '60ml', label: '60 مل', price: 25000 },
    { id: '100ml', label: '100 مل', price: 40000 }
  ];

  const ORDER_STATUS_META = {
    pending: { label: 'قيد الانتظار', className: 'status-pending' },
    accepted: { label: 'مقبول', className: 'status-accepted' },
    delivered: { label: 'تم التوصيل', className: 'status-delivered' },
    rejected: { label: 'مرفوض', className: 'status-rejected' }
  };

  function cloneSizes(sizes) {
    return (sizes || DEFAULT_PERFUME_SIZES).map(function (s) {
      return { id: String(s.id), label: String(s.label), price: Number(s.price) || 0 };
    });
  }

  const DEFAULT_PRODUCTS = [
    {
      id: 'p-georgina-pkg',
      name: 'بكج جورجينا الفاخر',
      subtitle: 'الصندوق الوردي الفاخر بطبعة النمر (3 عطور بشراشيب حريرية)',
      category: 'packages',
      isPackage: true,
      hasSceneBg: true,
      image: 'assets/images/georgina-package.jpg',
      longevity: '48 ساعة',
      badge: 'عرض خاص',
      originalPrice: 45000,
      traits: ['هادئ', 'زهري', 'للإهداء'],
      description:
        'بكج جورجينا الأصلي الأكثر طلباً للإهداء والاقتناء الشخصي! صندوق وردي فاخر بغطاء مطبوع بطبعة أنيقة يضم 3 زجاجات منحوتة (عنابي غامق، وردي مطفي، وأبيض لؤلؤي) مزيّنة بشراشيب حريرية رقيقة بتركيز زيتي عالٍ وثبات يدوم 48 ساعة.',
      notes: ['صندوق وردي فاخر', '3 عطور مختارة', 'فانيليا ناعمة', 'زهور بيضاء', 'مسك أبيض'],
      sizes: [
        { id: 'pkg-georgina', label: 'بكج كامل (3 عطور في صندوق وردي فاخر)', price: 30000 }
      ]
    },
    {
      id: 'p-good-girl',
      name: 'بديل Good Girl — Carolina Herrera',
      subtitle: 'البديل الزيتي الرسمي • أنوثة وجاذبية لا تُقاوم',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-good-girl.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فواح وقوي', 'شتوي دافئ', 'رسمي'],
      description:
        'جاذبية لا تُقاوم وحضور يخطف الأنظار؛ بديل بيلا الزيتي الفاخر لعطر Good Girl من Carolina Herrera يجمع بين دفء اللوز والقهوة مع نعومة الياسمين ومسك الروم فوق قاعدة غنية بحبوب التونكا والكاكاو والفانيليا.',
      notes: ['لوز وقهوة', 'ياسمين سامباك', 'مسك الروم', 'حبوب التونكا', 'كاكاو وفانيليا'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-212-sexy',
      name: 'بديل 212 Sexy — Carolina Herrera',
      subtitle: 'البديل الزيتي الرسمي • سحر المساء الأنثوي الدافئ',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-212-sexy.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فواح وقوي', 'شتوي دافئ', 'فانيليا ومسك'],
      description:
        'نسخة بيلا الزيتية الفاخرة من عطر 212 Sexy؛ يبدأ بانتعاش الفلفل الوردي والماندرين والبرغموت ويتألق بقلب حلو من غزل البنات والغاردينيا مع قاعدة آسرة من الفانيليا وخشب الصندل والمسك.',
      notes: ['فلفل وردي', 'ماندرين وبرغموت', 'غزل البنات والغاردينيا', 'فانيليا ناعمة', 'خشب الصندل ومسك'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-miss-dior',
      name: 'بديل Miss Dior Eau de Parfum',
      subtitle: 'البديل الزيتي الرسمي • باقة زهرية ناعمة ومشرقة',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-miss-dior.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر طلباً',
      traits: ['هادئ', 'زهري', 'صيفي منعش'],
      description:
        'عطر أنثوي راقٍ يجمع بين نفحات الزهور والفواكه وقاعدة دافئة ناعمة. ينطلق بزنبق الوادي والفاونيا والسوسن مع قلب الورد والمشمش والخوخ، ويستقر على الفانيلا والمسك وحبوب التونكا والبنزوين.',
      notes: ['زنبق الوادي', 'الفاونيا', 'السوسن', 'الورد', 'المشمش والخوخ', 'الفانيلا والمسك', 'حبوب التونكا والبنزوين'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-baby-powder',
      name: 'عطر Baby Powder (بيبي باودر)',
      subtitle: 'نعومة البودرة وإحساس النظافة الذي يدوم',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-baby-powder.jpg',
      longevity: '48 ساعة',
      badge: 'نعومة فائقة',
      traits: ['هادئ', 'فانيليا ومسك', 'صيفي منعش'],
      description:
        'إحساس هادئ بالانتعاش والنظافة الفاخرة في كل رشة؛ مزيج رقيق من بودرة الأطفال الناعمة والمسك الأبيض النقي مع لمسة أزهار القطن والورد الوردي والفانيليا الخفيفة بثبات طويل.',
      notes: ['بودرة الأطفال الناعمة', 'مسك أبيض نقي', 'ورد وردي رقيق', 'أزهار القطن', 'فانيليا خفيفة'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-misk-alkhitam',
      name: 'عطر مسك الختام',
      subtitle: 'مزيج من النقاء والفخامة والدفء',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-misk-alkhitam.jpg',
      longevity: '48 ساعة',
      badge: 'مميز',
      traits: ['هادئ', 'شرقي', 'فانيليا ومسك'],
      description:
        'عطر يترك أثراً لا يُنسى يجمع بين النقاء والفخامة والدفء؛ يتفتح بنفحات البرغموت وزهر البرتقال مع قلب الياسمين والزهور البيضاء وقاعدة راقية من المسك والعنبر والأخشاب.',
      notes: ['البرغموت', 'زهر البرتقال', 'الياسمين', 'الزهور البيضاء', 'المسك', 'العنبر', 'الأخشاب'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-jadore-dior',
      name: "بديل J'adore Dior (جادور ديور)",
      subtitle: 'البديل الزيتي الرسمي • أنوثة تنبض بالفخامة',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-jadore-dior.jpg',
      longevity: '48 ساعة',
      badge: 'فاخر',
      traits: ['هادئ', 'زهري', 'رسمي'],
      description:
        'عطر أنثوي فاخر يجمع بين الزهور البيضاء والفواكه بلمسة ناعمة وجذابة؛ يبدأ بالبرغموت والمندرين والكمثرى ويتألق بالورد والإيلنغ إيلنغ والياسمين على قاعدة من خشب الأرز والمسك والفانيلا.',
      notes: ['البرغموت', 'المندرين', 'الكمثرى', 'الورد', 'الإيلنغ إيلنغ', 'الياسمين', 'خشب الأرز', 'المسك والفانيلا'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-quizas',
      name: 'بديل Quizas (كويزاس)',
      subtitle: 'البديل الزيتي الرسمي • فاكهي زهري مشرق',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-quizas.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['هادئ', 'زهري', 'صيفي منعش'],
      description:
        'عطر أنثوي ناعم وجذاب يمزج بين انتعاش الفواكه وسحر الأزهار بلمسة دافئة ومشرقة؛ يفتتح بفاكهة العاطفة والخوخ والمندرين، قلبه من السوسن والياسمين والفاونيا، وقاعدته من خشب الأرز والمسك والعنبر.',
      notes: ['فاكهة العاطفة', 'الخوخ', 'البرتقال (الماندرين)', 'السوسن', 'الياسمين', 'الفاونيا', 'خشب الأرز', 'المسك والعنبر'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-imperial-valley',
      name: 'بديل Imperial Valley — قصة (إمبريال فالي)',
      subtitle: 'البديل الزيتي الرسمي • حين تلتقي الفخامة بنقاء التفاصيل',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-imperial-valley.jpg',
      longevity: '48 ساعة',
      badge: 'نيش فاخر',
      traits: ['فواح وقوي', 'شرقي', 'رسمي'],
      description:
        'تحفة نيش استثنائية بتركيز زيتي فاخر؛ تمزج إشراقة البرغموت الصقلي والفلفل الوردي مع دفء العنبر الأبيض والعود والجلد والمسك لحضور ملكي مهيب يدوم حتى 48 ساعة.',
      notes: ['برغموت صقلي', 'فلفل وردي', 'دافانا', 'عنبر أبيض', 'عود فاخر', 'جلد ومسك'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-dg-king',
      name: 'بديل D&G The King — Dolce & Gabbana',
      subtitle: 'البديل الزيتي الرسمي • حضور ملكي وانتعاش يلتقي بالقوة',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-dg-king.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فواح وقوي', 'صيفي منعش', 'رسمي'],
      description:
        'مزيج منعش وقوي من الحمضيات والأعشاب مع لمسات خشبية دافئة؛ يفتتح بتوت العرعر والبرغموت والبرتقال الأحمر مع قلب الفلفل الحار وإبرة الراعي والمريمية وقاعدة العنبر ونجيل الهند وخشب الأرز.',
      notes: ['توت العرعر', 'البرغموت', 'البرتقال الأحمر', 'الفلفل الحار', 'إبرة الراعي', 'المريمية', 'العنبر', 'نجيل الهند', 'خشب الأرز'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-creed-aventus',
      name: 'بديل Creed Aventus (كريد أفينتوس)',
      subtitle: 'البديل الزيتي الرسمي • عطر الفخامة والثقة والحضور القوي',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-creed-aventus.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر مبيعاً',
      traits: ['فواح وقوي', 'رسمي', 'خشبي'],
      description:
        'أيقونة العطور الرجالية العالمية بتركيز زيتي عالٍ؛ ينطلق بالأناناس والكشمش الأسود والتفاح الأخضر والبرغموت، ويتألق بخشب البتولا والباتشولي والياسمين والورد فوق قاعدة من المسك وطحلب البلوط والعنبر الرمادي والفانيلا.',
      notes: ['الأناناس', 'الكشمش الأسود', 'التفاح الأخضر', 'البرغموت', 'خشب البتولا', 'الباتشولي', 'الياسمين والورد', 'المسك وطحلب البلوط', 'العنبر الرمادي والفانيلا'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-si-red',
      name: 'بديل Si Passione Red — Giorgio Armani',
      subtitle: 'البديل الزيتي الرسمي • أنوثة جذابة بنفحات الفاكهة والزهور',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-si-red.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فواح وقوي', 'زهري', 'شتوي دافئ'],
      description:
        'عطر أنثوي جذاب ومميز يمزج بين الفاكهة والزهور وقاعدة دافئة وفخمة؛ يبدأ بالفلفل الوردي والكمثرى والكشمش الأسود، مع قلب زهرة الهليوتروب والياسمين والورد، وقاعدة من العنبر وخشب الأرز والفانيلا.',
      notes: ['الفلفل الوردي', 'الكمثرى', 'الكشمش الأسود', 'زهرة الهليوتروب', 'الياسمين', 'الورد', 'العنبر', 'خشب الأرز', 'الفانيلا'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-raghba',
      name: 'عطر رغبة جنسية (البديل الزيتي)',
      subtitle: 'عطر جريء ومثير يزيد من الجاذبية والحضور',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-raghba.jpg',
      longevity: '48 ساعة',
      badge: 'جريء ومثير',
      traits: ['فواح وقوي', 'شرقي', 'شتوي دافئ'],
      description:
        'مزيج دافئ وحسي يجمع بين البرغموت والقرفة والزعفران، مع قلب عميق من العنبر والورد والجلد، ويستقر على قاعدة آسرة من العود والفانيلا والمسك ليمنحك حضوراً قوياً وجاذبية لا تُقاوم.',
      notes: ['البرغموت', 'القرفة', 'الزعفران', 'العنبر', 'الورد', 'الجلد', 'العود', 'الفانيلا والمسك'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-dior-homme',
      name: 'بديل Dior Homme Intense',
      subtitle: 'إصدار المساء الرسمي الفاخر',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-dior-homme.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر مبيعاً',
      traits: ['فواح وقوي', 'شتوي دافئ', 'رسمي'],
      description:
        'تحفة عطرية رجالية آسرة بتركيز زيتي فاخر؛ يفتتح بلمسة لافندر فرنسي راقٍ ويندمج بنعومة مخملية من السوسن التوسكاني مع قاعدة عميقة من المسك وخشب الأرز. مثالي للسهرات والمناسبات الرسمية بثبات استثنائي.',
      notes: ['سوسن توسكاني', 'لافندر فرنسي', 'مسك الأمبريت', 'خشب الأرز', 'نجيل الهند'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-amouage-purpose',
      name: 'بديل Amouage Purpose 50',
      subtitle: 'فخامة النيش الشرقي العميق',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-amouage-purpose.jpg',
      longevity: '48 ساعة',
      badge: 'نيش فاخر',
      traits: ['فواح وقوي', 'شرقي', 'رسمي'],
      description:
        'عطر نيش مهيب يجمع بين صفاء اللبان العماني ودفء الفلفل الوردي مع خشب الصندل الغني ونجيل الهند. يمنحك هالة من الوقار والفخامة الفواحة تدوم طوال اليومين بلمسة زيتية نقية.',
      notes: ['لبان عماني', 'فلفل وردي', 'خشب الصندل', 'نجيل الهند', 'زعفران وعنبر'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-bella-vip',
      name: 'بكج بيلا VIP الملكي',
      subtitle: 'مجموعة النيش الملكية (4 عطور فاخرة)',
      category: 'packages',
      isPackage: true,
      image: 'assets/images/vip-package.jpg',
      longevity: '48 ساعة',
      badge: 'VIP',
      originalPrice: 85000,
      traits: ['فواح وقوي', 'شرقي', 'رسمي', 'للإهداء'],
      description:
        'تجربة بيلا الملكية المتكاملة في صندوق أسود وذهبي فاخر بإغلاق مغناطيسي وختم ذهبي. يضم 4 عطور نيش مختارة بعناية من أرقى الروائح الشرقية والعنبرية والخشبية لتناسب ذوقك الرفيع أو لتكون هدية لا تُنسى.',
      notes: ['صندوق VIP أسود وذهبي', '4 عطور نيش مختارة', 'عود وعنبر', 'تغليف ملكي فاخر'],
      sizes: [
        { id: 'pkg-vip', label: 'بكج VIP الكامل (4 عطور ملكية)', price: 65000 }
      ]
    },
    {
      id: 'p-baccarat-540',
      name: 'بديل Baccarat Rouge 540',
      subtitle: 'توهج الزعفران والعنبر البلوري',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-baccarat-rouge.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر طلباً',
      traits: ['فواح وقوي', 'شرقي', 'رسمي'],
      description:
        'أيقونة العطور العالمية بتركيز زيتي عالٍ يترك أثراً ساحراً أينما ذهبت. يتألق بنفحات الزعفران والياسمين المصري فوق قاعدة بلورية دافئة من العنبر الخشبي وراتنج التنوب.',
      notes: ['زعفران', 'ياسمين مصري', 'عنبر خشبي', 'راتنج التنوب', 'خشب الأرز'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-libre-intense',
      name: 'بديل YSL Libre Intense',
      subtitle: 'أنوثة جريئة بدفء الفانيليا',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-libre-intense.jpg',
      longevity: '48 ساعة',
      badge: '',
      traits: ['شتوي دافئ', 'فواح وقوي', 'رسمي'],
      description:
        'توقيع أنثوي فاخر يمزج بين نقاء اللافندر الفرنسي وإشراقة زهر البرتقال مع عمق فانيليا مدغشقر وحبوب التونكا. عطر مسائي أنيق يمنحك ثقة وحضوراً لا يُقاوم.',
      notes: ['الخزامى', 'الماندرين', 'الكشمش الأسود', 'زهر البرتقال', 'الياسمين', 'زهر اللافندر الصغير', 'الفانيلا', 'العنبر', 'خشب الأرز'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-sauvage-elixir',
      name: 'بديل Dior Sauvage Elixir',
      subtitle: 'قوة التوابل الفاخرة والأخشاب',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-sauvage-elixir.jpg',
      longevity: '48 ساعة',
      badge: '',
      traits: ['فواح وقوي', 'شتوي دافئ', 'شرقي'],
      description:
        'إصدار رجالي مكثف وفواح بجاذبية غامضة؛ تنطلق فيه توابل القرفة والهيل وجوزة الطيب لتحتضن قلباً نقياً من اللافندر وقاعدة فخمة من العرقسوس وخشب الصندل.',
      notes: ['قرفة وهيل', 'جوزة الطيب', 'لافندر نقي', 'عرق السوس', 'خشب الصندل'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-delina',
      name: 'بديل Parfums de Marly Delina',
      subtitle: 'عبق الورد التركي الملكي',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-delina.jpg',
      longevity: '48 ساعة',
      badge: '',
      traits: ['هادئ', 'صيفي منعش', 'زهري'],
      description:
        'رقة مخملية تشع بالأنوثة والجمال، تبدأ بانتعاش الليتشي والراوند وتزهر بباقة غنية من الورد التركي والفاونيا، تستقر على سحابة ناعمة من الفانيليا والمسك الأبيض.',
      notes: ['ليتشي وراوند', 'ورد تركي', 'فاونيا', 'فانيليا ناعمة', 'مسك أبيض'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-oud-maracuja',
      name: 'بديل Oud Maracuja (عود ماراكوجا)',
      subtitle: 'لقاء الفاكهة الاستوائية بالعود الفاخر',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-oud-maracuja.jpg',
      longevity: '48 ساعة',
      badge: 'إصدار نيش',
      traits: ['فواح وقوي', 'شرقي', 'خشبي'],
      description:
        'تناقض آسر وغير تقليدي بين إشراقة الباشن فروت المنعشة وفخامة العود والزعفران والجلد الناعم مع لمسة بخورية دافئة تفرض حضورها في كل مكان.',
      notes: ['باشن فروت', 'زعفران', 'عود فاخر', 'جلد ناعم', 'بخور وباتشولي'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-billie-eilish',
      name: 'بديل Billie Eilish (بيلي آيليش)',
      subtitle: 'البديل الزيتي الرسمي • دفء الفانيليا والكراميل',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-billie-eilish.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فانيليا ومسك', 'شتوي دافئ', 'فواح وقوي'],
      description:
        'عطر أنثوي فريد يمزج بين حلاوة الكراميل ودفء الفانيليا مع لمسات التوت البري والكاكاو والمسك؛ يستقر على قاعدة خشبية جذابة من الباتشولي والعنبر وخشب الصندل.',
      notes: ['التوت البري', 'الفانيليا', 'المسك', 'الكاكاو', 'الكراميل', 'البنفسج', 'الباتشولي', 'العنبر وخشب الصندل'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-burberry-her',
      name: 'بديل Burberry Her Eau de Parfum (بربري هير)',
      subtitle: 'البديل الزيتي الرسمي • فواكه حمراء وزهور ناعمة',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-burberry-her.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['هادئ', 'زهري', 'فانيليا ومسك'],
      description:
        'عطر أنثوي عصري يأسر الحواس بمزيج شهي من الفراولة والتوت والكرز في المقدمة، وقلب زهري ناعم من الياسمين والفاونيا، فوق قاعدة دافئة من الفانيليا والمسك والعنبر وخشب الصندل.',
      notes: ['الفراولة والتوت', 'التوت الأسود والكرز', 'الياسمين', 'الفاونيا', 'الفانيليا', 'المسك والعنبر', 'خشب الصندل'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-boss-bottled',
      name: 'بديل Boss Bottled — Hugo Boss (بوس بوتلد)',
      subtitle: 'البديل الزيتي الرسمي • أناقة ودفء رجالي كلاسيكي',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-boss-bottled.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['رسمي', 'خشبي', 'شتوي دافئ'],
      description:
        'عطر يجمع بين الأناقة والدفء والفخامة بتركيبة متوازنة؛ ينطلق بالتفاح الأخضر والحمضيات، ويتألق بقلب القرفة وإبرة الراعي والزهور، فوق قاعدة غنية من خشب الصندل والتونكا والفانيليا.',
      notes: ['التفاح الأخضر', 'القرفة', 'إبرة الراعي', 'خشب الصندل', 'حبوب التونكا', 'الفانيليا والأخشاب'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-versace-eros',
      name: 'بديل Versace Eros (فرزاتشي إيروس)',
      subtitle: 'البديل الزيتي الرسمي • انتعاش وثقة وجاذبية قوية',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-versace-eros.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['فواح وقوي', 'صيفي منعش', 'فانيليا ومسك'],
      description:
        'إصدار رجالي جريء ومنعش يبدأ بنفحات النعناع والتفاح الأخضر والليمون، ويحتضن قلباً دافئاً من حبوب التونكا والفانيليا وإبرة الراعي، ليستقر على قاعدة ساحرة من الفانيليا والعنبر والأخشاب.',
      notes: ['النعناع', 'التفاح الأخضر والليمون', 'إبرة الراعي', 'حبوب التونكا', 'الفانيليا', 'العنبر والأخشاب'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-gucci-bloom',
      name: 'بديل Gucci Bloom (غوتشي بلوم)',
      subtitle: 'البديل الزيتي الرسمي • عبير الأنوثة والزهور البيضاء',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-gucci-bloom.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['هادئ', 'زهري', 'صيفي منعش'],
      description:
        'عبير الأنوثة وجمال الزهور في زجاجة واحدة؛ يفتتح بنفحات الياسمين الهندي المشرقة، ويتفتح قلبه بمسك الروم النقي فوق قاعدة هادئة ومخملية من المسك الناعم.',
      notes: ['الياسمين الهندي', 'مسك الروم', 'المسك الناعم'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-royale-blue',
      name: 'بديل Royale Blue — Rasasi (رويال بلو)',
      subtitle: 'البديل الزيتي الرسمي • فخامة الحضور والأناقة الرجالية',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-royale-blue.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['صيفي منعش', 'رسمي', 'هادئ'],
      description:
        'فخامة الحضور وأناقة التفاصيل في عطر واحد؛ رائحة رجالية مميزة تجمع بين الانتعاش والجاذبية لترافقك بأناقة وثبات طويل في مختلف الأوقات والمناسبات.',
      notes: ['انتعاش بحري وحمضيات', 'نفحات زهرية خفيفة', 'خشب الصندل', 'مسك وعنبر ناعم'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-acqua-di-gio-black',
      name: 'بديل Acqua di Giò Black — Giorgio Armani (أكوا دي جيو بلاك)',
      subtitle: 'البديل الزيتي الرسمي • جاذبية بحرية راقية ومنعشة',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-acqua-di-gio-black.jpg',
      longevity: '48 ساعة',
      badge: 'جديد',
      traits: ['صيفي منعش', 'رسمي', 'فواح وقوي'],
      description:
        'عطر يجمع بين الفخامة والجاذبية بلمسة رجالية أنيقة تترك انطباعاً لا يُنسى؛ يمزج انتعاش البرغموت البحري والحمضيات مع قلب عطري وأخشاب دافئة وعنبر راقٍ.',
      notes: ['انتعاش بحري وليمون', 'برغموت', 'أعشاب عطرية', 'أخشاب دافئة', 'عنبر وباتشولي'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-le-male-elixir',
      name: 'بديل Jean Paul Gaultier Le Male Elixir (لو مال إلكسير)',
      subtitle: 'البديل الزيتي الرسمي • عسل وتبغ وفانيليا بثبات عالٍ',
      category: 'men',
      isPackage: false,
      image: 'assets/images/perfume-le-male-elixir.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر طلباً',
      traits: ['فواح وقوي', 'شتوي دافئ', 'شرقي'],
      description:
        'عطر آسر بفوحان قوي وثبات يدوم حتى 48 ساعة؛ يفتتح بانتعاش اللافندر والنعناع، ثم يذوب في قلب دافئ من الفانيليا والبنزوين على قاعدة غنية من العسل وحبوب التونكا والتبغ.',
      notes: ['لافندر ونعناع', 'فانيليا', 'بنزوين', 'عسل فاخر', 'حبوب التونكا', 'تبغ دافئ'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-hudson-valley',
      name: 'بديل Hudson Valley — قصة (هدسون فالي)',
      subtitle: 'البديل الزيتي الرسمي • حين تجتمع الفخامة مع التميّز',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-hudson-valley.jpg',
      longevity: '48 ساعة',
      badge: 'نيش فاخر',
      traits: ['فواح وقوي', 'صيفي منعش', 'رسمي'],
      description:
        'حين تجتمع الفخامة مع التميّز تكون النتيجة عطراً استثنائياً؛ يفتتح بالحمضيات والجريب فروت والنعناع، ويتألق بقلب الزنجبيل واللافندر والفلفل فوق قاعدة راقية من الأخشاب والعنبر.',
      notes: ['الحمضيات والجريب فروت', 'النعناع', 'الزنجبيل', 'اللافندر', 'الفلفل', 'الأخشاب والعنبر'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-black-afgano',
      name: 'بديل Black Afgano — Nasomatto (بلاك أفغانو)',
      subtitle: 'البديل الزيتي الرسمي • غموض لا يُنسى وحضور يفرض نفسه',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-black-afgano.jpg',
      longevity: '48 ساعة',
      badge: 'إصدار نيش',
      traits: ['فواح وقوي', 'شرقي', 'خشبي'],
      description:
        'غموض لا يُنسى وحضور يفرض نفسه لعشاق العطور المختلفة والجريئة؛ مزيج داكن فاخر من الروائح البخورية والقهوة والتبغ والأخشاب والعود بثبات استثنائي طويل الأمد.',
      notes: ['بخور فاخر', 'قهوة وتبغ', 'أخشاب داكنة', 'عود عميق', 'عنبر ومسك'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-la-luna',
      name: 'بديل La Luna — قصة (لا لونا)',
      subtitle: 'البديل الزيتي الرسمي • فخامة التفاصيل وسحر التميّز',
      category: 'unisex',
      isPackage: false,
      image: 'assets/images/perfume-la-luna.jpg',
      longevity: '48 ساعة',
      badge: 'نيش فاخر',
      traits: ['شرقي', 'شتوي دافئ', 'فواح وقوي'],
      description:
        'فخامة التفاصيل وسحر التميّز؛ عطر يحوّل حضورك إلى حكاية لا تُنسى بتركيبة شرقية مخملية غنية تمتزج فيها الأخشاب الراقية مع العنبر والزهور الدافئة بثبات يدوم 48 ساعة.',
      notes: ['نفحات شرقية دافئة', 'زهور فاخرة', 'أخشاب ثمينة', 'عنبر ومسك'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    },
    {
      id: 'p-black-opium',
      name: 'بديل Black Opium — Yves Saint Laurent (بلاك أوبيوم)',
      subtitle: 'البديل الزيتي الرسمي • القهوة والفانيليا بجاذبية لا تُقاوم',
      category: 'women',
      isPackage: false,
      image: 'assets/images/perfume-black-opium.jpg',
      longevity: '48 ساعة',
      badge: 'الأكثر طلباً',
      traits: ['فواح وقوي', 'شتوي دافئ', 'فانيليا ومسك'],
      description:
        'جاذبية لا تُقاوم وأنوثة تترك أثراً لا يُنسى؛ مزيج دافئ وساحر من القهوة والفانيليا مع لمسات زهرية ناعمة لعطر يجمع بين الغموض والفخامة في السهرات والأجواء الباردة.',
      notes: ['القهوة الداكنة', 'الفانيليا', 'زهور بيضاء ناعمة', 'خشب الأرز والباتشولي'],
      sizes: cloneSizes(DEFAULT_PERFUME_SIZES)
    }
  ];

  const INSTAGRAM_POSTS = [
    {
      id: 'ig-1',
      productId: 'p-georgina-pkg',
      image: 'assets/images/georgina-package.jpg',
      caption: 'بكج جورجينا الأصلي — 3 عطور في صندوق وردي بسعر 30,000 د.ع',
      likes: '2.6K',
      tag: 'الأكثر طلباً'
    },
    {
      id: 'ig-2',
      productId: 'p-good-girl',
      image: 'assets/images/perfume-good-girl.jpg',
      caption: 'بديل Good Girl — أنوثة وجاذبية لا تُقاوم',
      likes: '1.9K',
      tag: 'جديد'
    },
    {
      id: 'ig-3',
      productId: 'p-miss-dior',
      image: 'assets/images/perfume-miss-dior.jpg',
      caption: 'بديل Miss Dior — باقة زهرية ناعمة بثبات 48 ساعة',
      likes: '2.1K',
      tag: 'الأكثر طلباً'
    },
    {
      id: 'ig-4',
      productId: 'p-baby-powder',
      image: 'assets/images/perfume-baby-powder.jpg',
      caption: 'Baby Powder — نعومة البودرة وإحساس النظافة الذي يدوم',
      likes: '1.5K',
      tag: 'نعومة فائقة'
    },
    {
      id: 'ig-5',
      productId: 'p-misk-alkhitam',
      image: 'assets/images/perfume-misk-alkhitam.jpg',
      caption: 'مسك الختام — مزيج من النقاء والفخامة والدفء',
      likes: '2.3K',
      tag: 'مميز'
    },
    {
      id: 'ig-6',
      productId: 'p-quizas',
      image: 'assets/images/perfume-quizas.jpg',
      caption: 'بديل Quizas — فاكهي زهري مشرق وجذاب',
      likes: '1.7K',
      tag: 'نسائي'
    }
  ];

  const DEFAULT_SLIDES = [
    {
      id: 'slide-welcome',
      layout: 'full',
      theme: 'default',
      christmasOnly: false,
      isPhotoFrame: false,
      badge: 'ثبات يدوم 48 ساعة • توصيل لجميع محافظات العراق',
      title: 'بيلا للعطور',
      titleGold: 'فخامة البدائل الزيتية العالمية',
      description:
        'اكتشف تشكيلة مختارة من أرقى البدائل الزيتية لعطورك المفضلة بتركيز عالٍ، فوحان آسر، وثبات استثنائي يدوم حتى 48 ساعة.',
      metaLine: '33 مل — 15,000 د.ع • 60 مل — 25,000 د.ع • 100 مل — 40,000 د.ع',
      priceNow: '',
      priceOld: '',
      priceSave: '',
      image: 'assets/images/hero-bella.jpg',
      ctaLabel: 'تسوق الآن',
      actionType: 'filter',
      actionTarget: 'all',
      secondaryLabel: 'استكشف البكجات',
      secondaryTarget: 'packages'
    },
    {
      id: 'slide-december-xmas',
      layout: 'split',
      theme: 'xmas',
      christmasOnly: true,
      isPhotoFrame: true,
      badge: '❄ عرض شهر 12 — شتاء ديسمبر صار أفخم ويا BELLA',
      title: 'عرض شهر 12 للكريسماس',
      titleGold: 'قطعتين بـ 35,000 د.ع فقط',
      description:
        'لأن الأجواء أجمل بعطرك — عطر شتوي بإحساس أرقى: عبوة 50 مل بسعر 20,000 د.ع بدلاً من 25,000 د.ع، أو قطعتين بسعر 35,000 د.ع فقط!',
      metaLine: '',
      priceNow: '35,000 د.ع',
      priceOld: '50,000 د.ع',
      priceSave: '50 مل بـ 20,000 د.ع',
      image: 'assets/images/offer-december.jpg',
      ctaLabel: 'اطلب عرض شهر 12 الآن',
      actionType: 'directOffer',
      offerTitle: 'عرض شهر 12 للكريسماس (قطعتين 50 مل)',
      offerPrice: 35000,
      actionTarget: '',
      secondaryLabel: 'تصفح العطور',
      secondaryTarget: 'all'
    },
    {
      id: 'slide-georgina',
      layout: 'split',
      theme: 'rose',
      christmasOnly: false,
      isPhotoFrame: true,
      badge: 'الأكثر طلباً للإهداء • عرض خاص',
      title: 'بكج جورجينا الفاخر',
      titleGold: '3 عطور في صندوق وردي ملكي',
      description:
        'صندوق وردي فاخر يضم 3 عطور زيتية مختارة بعناية تجمع بين الرقة الزهرية والدفء الأنثوي بثبات يدوم 48 ساعة — مثالي لهدية تخطف الأنظار.',
      metaLine: '',
      priceNow: '30,000 د.ع',
      priceOld: '45,000 د.ع',
      priceSave: 'وفر 15,000 د.ع',
      image: 'assets/images/georgina-package.jpg',
      ctaLabel: 'اطلب بكج جورجينا الآن',
      actionType: 'product',
      actionTarget: 'p-georgina-pkg',
      secondaryLabel: 'شاهد على إنستغرام',
      secondaryUrl: 'https://www.instagram.com/bella.perfumes1/'
    },
    {
      id: 'slide-vip',
      layout: 'split',
      theme: 'vip',
      christmasOnly: false,
      isPhotoFrame: false,
      badge: 'عروض موسمية حصرية • إصدار VIP',
      title: 'بكج بيلا VIP الملكي',
      titleGold: '4 عطور نيش بتغليف فاخر',
      description:
        'مجموعتنا الملكية الأرقى داخل صندوق أسود وذهبي فاخر بإغلاق مغناطيسي وختم ذهبي. عطور شرقية وعنبرية مختارة لأصحاب الذوق الرفيع.',
      metaLine: '',
      priceNow: '65,000 د.ع',
      priceOld: '85,000 د.ع',
      priceSave: 'خصم موسمي',
      image: 'assets/images/vip-package.jpg',
      ctaLabel: 'اطلب بكج VIP الآن',
      actionType: 'product',
      actionTarget: 'p-bella-vip',
      secondaryLabel: 'جميع البكجات',
      secondaryTarget: 'packages'
    }
  ];

  const DEFAULT_ORDERS = [];

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadProducts() {
    const stored = safeReadJSON(STORAGE_KEYS.PRODUCTS, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      const seeded = deepClone(DEFAULT_PRODUCTS);
      // Migrate any custom admin-added items created under legacy v2 / v1 storage
      const seen = {};
      const customItems = [];
      [STORAGE_KEYS.LEGACY_PRODUCTS_V5, STORAGE_KEYS.LEGACY_PRODUCTS_V4, STORAGE_KEYS.LEGACY_PRODUCTS_V3, STORAGE_KEYS.LEGACY_PRODUCTS_V2, STORAGE_KEYS.LEGACY_PRODUCTS].forEach(function (k) {
        const legacy = safeReadJSON(k, null);
        if (Array.isArray(legacy) && legacy.length > 0) {
          legacy.forEach(function (item) {
            if (item && item.id && LEGACY_SEED_IDS.indexOf(item.id) === -1 && !seen[item.id]) {
              seen[item.id] = true;
              customItems.push(item);
            }
          });
        }
      });
      if (customItems.length > 0) {
        seeded.unshift.apply(seeded, customItems);
      }
      safeWriteJSON(STORAGE_KEYS.PRODUCTS, seeded);
      return seeded;
    }
    return stored;
  }

  function saveProducts(list) {
    return safeWriteJSON(STORAGE_KEYS.PRODUCTS, list);
  }

  function resetProducts() {
    const seeded = deepClone(DEFAULT_PRODUCTS);
    safeWriteJSON(STORAGE_KEYS.PRODUCTS, seeded);
    return seeded;
  }

  function loadSlides() {
    const stored = safeReadJSON(STORAGE_KEYS.SLIDES, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      const seeded = deepClone(DEFAULT_SLIDES);
      safeWriteJSON(STORAGE_KEYS.SLIDES, seeded);
      return seeded;
    }
    return stored;
  }

  function saveSlides(list) {
    return safeWriteJSON(STORAGE_KEYS.SLIDES, list);
  }

  function resetSlides() {
    const seeded = deepClone(DEFAULT_SLIDES);
    safeWriteJSON(STORAGE_KEYS.SLIDES, seeded);
    return seeded;
  }

  function loadOrders() {
    const stored = safeReadJSON(STORAGE_KEYS.ORDERS, null);
    if (!Array.isArray(stored)) {
      const seeded = deepClone(DEFAULT_ORDERS);
      safeWriteJSON(STORAGE_KEYS.ORDERS, seeded);
      return seeded;
    }
    return stored;
  }

  function saveOrders(list) {
    return safeWriteJSON(STORAGE_KEYS.ORDERS, list);
  }

  function loadCart() {
    const stored = safeReadJSON(STORAGE_KEYS.CART, []);
    return Array.isArray(stored) ? stored : [];
  }

  function saveCart(list) {
    return safeWriteJSON(STORAGE_KEYS.CART, list);
  }

  function loadSettings() {
    const stored = safeReadJSON(STORAGE_KEYS.SETTINGS, null);
    if (!stored || typeof stored !== 'object') {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
    const hw = typeof stored.halloweenMode === 'boolean' ? stored.halloweenMode : DEFAULT_SETTINGS.halloweenMode;
    let xmas = typeof stored.christmasMode === 'boolean' ? stored.christmasMode : DEFAULT_SETTINGS.christmasMode;
    if (hw && xmas) xmas = false;
    return Object.assign({}, DEFAULT_SETTINGS, {
      christmasMode: xmas,
      halloweenMode: hw
    });
  }

  function saveSettings(settings) {
    const merged = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    return safeWriteJSON(STORAGE_KEYS.SETTINGS, {
      christmasMode: Boolean(merged.christmasMode),
      halloweenMode: Boolean(merged.halloweenMode)
    });
  }

  function isAdminAuthenticated() {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === '1';
    } catch (e) {
      return false;
    }
  }

  function setAdminAuthenticated(flag) {
    try {
      if (flag) {
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, '1');
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      }
    } catch (e) {
      // Ignore storage access restriction
    }
  }

  function formatIQD(amount) {
    const n = Number(amount) || 0;
    return n.toLocaleString('en-US') + ' د.ع';
  }

  function formatDateAr(isoString) {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('ar-IQ', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return String(isoString || '');
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeImageUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return 'assets/images/perfume-dior-homme.jpg';
    if (/^(https?:|data:image\/|assets\/|\.\/)/i.test(trimmed)) {
      return trimmed;
    }
    return 'assets/images/perfume-dior-homme.jpg';
  }

  function compressImageFile(file, maxDim, quality) {
    const limit = maxDim || 800;
    const q = quality || 0.82;
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('الرجاء اختيار ملف صورة صالح'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('تعذر قراءة الصورة'));
      };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () {
          reject(new Error('تعذر معالجة الصورة'));
        };
        img.onload = function () {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > limit || h > limit) {
            const ratio = Math.min(limit / w, limit / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#050505';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          try {
            const dataUrl = canvas.toDataURL('image/jpeg', q);
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function generateOrderId() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const stamp = String(Date.now()).slice(-4);
    return 'BP-' + new Date().getFullYear() + '-' + stamp + rand.toString().slice(0, 2);
  }

  window.BellaData = {
    STORAGE_KEYS: STORAGE_KEYS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    STORE_CONFIG: STORE_CONFIG,
    IRAQ_GOVERNORATES: IRAQ_GOVERNORATES,
    CATEGORIES: CATEGORIES,
    CATEGORY_LABELS: CATEGORY_LABELS,
    TRAIT_PRESETS: TRAIT_PRESETS,
    DEFAULT_PERFUME_SIZES: DEFAULT_PERFUME_SIZES,
    ORDER_STATUS_META: ORDER_STATUS_META,
    DEFAULT_PRODUCTS: DEFAULT_PRODUCTS,
    DEFAULT_SLIDES: DEFAULT_SLIDES,
    INSTAGRAM_POSTS: INSTAGRAM_POSTS,
    DEFAULT_ORDERS: DEFAULT_ORDERS,
    loadProducts: loadProducts,
    saveProducts: saveProducts,
    resetProducts: resetProducts,
    loadSlides: loadSlides,
    saveSlides: saveSlides,
    resetSlides: resetSlides,
    loadOrders: loadOrders,
    saveOrders: saveOrders,
    loadCart: loadCart,
    saveCart: saveCart,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    isAdminAuthenticated: isAdminAuthenticated,
    setAdminAuthenticated: setAdminAuthenticated,
    formatIQD: formatIQD,
    formatDateAr: formatDateAr,
    escapeHtml: escapeHtml,
    sanitizeImageUrl: sanitizeImageUrl,
    compressImageFile: compressImageFile,
    generateOrderId: generateOrderId
  };
})();
