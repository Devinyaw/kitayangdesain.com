/* ============================================================
   CONTENT — semua teks situs dalam 2 bahasa (id / en)
   Edit file ini, lalu jalankan:  node tools/build.mjs
   (Netlify juga menjalankan build otomatis setiap deploy.)
============================================================ */

export const SITE = {
  url: 'https://kitayangdesain.com',
  name: 'Kitayangdesain',
  legalName: 'Kita Yang Desain',
  email: 'hello@kitayangdesain.com',
  emailProject: 'project@kitayangdesain.com',
  emailPersonal: 'devinyaw@kitayangdesain.com',
  phone: '+6285156460209',
  phoneDisplay: '+62 851 5646 0209',
  whatsapp: 'https://wa.me/6285156460209',
  locality: 'Tajur Halang',
  region: 'Kabupaten Bogor, Jawa Barat',
  regionSchema: 'Jawa Barat',
  country: 'ID',
  founder: 'Devin Agastya Royadi',
  founderPhoto: '/assets/img/profile/profile-devin.webp',
  ogImage: '/assets/img/portofolio/homepage/Nevval-logo.webp',
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/kitayangdesain', handle: '@kitayangdesain' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/kitayangdesain' },
    { name: 'Behance', url: 'https://www.behance.net/kitayangdesain' },
  ],
};

/* URL tiap halaman (relatif terhadap / atau /en/) */
export const ROUTES = {
  home: '',
  portfolio: 'portfolio.html',
  profile: 'about.html',
  founder: 'founder.html',
  venture: 'venture.html',
  blog: 'blog.html',
  collab: 'collab.html',
};

/* Urutan menu navigasi */
export const NAV = ['portfolio', { group: 'about', items: ['profile', 'founder'] }, 'venture', 'blog', 'collab'];

/* Nama klien untuk marquee beranda */
export const CLIENTS = [
  'Nevalda Collection', 'Zaafer Indonesia', 'Nevval', 'Bolu Amor', 'Porsche',
  'MD Pictures', 'Kinsuroi', 'SHKYN', 'Greebel', 'Sheynas', 'Keibi',
];

/* Label kategori portofolio (key = field "category" di data/portfolio.json) */
export const WORK_CATEGORIES = {
  id: { all: 'Semua', branding: 'Branding & Identitas', digital: 'Desain Digital', print: 'Kemasan & Cetak', spatial: 'Spatial Branding', motion: 'Motion & Event', other: 'Lainnya' },
  en: { all: 'All', branding: 'Branding & Identity', digital: 'Digital Design', print: 'Packaging & Print', spatial: 'Spatial Branding', motion: 'Motion & Event', other: 'Other' },
};
export const WORK_FILTERS = {
  id: { all: 'Semua', branding: 'Branding', digital: 'Digital', print: 'Kemasan', spatial: 'Spatial', motion: 'Motion', other: 'Lainnya' },
  en: { all: 'All', branding: 'Branding', digital: 'Digital', print: 'Packaging', spatial: 'Spatial', motion: 'Motion', other: 'Other' },
};

/* Terjemahan label kategori blog (categoryLabel dari admin → EN) */
export const BLOG_CATEGORY_EN = {
  'Desain': 'Design',
  'Industri': 'Industry',
  'Bisnis Kreatif': 'Creative Business',
  'Tipografi': 'Typography',
  'Kemasan': 'Packaging',
};

const shared = {
  serviceNames: ['Brand Identity', 'UI/UX Design', 'Packaging & Print', 'Web Development', 'Motion & Video', 'Spatial Branding'],
};

