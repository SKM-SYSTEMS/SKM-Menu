/* Sample data for the demo build: two businesses, one café and one restaurant. */
window.SKM_SEED = {
  version: 1,
  superAdmin: { username: "admin", password: "admin1234" },
  businesses: [
    {
      id: "b-cafe-alnour",
      slug: "cafe-alnour",
      name: "كافيه النور",
      tagline: "قهوة مختصة وحلويات بيتي",
      phone: "01001234567",
      whatsapp: "201001234567",
      address: "٢٦ شارع حسن فخري، الزهراء، القاهرة",
      currency: "ج.م",
      logo: "",
      colors: { primary: "#0f766e", accent: "#f59e0b" },
      hours: { open: "08:00", close: "23:30" },
      status: "active",
      subscription: { plan: "trial", starts_at: "2026-12-01", expires_at: "2026-12-15" },
      users: [{ username: "owner", password: "1234", role: "owner" }],
      categories: [
        { id: "c1", name: "مشروبات ساخنة", sort: 1, visible: true },
        { id: "c2", name: "مشروبات باردة", sort: 2, visible: true },
        { id: "c3", name: "حلويات", sort: 3, visible: true },
        { id: "c4", name: "ساندوتشات", sort: 4, visible: true }
      ],
      items: [
        { id: "i1", category_id: "c1", name: "شاي بالنعناع", description: "شاي مصري طازج مع نعناع بلدي", price: 20, sizes: [{ label: "كوب", price: 20 }], image: "assets/img/tea.jpg", available: true, featured: true, sort: 1 },
        { id: "i2", category_id: "c2", name: "عصير برتقال فريش", description: "برتقال طازج معصور في الطلب، بدون سكر مضاف", price: 35, sizes: [{ label: "كوب", price: 35 }, { label: "كبير", price: 45 }], image: "assets/img/juice.jpg", available: true, featured: false, sort: 1 },
        { id: "i3", category_id: "c2", name: "عصير مانجو", description: "مانجو هندي طبيعي", price: 40, sizes: [{ label: "كوب", price: 40 }, { label: "كبير", price: 55 }], image: "assets/img/mango.jpg", available: true, featured: false, sort: 2 },
        { id: "i4", category_id: "c3", name: "كنافة بالقشطة", description: "كنافة بلدي بالقشطة والمكسرات", price: 60, sizes: [{ label: "طبق", price: 60 }], image: "assets/img/kunafa.jpg", available: true, featured: true, sort: 1 },
        { id: "i5", category_id: "c3", name: "تشيز كيك", description: "قطعة تشيز كيك بصوص الشوكولاتة", price: 45, sizes: [{ label: "قطعة", price: 45 }], image: "assets/img/cake.jpg", available: true, featured: false, sort: 2 },
        { id: "i6", category_id: "c4", name: "برجر لحم", description: "لحم بلدي مشوي مع جبنة شيدر وصوص خاص", price: 85, sizes: [{ label: "سنجل", price: 85 }, { label: "دوبل", price: 120 }], image: "assets/img/burger.jpg", available: true, featured: true, sort: 1 },
        { id: "i7", category_id: "c4", name: "بطاطس مقلية", description: "بطاطس كرسبي مع توابل الكافيه", price: 30, sizes: [{ label: "وسط", price: 30 }, { label: "كبير", price: 40 }], image: "assets/img/fries.jpg", available: false, featured: false, sort: 2 }
      ]
    },
    {
      id: "b-koshary",
      slug: "koshary-elnour",
      name: "كشري النور",
      tagline: "كشري بلدي على أصوله",
      phone: "01112223334",
      whatsapp: "201112223334",
      address: "١٢ شارع الجيش، العتبة، القاهرة",
      currency: "ج.م",
      logo: "",
      colors: { primary: "#b45309", accent: "#dc2626" },
      hours: { open: "10:00", close: "02:00" },
      status: "active",
      subscription: { plan: "trial", starts_at: "2026-12-05", expires_at: "2026-12-19" },
      users: [{ username: "owner", password: "1234", role: "owner" }],
      categories: [
        { id: "k1", name: "الأطباق الرئيسية", sort: 1, visible: true },
        { id: "k2", name: "المشويات", sort: 2, visible: true },
        { id: "k3", name: "المقبلات", sort: 3, visible: true }
      ],
      items: [
        { id: "j1", category_id: "k1", name: "كشري وسط", description: "أرز ومكرونة وعدس وحمص وصلصة وشطة", price: 35, sizes: [{ label: "وسط", price: 35 }, { label: "كبير", price: 45 }], image: "assets/img/koshary.jpg", available: true, featured: true, sort: 1 },
        { id: "j2", category_id: "k1", name: "أرز بالخلطة", description: "أرز بالشعرية مع مكسرات", price: 30, sizes: [{ label: "طبق", price: 30 }], image: "assets/img/rice.jpg", available: true, featured: false, sort: 2 },
        { id: "j3", category_id: "k2", name: "فراخ مشوية", description: "ربع فرخة مشوية على الفحم", price: 90, sizes: [{ label: "ربع", price: 90 }, { label: "نصف", price: 160 }], image: "assets/img/chicken.jpg", available: true, featured: true, sort: 1 },
        { id: "j4", category_id: "k2", name: "مشاوي مشكلة", description: "كباب وكفتة وفراخ مشوية مع أرز", price: 220, sizes: [{ label: "فرد", price: 220 }], image: "assets/img/mixgrill.jpg", available: true, featured: true, sort: 2 },
        { id: "j5", category_id: "k3", name: "سلطة سيزر", description: "خس وفراخ مشوية وصوص سيزر", price: 55, sizes: [{ label: "طبق", price: 55 }], image: "assets/img/salad.jpg", available: true, featured: false, sort: 1 },
        { id: "j6", category_id: "k3", name: "بيتزا مارجريتا", description: "عجينة إيطالية وصوص طماطم وموتزاريلا", price: 75, sizes: [{ label: "وسط", price: 75 }, { label: "كبير", price: 110 }], image: "assets/img/pizza.jpg", available: true, featured: false, sort: 2 }
      ]
    }
  ]
};