export const T = {
  /* =========================================================
     BAHASA INDONESIA
  ========================================================= */
  id: {
    locale: 'id_ID',
    langName: 'Bahasa Indonesia',
    switchTo: 'Baca dalam Bahasa Indonesia',
    langLabel: 'Pilih bahasa',
    skip: 'Langsung ke konten',
    mainNav: 'Navigasi utama',
    menuOpen: 'Buka menu',
    menuClose: 'Tutup menu',
    toTop: 'Kembali ke atas',
    close: 'Tutup',
    cta: 'Mulai Proyek',
    nav: { home: 'Beranda', portfolio: 'Portofolio', about: 'Tentang', profile: 'Studio', founder: 'Founder', venture: 'Venture', blog: 'Blog', collab: 'Kerjasama' },

    footer: {
      about: 'Studio kreatif di Bogor yang percaya bahwa desain yang baik adalah desain yang jujur: pada brand, pada audiens, dan pada dirinya sendiri.',
      studio: 'Studio',
      services: 'Layanan',
      contact: 'Kontak',
      follow: 'Ikuti kami',
      rights: 'Hak cipta dilindungi.',
      made: 'Dibuat dengan cermat di Bogor.',
      serviceLinks: ['Brand Identity', 'UI/UX Design', 'Desain Kemasan', 'Web Design', 'Motion & Video'],
    },

    home: {
      title: 'Kitayangdesain | Studio Branding & Desain di Bogor',
      description: 'Studio kreatif di Bogor untuk brand identity, desain kemasan, UI/UX, dan website. Kami merancang identitas visual yang jujur, rapi, dan berkesan.',
      eyebrow: 'Studio Kreatif · Bogor',
      heading: 'Desain yang <em>bercerita.</em>',
      lead: 'Kami merancang identitas visual, kemasan, dan pengalaman digital yang meninggalkan kesan mendalam, dari konsep hingga eksekusi.',
      primary: 'Lihat Karya',
      secondary: 'Mulai Proyek',
      statsLabel: 'Kitayangdesain dalam angka',
      stats: [
        { n: 73, suffix: '+', label: 'Proyek selesai' },
        { n: 7, suffix: '+', label: 'Tahun pengalaman' },
        { n: 52, suffix: '+', label: 'Klien puas' },
        { n: 18, suffix: '', label: 'Venture aktif' },
      ],
      work: {
        eyebrow: 'Karya Pilihan',
        heading: 'Portofolio <em>kami</em>',
        lead: 'Setiap proyek adalah kolaborasi yang bermakna, dari konsep hingga eksekusi yang penuh integritas.',
        all: 'Lihat semua karya',
      },
      services: {
        eyebrow: 'Layanan',
        heading: 'Apa yang <em>kami kerjakan</em>',
        items: [
          'Logo, sistem visual, brand guidelines, dan seluruh elemen identitas yang membuat brand Anda mudah dikenali dan sulit dilupakan.',
          'Antarmuka yang intuitif dan berpusat pada pengguna untuk website, aplikasi mobile, dan platform digital.',
          'Kemasan produk dan materi cetak yang menonjol di rak, dari konsep hingga file siap produksi.',
          'Website yang cepat, modern, dan mudah dikelola, dibangun di atas fondasi desain yang kuat.',
          'Animasi logo, motion graphic, dan konten video yang menghidupkan cerita brand Anda.',
          'Desain ruang retail, pameran, dan wayfinding yang menghadirkan pengalaman fisik yang konsisten.',
        ],
      },
      process: {
        eyebrow: 'Cara Kerja',
        heading: 'Proses <em>kami</em>',
        steps: [
          ['Discovery', 'Memahami bisnis, audiens, dan tujuan Anda lewat riset dan diskusi yang mendalam.'],
          ['Strategi', 'Merumuskan arah visual dan pesan brand yang tepat sasaran sebelum satu garis pun digambar.'],
          ['Desain', 'Mengeksekusi konsep dengan presisi. Setiap detail dipertimbangkan dengan saksama.'],
          ['Revisi', 'Menyempurnakan karya bersama Anda melalui iterasi yang terstruktur dan transparan.'],
          ['Delivery', 'File final yang lengkap, rapi, dan siap digunakan di semua platform.'],
        ],
      },
      clientsLabel: 'Brand yang pernah bekerja bersama kami',
      blog: { eyebrow: 'Jurnal', heading: 'Tulisan <em>terbaru</em>', all: 'Semua artikel' },
      cta: {
        eyebrow: 'Siap berkolaborasi?',
        heading: 'Mari wujudkan <em>ide Anda.</em>',
        lead: 'Setiap brand besar dimulai dari satu percakapan. Ceritakan visi Anda kepada kami.',
        primary: 'Mulai Proyek Sekarang',
      },
    },

    portfolio: {
      title: 'Portofolio Branding & Desain Kemasan | Kitayangdesain',
      description: 'Karya terpilih Kitayangdesain: brand identity, desain kemasan, UI/UX, website, dan spatial branding untuk brand di Indonesia.',
      eyebrow: 'Portofolio',
      heading: 'Karya <em>kami.</em>',
      lead: 'Pilihan proyek branding, kemasan, dan desain digital yang kami kerjakan bersama klien.',
      countLabel: 'karya ditampilkan',
      filterLabel: 'Saring berdasarkan kategori',
      listHeading: 'Semua karya',
      empty: 'Belum ada karya dalam kategori ini.',
      gallery: 'Galeri',
      galleryItem: 'Foto galeri',
      about: 'Tentang proyek',
      result: 'Hasil',
      client: 'Klien',
      prev: 'Sebelumnya',
      next: 'Berikutnya',
      enlarge: 'Perbesar gambar',
      sites: {
        eyebrow: 'Website',
        heading: 'Website yang <em>kami bangun.</em>',
        lead: 'Situs yang kami rancang dan kembangkan dari nol, mulai dari struktur konten, desain antarmuka, hingga kode yang siap dipakai.',
        visit: 'Kunjungi situs',
        newTab: '(membuka tab baru)',
        jump: 'Lihat website',
      },
    },

    profile: {
      title: 'Tentang Kitayangdesain | Studio Kreatif & Founder',
      description: 'Kenali Kitayangdesain, studio kreatif independen di Bogor sejak 2020, dan pendirinya, Devin Agastya Royadi: prinsip, layanan, perjalanan, dan pencapaian kami.',
      studio: {
        eyebrow: 'Tentang Kami',
        heading: 'Studio kreatif <em>dari Bogor.</em>',
        lead: 'Kitayangdesain adalah studio kreatif independen yang membantu brand lokal dan regional tampil jujur, rapi, dan mudah diingat.',
        jumpFounder: 'Kenali founder',
        teaserEyebrow: 'Di Balik Studio',
        teaserLink: 'Baca profil lengkap',
        storyEyebrow: 'Cerita Studio',
        storyHeading: 'Berawal dari <em>satu meja kerja.</em>',
        story: [
          'Kitayangdesain didirikan oleh Devin Agastya Royadi pada 2020 di Tajur Halang, Kabupaten Bogor, sebagai studio kreatif independen untuk brand lokal dan regional.',
          'Sejak itu kami mengerjakan identitas visual, kemasan, desain digital, website, motion, hingga spatial branding, dan tumbuh menjadi ekosistem kreatif dengan beberapa venture di bidang edukasi, e-commerce, dan event.',
          'Pegangan kami tetap sama sejak hari pertama: desain yang baik adalah desain yang jujur.',
        ],
        facts: [['2020', 'Tahun berdiri'], ['Bogor', 'Basis studio'], ['Indonesia & Asia Tenggara', 'Jangkauan klien']],
        valuesEyebrow: 'Prinsip',
        valuesHeading: 'Yang kami <em>pegang</em>',
        values: [
          ['Jujur pada brand', 'Kami menggali karakter asli sebuah brand, bukan menempelkan tren yang tidak cocok dengannya.'],
          ['Jujur pada audiens', 'Setiap keputusan visual harus mudah dipahami dan bermanfaat bagi orang yang melihatnya.'],
          ['Jujur pada karya', 'Detail dikerjakan dengan cermat dan file diserahkan rapi, siap dipakai di semua platform.'],
        ],
        servicesEyebrow: 'Layanan',
        servicesHeading: 'Apa yang <em>kami kerjakan</em>',
      },
      founderTitle: 'Devin Agastya Royadi | Founder & Creative Director Kitayangdesain',
      founderDescription: 'Profil Devin Agastya Royadi, desainer multidisiplin dan pendiri Kitayangdesain dengan lebih dari 7 tahun pengalaman di brand identity, kemasan, dan desain digital.',
      eyebrow: 'Founder',
      heading: 'Devin <em>Agastya Royadi</em>',
      photoAlt: 'Potret Devin Agastya Royadi, pendiri Kitayangdesain',
      badges: ['Creative Director', 'Brand Strategist', 'Visual Designer'],
      bio: [
        'Desainer multidisiplin dengan lebih dari 7 tahun pengalaman membangun identitas visual dan narasi brand untuk perusahaan-perusahaan pilihan di Indonesia dan Asia Tenggara.',
        'Saya percaya desain yang baik bukan hanya soal estetika, melainkan alat komunikasi paling jujur antara brand dan manusianya. Setiap kurva, warna, dan spasi adalah keputusan yang disengaja.',
      ],
      skillsHeading: 'Keahlian',
      skills: [['Brand Identity', 95], ['Tipografi', 92], ['UI/UX Design', 88], ['Digital Marketing', 86], ['Web Development', 80], ['Motion Design', 78]],
      contact: 'Hubungi Saya',
      journey: { eyebrow: 'Perjalanan', heading: 'Pengalaman & <em>pendidikan</em>' },
      timeline: [
        ['2025 – Kini', 'Chief Operations Officer', 'Bisbox Packing', 'Mengelola operasional usaha kemasan dan branding untuk UMKM Indonesia.'],
        ['2024 – Kini', 'Chief Marketing Officer', 'Nevval Group Indonesia', 'Merancang strategi pemasaran dan implementasinya untuk brand-brand di bawah naungan Nevval Group Indonesia.'],
        ['2020 – Kini', 'Founder & Creative Director', 'Kitayangdesain, Bogor', 'Mendirikan studio kreatif independen yang melayani brand lokal dan regional dalam proyek branding, digital, dan spatial.'],
        ['2021 – 2024', 'Multimedia', 'Yayasan Dharma Bhakti SMKS Tonjong', 'Lulus dengan predikat Siswa Terbaik. Tugas akhir tentang identitas visual budaya Sunda dalam desain dan video promosi.'],
      ],
      awardsBlock: { eyebrow: 'Penghargaan', heading: 'Pencapaian' },
      awards: [
        ['10 Sinopsis Terbaik Nasional', 'Maarif Institute'],
        ['ASEAN Creative Award', 'ASEAN Design Week 2022'],
        ['Rising Studio', 'Design Week Indonesia 2021'],
        ['Juara 2 Desain Kemasan', 'Pentawards 2023'],
      ],
    },

    venture: {
      title: 'Venture Kami | Ekosistem Kreatif Kitayangdesain',
      description: 'Selain studio desain, Kitayangdesain mengelola beberapa venture di bidang edukasi desain, e-commerce, aplikasi, ruang kreatif, dan event.',
      eyebrow: 'Ekosistem Kami',
      heading: 'Our <em>Venture</em>',
      lead: 'Selain studio desain, kami mengelola beberapa venture yang lahir dari keyakinan bahwa desain adalah penggerak bisnis.',
      countLabel: 'venture',
      viewLabel: 'Tampilan',
      viewGrid: 'Grid',
      viewList: 'List',
      items: [
        { name: 'DesainID Academy', color: '#B08F52', tags: ['Edukasi', 'Online Learning', 'Komunitas'], desc: 'Platform pendidikan desain online yang berfokus pada konteks lokal Indonesia. Menawarkan kursus branding, UI/UX, tipografi, dan bisnis kreatif untuk desainer dari semua level.', meta: '12K+ pelajar · 45 kursus' },
        { name: 'KYD Store', color: '#3D2B1F', tags: ['E-commerce', 'Print on Demand', 'Aset Digital'], desc: 'Toko online produk desain berkualitas: template brand kit, preset foto, font lokal, dan merchandise eksklusif, dengan filosofi “desain yang bisa diakses semua kalangan”.', meta: '500+ produk · 8K+ pelanggan' },
        { name: 'Kreatif.app', color: '#2D4A6E', tags: ['SaaS', 'Design Tools', 'Startup'], desc: 'Aplikasi manajemen proyek desain untuk freelancer dan studio kreatif Indonesia. Workflow, invoice, dan komunikasi klien dalam satu platform yang elegan.', meta: 'Beta · 2.000+ pengguna' },
        { name: 'Ruang Kreatif', color: '#8B5E3C', tags: ['Coworking', 'Event Space', 'Community Hub'], desc: 'Ruang kolaboratif di Kemang, Jakarta Selatan yang memadukan coworking space, galeri kecil, dan kafe, sekaligus rumah bagi komunitas desainer dan pelaku kreatif.', meta: 'Kemang, Jakarta · Buka setiap hari' },
        { name: 'KYD Events', color: '#2D1B4E', tags: ['Event Organizer', 'Konferensi', 'Workshop'], desc: 'Penyelenggara acara kreatif seperti “Desain Masa Depan” serta rangkaian workshop intensif bulanan di beberapa kota besar.', meta: '3 event/tahun · 5K+ peserta' },
      ],
    },

    blog: {
      title: 'Blog | Wawasan Desain, Branding & Bisnis Kreatif | Kitayangdesain',
      description: 'Artikel dari Kitayangdesain tentang branding, tipografi, desain kemasan, UI/UX, dan bisnis kreatif di Indonesia.',
      eyebrow: 'Blog',
      heading: 'Wawasan seputar <em>desain & brand</em>',
      lead: 'Berbagi perspektif tentang desain, brand, dan kreativitas dari balik meja studio.',
      more: 'Artikel lainnya',
      empty: 'Belum ada artikel.',
      inOtherLang: '',
      back: 'Kembali ke Blog',
      related: { eyebrow: 'Baca Juga', heading: 'Artikel terkait' },
      authorRole: 'Founder & Creative Director',
      writtenBy: 'Ditulis oleh',
      breadcrumb: 'Jejak navigasi',
    },

    collab: {
      title: 'Kerjasama & Kontak | Mulai Proyek Desain | Kitayangdesain',
      description: 'Hubungi Kitayangdesain untuk proyek brand identity, desain kemasan, UI/UX, website, dan motion. Kami merespons dalam 1×24 jam kerja.',
      eyebrow: 'Mulai Bersama',
      heading: 'Mari <em>berkolaborasi</em>',
      lead: 'Kami terbuka untuk berbagai bentuk kerja sama, dari proyek desain skala kecil hingga kemitraan strategis jangka panjang.',
      formHeading: 'Ceritakan proyek Anda',
      required: 'wajib',
      fields: {
        name: ['Nama lengkap', 'Nama Anda'],
        email: ['Email', 'email@perusahaan.com'],
        company: ['Perusahaan', 'Nama perusahaan'],
        whatsapp: ['No. WhatsApp', '+62 812 xxxx xxxx'],
        service: ['Jenis layanan', 'Pilih layanan…'],
        message: ['Ceritakan proyek Anda', 'Deskripsikan bisnis Anda, tujuan proyek, timeline, dan hal lain yang perlu kami ketahui…'],
      },
      serviceOptions: [...shared.serviceNames, 'Konsultasi Brand', 'Kemitraan Strategis'],
      submit: 'Kirim Pesan',
      note: 'Kami biasanya merespons dalam 1×24 jam kerja.',
      opening: 'Membuka aplikasi email Anda…',
      mail: { subject: 'Proyek Baru', name: 'Nama', email: 'Email', company: 'Perusahaan', whatsapp: 'WhatsApp', service: 'Layanan', message: 'Pesan' },
      infoHeading: 'Atau temui <em>kami langsung</em>',
      info: {
        studio: 'Studio',
        email: 'Email',
        whatsapp: 'WhatsApp',
        hours: 'Senin–Jumat, 09.00–18.00 WIB',
        social: 'Media sosial',
      },
    },

    notFound: {
      title: 'Halaman tidak ditemukan | Kitayangdesain',
      heading: 'Halaman tidak ditemukan',
      lead: 'Sepertinya halaman yang Anda cari sedang dalam proses desain ulang.',
      home: 'Kembali ke Beranda',
    },
  },

  /* =========================================================
     ENGLISH
  ========================================================= */
  en: {
    locale: 'en_US',
    langName: 'English',
    switchTo: 'Read in English',
    langLabel: 'Choose language',
    skip: 'Skip to content',
    mainNav: 'Main navigation',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    toTop: 'Back to top',
    close: 'Close',
    cta: 'Start a Project',
    nav: { home: 'Home', portfolio: 'Work', about: 'About', profile: 'Studio', founder: 'Founder', venture: 'Ventures', blog: 'Journal', collab: 'Contact' },

    footer: {
      about: 'A creative studio in Bogor, Indonesia, that believes good design is honest design: to the brand, to its audience, and to itself.',
      studio: 'Studio',
      services: 'Services',
      contact: 'Contact',
      follow: 'Follow us',
      rights: 'All rights reserved.',
      made: 'Carefully made in Bogor, Indonesia.',
      serviceLinks: ['Brand Identity', 'UI/UX Design', 'Packaging Design', 'Web Design', 'Motion & Video'],
    },

    home: {
      title: 'Kitayangdesain | Branding & Design Studio in Bogor, Indonesia',
      description: 'A creative studio in Bogor, Indonesia, crafting brand identities, packaging, UI/UX and websites that are honest, considered and memorable.',
      eyebrow: 'Creative Studio · Bogor, Indonesia',
      heading: 'Design that <em>tells a story.</em>',
      lead: 'We craft visual identities, packaging and digital experiences that leave a lasting impression, from first concept to final execution.',
      primary: 'View Our Work',
      secondary: 'Start a Project',
      statsLabel: 'Kitayangdesain in numbers',
      stats: [
        { n: 73, suffix: '+', label: 'Projects delivered' },
        { n: 7, suffix: '+', label: 'Years of experience' },
        { n: 52, suffix: '+', label: 'Happy clients' },
        { n: 18, suffix: '', label: 'Active ventures' },
      ],
      work: {
        eyebrow: 'Selected Work',
        heading: 'Our <em>portfolio</em>',
        lead: 'Every project is a meaningful collaboration, from concept to an execution built on integrity.',
        all: 'View all work',
      },
      services: {
        eyebrow: 'Services',
        heading: 'What <em>we do</em>',
        items: [
          'Logos, visual systems, brand guidelines and every identity element that makes your brand easy to recognise and hard to forget.',
          'Intuitive, user-centred interfaces for websites, mobile apps and digital platforms.',
          'Product packaging and print collateral that stands out on the shelf, from concept to press-ready files.',
          'Fast, modern, easy-to-manage websites built on a strong design foundation.',
          'Logo animation, motion graphics and video content that bring your brand story to life.',
          'Retail, exhibition and wayfinding design that creates a consistent physical experience.',
        ],
      },
      process: {
        eyebrow: 'How We Work',
        heading: 'Our <em>process</em>',
        steps: [
          ['Discovery', 'Understanding your business, audience and goals through research and in-depth conversations.'],
          ['Strategy', 'Defining the visual direction and brand message before a single line is drawn.'],
          ['Design', 'Executing the concept with precision, with every detail carefully considered.'],
          ['Refinement', 'Polishing the work together through structured, transparent iterations.'],
          ['Delivery', 'Complete, well-organised final files, ready to use on every platform.'],
        ],
      },
      clientsLabel: 'Brands we have worked with',
      blog: { eyebrow: 'Journal', heading: 'Latest <em>writing</em>', all: 'All articles' },
      cta: {
        eyebrow: 'Ready to collaborate?',
        heading: 'Let’s bring <em>your idea to life.</em>',
        lead: 'Every great brand starts with a single conversation. Tell us about your vision.',
        primary: 'Start a Project',
      },
    },

    portfolio: {
      title: 'Branding & Packaging Design Portfolio | Kitayangdesain',
      description: 'Selected work by Kitayangdesain: brand identity, packaging design, UI/UX, websites and spatial branding for brands in Indonesia.',
      eyebrow: 'Portfolio',
      heading: 'Our <em>work.</em>',
      lead: 'A selection of branding, packaging and digital design projects created together with our clients.',
      countLabel: 'projects shown',
      filterLabel: 'Filter by category',
      listHeading: 'All work',
      empty: 'No projects in this category yet.',
      gallery: 'Gallery',
      galleryItem: 'Gallery photo',
      about: 'About the project',
      result: 'Outcome',
      client: 'Client',
      prev: 'Previous',
      next: 'Next',
      enlarge: 'Enlarge image',
      sites: {
        eyebrow: 'Websites',
        heading: 'Websites <em>we built.</em>',
        lead: 'Sites we designed and developed from scratch: content structure, interface design and production-ready code.',
        visit: 'Visit site',
        newTab: '(opens in a new tab)',
        jump: 'See websites',
      },
    },

    profile: {
      title: 'About Kitayangdesain | Creative Studio & Founder',
      description: 'Get to know Kitayangdesain, an independent creative studio in Bogor since 2020, and its founder, Devin Agastya Royadi: our principles, services, journey and achievements.',
      studio: {
        eyebrow: 'About Us',
        heading: 'A creative studio <em>from Bogor.</em>',
        lead: 'Kitayangdesain is an independent creative studio helping local and regional brands look honest, refined and memorable.',
        jumpFounder: 'Meet the founder',
        teaserEyebrow: 'Behind the Studio',
        teaserLink: 'Read the full profile',
        storyEyebrow: 'Our Story',
        storyHeading: 'It started at <em>a single desk.</em>',
        story: [
          'Kitayangdesain was founded by Devin Agastya Royadi in 2020 in Tajur Halang, Bogor Regency, as an independent creative studio for local and regional brands.',
          'Since then we have worked on visual identities, packaging, digital design, websites, motion and spatial branding, and grown into a creative ecosystem with ventures in education, e-commerce and events.',
          'Our principle has stayed the same since day one: good design is honest design.',
        ],
        facts: [['2020', 'Founded'], ['Bogor', 'Home base'], ['Indonesia & SE Asia', 'Client reach']],
        valuesEyebrow: 'Principles',
        valuesHeading: 'What we <em>stand for</em>',
        values: [
          ['Honest to the brand', 'We dig into a brand’s real character instead of applying trends that do not fit it.'],
          ['Honest to the audience', 'Every visual decision has to be clear and useful to the people who see it.'],
          ['Honest to the work', 'Details are handled with care and files are delivered clean, ready for every platform.'],
        ],
        servicesEyebrow: 'Services',
        servicesHeading: 'What <em>we do</em>',
      },
      founderTitle: 'Devin Agastya Royadi | Founder & Creative Director, Kitayangdesain',
      founderDescription: 'Meet Devin Agastya Royadi, multidisciplinary designer and founder of Kitayangdesain, with 7+ years of experience in brand identity, packaging and digital design.',
      eyebrow: 'Founder',
      heading: 'Devin <em>Agastya Royadi</em>',
      photoAlt: 'Portrait of Devin Agastya Royadi, founder of Kitayangdesain',
      badges: ['Creative Director', 'Brand Strategist', 'Visual Designer'],
      bio: [
        'A multidisciplinary designer with more than seven years of experience building visual identities and brand narratives for selected companies across Indonesia and Southeast Asia.',
        'I believe good design is not just about aesthetics. It is the most honest way a brand can speak to its people. Every curve, every colour, every space is a deliberate decision.',
      ],
      skillsHeading: 'Expertise',
      skills: [['Brand Identity', 95], ['Typography', 92], ['UI/UX Design', 88], ['Digital Marketing', 86], ['Web Development', 80], ['Motion Design', 78]],
      contact: 'Get in Touch',
      journey: { eyebrow: 'Journey', heading: 'Experience & <em>education</em>' },
      timeline: [
        ['2025 – Present', 'Chief Operations Officer', 'Bisbox Packing', 'Running operations for a packaging and branding business serving Indonesian SMEs.'],
        ['2024 – Present', 'Chief Marketing Officer', 'Nevval Group Indonesia', 'Leading marketing strategy and execution for the brands under Nevval Group Indonesia.'],
        ['2020 – Present', 'Founder & Creative Director', 'Kitayangdesain, Bogor', 'Founded an independent creative studio serving local and regional brands across branding, digital and spatial projects.'],
        ['2021 – 2024', 'Multimedia', 'Yayasan Dharma Bhakti SMKS Tonjong', 'Graduated as Best Student, with a final project on Sundanese cultural identity in design and promotional video.'],
      ],
      awardsBlock: { eyebrow: 'Recognition', heading: 'Achievements' },
      awards: [
        ['Top 10 National Synopsis', 'Maarif Institute'],
        ['ASEAN Creative Award', 'ASEAN Design Week 2022'],
        ['Rising Studio', 'Design Week Indonesia 2021'],
        ['2nd Place, Packaging Design', 'Pentawards 2023'],
      ],
    },

    venture: {
      title: 'Our Ventures | The Kitayangdesain Creative Ecosystem',
      description: 'Beyond the design studio, Kitayangdesain runs ventures in design education, e-commerce, software, creative spaces and events.',
      eyebrow: 'Our Ecosystem',
      heading: 'Our <em>Ventures</em>',
      lead: 'Beyond the studio, we run several ventures born from the belief that design drives business.',
      countLabel: 'ventures',
      viewLabel: 'View',
      viewGrid: 'Grid',
      viewList: 'List',
      items: [
        { name: 'DesainID Academy', color: '#B08F52', tags: ['Education', 'Online Learning', 'Community'], desc: 'An online design school focused on the Indonesian context, offering courses in branding, UI/UX, typography and creative business for designers of every level.', meta: '12K+ students · 45 courses' },
        { name: 'KYD Store', color: '#3D2B1F', tags: ['E-commerce', 'Print on Demand', 'Digital Assets'], desc: 'An online shop for quality design products (brand-kit templates, photo presets, local typefaces and exclusive merchandise), built on the idea that good design should be accessible to everyone.', meta: '500+ products · 8K+ customers' },
        { name: 'Kreatif.app', color: '#2D4A6E', tags: ['SaaS', 'Design Tools', 'Startup'], desc: 'Project management for Indonesian freelancers and creative studios: workflow, invoicing and client communication in one elegant platform.', meta: 'Beta · 2,000+ users' },
        { name: 'Ruang Kreatif', color: '#8B5E3C', tags: ['Coworking', 'Event Space', 'Community Hub'], desc: 'A collaborative space in Kemang, South Jakarta, combining coworking, a small gallery and a café, and home to a community of designers and creatives.', meta: 'Kemang, Jakarta · Open daily' },
        { name: 'KYD Events', color: '#2D1B4E', tags: ['Event Organiser', 'Conference', 'Workshop'], desc: 'Organiser of creative events such as “Desain Masa Depan” and a series of intensive monthly workshops in major Indonesian cities.', meta: '3 events/year · 5K+ attendees' },
      ],
    },

    blog: {
      title: 'Journal | Insights on Design, Branding & Creative Business | Kitayangdesain',
      description: 'Articles from Kitayangdesain on branding, typography, packaging design, UI/UX and running a creative business in Indonesia.',
      eyebrow: 'Journal',
      heading: 'Notes on <em>design & brand</em>',
      lead: 'Perspectives on design, branding and creativity from behind the studio desk.',
      more: 'More articles',
      empty: 'No articles yet.',
      inOtherLang: 'In Indonesian',
      back: 'Back to Journal',
      related: { eyebrow: 'Read Next', heading: 'Related articles' },
      authorRole: 'Founder & Creative Director',
      writtenBy: 'Written by',
      breadcrumb: 'Breadcrumb',
    },

    collab: {
      title: 'Work With Us | Start a Design Project | Kitayangdesain',
      description: 'Contact Kitayangdesain for brand identity, packaging design, UI/UX, website and motion projects. We usually reply within one business day.',
      eyebrow: 'Work Together',
      heading: 'Let’s <em>collaborate</em>',
      lead: 'We are open to every kind of collaboration, from small design projects to long-term strategic partnerships.',
      formHeading: 'Tell us about your project',
      required: 'required',
      fields: {
        name: ['Full name', 'Your name'],
        email: ['Email', 'you@company.com'],
        company: ['Company', 'Company name'],
        whatsapp: ['WhatsApp number', '+62 812 xxxx xxxx'],
        service: ['Service', 'Choose a service…'],
        message: ['About your project', 'Tell us about your business, project goals, timeline and anything else we should know…'],
      },
      serviceOptions: [...shared.serviceNames, 'Brand Consultation', 'Strategic Partnership'],
      submit: 'Send Message',
      note: 'We usually reply within one business day.',
      opening: 'Opening your email app…',
      mail: { subject: 'New Project', name: 'Name', email: 'Email', company: 'Company', whatsapp: 'WhatsApp', service: 'Service', message: 'Message' },
      infoHeading: 'Or reach <em>us directly</em>',
      info: {
        studio: 'Studio',
        email: 'Email',
        whatsapp: 'WhatsApp',
        hours: 'Mon–Fri, 09:00–18:00 WIB (UTC+7)',
        social: 'Social media',
      },
    },

    notFound: {
      title: 'Page not found | Kitayangdesain',
      heading: 'Page not found',
      lead: 'The page you are looking for seems to be in the middle of a redesign.',
      home: 'Back to Home',
    },
  },
};
