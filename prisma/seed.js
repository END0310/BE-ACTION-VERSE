require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const CATEGORIES = [
  {
    name: 'Mecha',
    slug: 'mecha',
    image_url: 'https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Anime',
    slug: 'anime',
    image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Heroes',
    slug: 'heroes',
    image_url: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Kaiju',
    slug: 'kaiju',
    image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&q=80',
  },
];

const PRODUCTS = [
  // ==================== ANIME (4 Produk) ====================
  {
    categorySlug: 'anime',
    sku: 'AV-ANM-001',
    name: 'Phainon Honkai Star Rail Eternal Edition Statue',
    slug: 'phainon-honkai-star-rail-eternal-edition-statue',
    description:
      'Figur 3D printing resin 8K ultra-detail skala 1/7 karakter Phainon dengan efek kristal energi translucent dan jubah berlapis cat metalik hand-painted. Dicetak menggunakan high-toughness photopolymer resin dengan presisi permukaan 22 mikron.',
    base_price: 1250000,
    rating: 5.0,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1250000, stock: 18 },
      { name: 'Deluxe', price: 1750000, stock: 10 },
    ],
  },
  {
    categorySlug: 'anime',
    sku: 'AV-ANM-002',
    name: 'Ronin Kenshin Crimson Moon Diorama 1/8',
    slug: 'ronin-kenshin-crimson-moon-diorama-1-8',
    description:
      'Statue samurai anime edisi eksklusif hasil 3D printing SLA resolusi tinggi, dilengkapi base diorama jembatan kayu Jepang dan efek tebasan pedang clear resin. Finishing matte-satin tahan UV.',
    base_price: 780000,
    rating: 4.9,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 780000, stock: 14 },
      { name: 'Deluxe', price: 1150000, stock: 8 },
    ],
  },
  {
    categorySlug: 'anime',
    sku: 'AV-ANM-003',
    name: 'Aether Valkyrie Celeste Winged Figure',
    slug: 'aether-valkyrie-celeste-winged-figure',
    description:
      'Figur karakter anime bertema Valkyrie dengan bentang sayap modular 28 cm yang diproduksi menggunakan kombinasi engineering resin anti-melengkung dan teknik shading airbrush gradasi pastel.',
    base_price: 920000,
    rating: 4.8,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 920000, stock: 2 },
      { name: 'Deluxe', price: 1320000, stock: 1 }, // Low stock total = 3
    ],
  },
  {
    categorySlug: 'anime',
    sku: 'AV-ANM-004',
    name: 'Cyber Kitsune Miko Chibi Collector Figure',
    slug: 'cyber-kitsune-miko-chibi-collector-figure',
    description:
      'Action figure stylized chibi Cyber Kitsune setinggi 15 cm dengan telinga rubah magnetik yang dapat dilepas-pasang serta aksen neon cyberpunk hasil hand-detailing.',
    base_price: 350000,
    rating: 4.8,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1558679908-541bcf1249ff?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 350000, stock: 22 },
      { name: 'Deluxe', price: 520000, stock: 13 }, // High stock total = 35
    ],
  },

  // ==================== MECHA (4 Produk) ====================
  {
    categorySlug: 'mecha',
    sku: 'AV-MCH-001',
    name: 'Vanguard Striker RX-09 Articulated Mecha',
    slug: 'vanguard-striker-rx-09-articulated-mecha',
    description:
      'Unit mecha tempur skala 1/100 dengan 32 titik artikulasi presisi menggunakan ABS-like tough resin. Dilengkapi twin plasma rifle, energy shield, dan panel lining weathering realistis.',
    base_price: 1450000,
    rating: 5.0,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1450000, stock: 12 },
      { name: 'Deluxe', price: 2100000, stock: 6 },
    ],
  },
  {
    categorySlug: 'mecha',
    sku: 'AV-MCH-002',
    name: 'Chronos Paladin Heavy Frame Mech',
    slug: 'chronos-paladin-heavy-frame-mech',
    description:
      'Mecha lapis baja berat setinggi 26 cm dengan meriam bahu ganda dan detail mekanikal hidrolik ekspos. Edisi Deluxe menyertakan hangar bay display stand dengan LED slot.',
    base_price: 1650000,
    rating: 4.9,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1650000, stock: 1 },
      { name: 'Deluxe', price: 2350000, stock: 1 }, // Low stock total = 2
    ],
  },
  {
    categorySlug: 'mecha',
    sku: 'AV-MCH-003',
    name: 'Zero-G Recon Drone & Pilot Exosuit',
    slug: 'zero-g-recon-drone-pilot-exosuit',
    description:
      'Set figur exosuit taktis skala 1/12 lengkap dengan unit drone pengintai otonom. Dicetak dengan resin presisi industri yang menonjolkan tekstur serat karbon dan kabel mikro.',
    base_price: 680000,
    rating: 4.7,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1535378917042-10a22c95931a?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 680000, stock: 15 },
      { name: 'Deluxe', price: 950000, stock: 9 },
    ],
  },
  {
    categorySlug: 'mecha',
    sku: 'AV-MCH-004',
    name: 'Aegis Nemesis Prototype Custom Unit',
    slug: 'aegis-nemesis-prototype-custom-unit',
    description:
      'Edisi terbatas mecha prototipe warna obsidian black & crimson gold. Batch cetak pertama telah terjual habis dan sedang dalam proses kalibrasi cetakan batch berikutnya.',
    base_price: 1850000,
    rating: 5.0,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1546776310-eef45dd6d63c?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1850000, stock: 0 },
      { name: 'Deluxe', price: 2450000, stock: 0 }, // Out of Stock = 0
    ],
  },

  // ==================== HEROES (3 Produk) ====================
  {
    categorySlug: 'heroes',
    sku: 'AV-HRS-001',
    name: 'Apex Guardian Crimson Knight 1/6 Statue',
    slug: 'apex-guardian-crimson-knight-1-6-statue',
    description:
      'Statue pahlawan super bergaya ksatria modern skala 1/6 (tinggi 32 cm) di atas reruntuhan gargoyle kota metropolitan. Menggunakan cat automotive-grade metallic red dan jubah tekstur kain mikro.',
    base_price: 1350000,
    rating: 4.9,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1608889476561-6242cfdbf622?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1350000, stock: 10 },
      { name: 'Deluxe', price: 1890000, stock: 7 },
    ],
  },
  {
    categorySlug: 'heroes',
    sku: 'AV-HRS-002',
    name: 'Shadow Vigilante Nocturne Bust & Full Figure',
    slug: 'shadow-vigilante-nocturne-figure',
    description:
      'Action figure pahlawan malam dengan armor kevlar taktis hasil pahatan digital ZBrush dan cetak resin 12K. Varian Deluxe menyertakan 2 kepala alternatif (masked & unmasked) serta grappling hook.',
    base_price: 890000,
    rating: 4.8,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1608889476561-6242cfdbf622?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 890000, stock: 16 },
      { name: 'Deluxe', price: 1290000, stock: 11 },
    ],
  },
  {
    categorySlug: 'heroes',
    sku: 'AV-HRS-003',
    name: 'Solaris Prime Galactic Sentinel Figure',
    slug: 'solaris-prime-galactic-sentinel-figure',
    description:
      'Figur penjaga kosmik dengan pose melayang dinamis di atas efek ledakan plasma emas transparan. Salah satu koleksi favorit kreator lokal ActionVerse.',
    base_price: 1100000,
    rating: 4.7,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1100000, stock: 1 },
      { name: 'Deluxe', price: 1550000, stock: 0 }, // Low stock total = 1
    ],
  },

  // ==================== KAIJU (3 Produk) ====================
  {
    categorySlug: 'kaiju',
    sku: 'AV-KJU-001',
    name: 'Abyssal Leviathan Atomic Dorsal Kaiju',
    slug: 'abyssal-leviathan-atomic-dorsal-kaiju',
    description:
      'Monster raksasa laut dalam sepanjang 34 cm dengan sirip punggung resin biru berpendar (fluorescent atomic glow) dan tekstur sisik berlapis hasil pahatan tangan digital.',
    base_price: 1750000,
    rating: 5.0,
    is_featured: true,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1560942485-b2a11cc13456?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1750000, stock: 9 },
      { name: 'Deluxe', price: 2450000, stock: 5 },
    ],
  },
  {
    categorySlug: 'kaiju',
    sku: 'AV-KJU-002',
    name: 'Magma Behemoth Volcanic Titan Diorama',
    slug: 'magma-behemoth-volcanic-titan-diorama',
    description:
      'Kaiju elemen vulkanik dengan retakan lava oranye transparan pada kulit batu basal. Varian Deluxe mencakup base kawah gunung berapi dan efek semburan api.',
    base_price: 1500000,
    rating: 4.9,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1560942485-b2a11cc13456?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1500000, stock: 7 },
      { name: 'Deluxe', price: 2150000, stock: 4 },
    ],
  },
  {
    categorySlug: 'kaiju',
    sku: 'AV-KJU-003',
    name: 'Mecha-Ghidorah Cybernetic Hydra Limited',
    slug: 'mecha-ghidorah-cybernetic-hydra-limited',
    description:
      'Kaiju naga berkepala tiga hybrid sibernetik dengan sayap metalik lebar 40 cm. Cetakan collector batch terbatas yang saat ini berstatus sold out.',
    base_price: 1950000,
    rating: 4.9,
    is_featured: false,
    is_active: true,
    images: [
      {
        image_url: 'https://images.unsplash.com/photo-1558679908-541bcf1249ff?auto=format&fit=crop&w=800&q=80',
        is_primary: true,
        sort_order: 0,
      },
      {
        image_url: 'https://images.unsplash.com/photo-1560942485-b2a11cc13456?auto=format&fit=crop&w=800&q=80',
        is_primary: false,
        sort_order: 1,
      },
    ],
    variants: [
      { name: 'Standard', price: 1950000, stock: 0 },
      { name: 'Deluxe', price: 2450000, stock: 0 }, // Out of Stock = 0
    ],
  },
];

async function upsertDefaultAddress(userId, addressData) {
  const existing = await prisma.address.findFirst({
    where: {
      user_id: userId,
      label: addressData.label,
    },
  });

  if (existing) {
    return prisma.address.update({
      where: { id: existing.id },
      data: addressData,
    });
  }

  return prisma.address.create({
    data: {
      user_id: userId,
      ...addressData,
    },
  });
}

async function upsertSeedOrder({
  orderNumber,
  userId,
  address,
  paymentMethod,
  status,
  createdAt,
  lineItems,
}) {
  const shippingCost = 25000;
  const subtotal = lineItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalAmount = subtotal + shippingCost;

  const snapshot = JSON.stringify({
    label: address.label,
    recipient_name: address.recipient_name,
    phone: address.phone,
    full_address: address.full_address,
    city: address.city,
    postal_code: address.postal_code,
  });

  const existingOrder = await prisma.order.findUnique({
    where: { order_number: orderNumber },
  });

  if (existingOrder) {
    await prisma.orderItem.deleteMany({ where: { order_id: existingOrder.id } });
    return prisma.order.update({
      where: { id: existingOrder.id },
      data: {
        user_id: userId,
        shipping_address_snapshot: snapshot,
        payment_method: paymentMethod,
        subtotal,
        shipping_cost: shippingCost,
        total_amount: totalAmount,
        status,
        created_at: createdAt,
        items: {
          create: lineItems.map((item) => ({
            product_id: item.productId,
            variant_id: item.variantId,
            product_name_snapshot: item.productName,
            variant_name_snapshot: item.variantName,
            unit_price: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.unitPrice * item.quantity,
          })),
        },
      },
    });
  }

  return prisma.order.create({
    data: {
      order_number: orderNumber,
      user_id: userId,
      shipping_address_snapshot: snapshot,
      payment_method: paymentMethod,
      subtotal,
      shipping_cost: shippingCost,
      total_amount: totalAmount,
      status,
      created_at: createdAt,
      items: {
        create: lineItems.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          product_name_snapshot: item.productName,
          variant_name_snapshot: item.variantName,
          unit_price: item.unitPrice,
          quantity: item.quantity,
          subtotal: item.unitPrice * item.quantity,
        })),
      },
    },
  });
}

async function main() {
  console.log('🌱 Memulai proses seeding database ActionVerse...');

  // 1. Seed Users (1 Admin + 2 Customer Demo Day)
  const [adminPasswordHash, customerPasswordHash] = await Promise.all([
    bcrypt.hash('Admin123!', 10),
    bcrypt.hash('User123!', 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@actionverse.id' },
    update: {
      name: 'Admin ActionVerse',
      password_hash: adminPasswordHash,
      phone: '081210002000',
      role: 'ADMIN',
    },
    create: {
      name: 'Admin ActionVerse',
      email: 'admin@actionverse.id',
      password_hash: adminPasswordHash,
      phone: '081210002000',
      role: 'ADMIN',
    },
  });

  const raka = await prisma.user.upsert({
    where: { email: 'raka@actionverse.id' },
    update: {
      name: 'Raka Pratama',
      password_hash: customerPasswordHash,
      phone: '081288881111',
      role: 'CUSTOMER',
    },
    create: {
      name: 'Raka Pratama',
      email: 'raka@actionverse.id',
      password_hash: customerPasswordHash,
      phone: '081288881111',
      role: 'CUSTOMER',
    },
  });

  const sinta = await prisma.user.upsert({
    where: { email: 'sinta@actionverse.id' },
    update: {
      name: 'Sinta Maharani',
      password_hash: customerPasswordHash,
      phone: '081377772222',
      role: 'CUSTOMER',
    },
    create: {
      name: 'Sinta Maharani',
      email: 'sinta@actionverse.id',
      password_hash: customerPasswordHash,
      phone: '081377772222',
      role: 'CUSTOMER',
    },
  });

  console.log(`✅ Akun berhasil di-seed: ${admin.email}, ${raka.email}, ${sinta.email}`);

  // 2. Seed 4 Kategori Utama (Mecha, Anime, Heroes, Kaiju)
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        image_url: cat.image_url,
      },
      create: cat,
    });
    categoryMap[cat.slug] = savedCategory;
  }
  console.log(`✅ ${CATEGORIES.length} kategori utama berhasil di-seed (Mecha, Anime, Heroes, Kaiju).`);

  // 3. Seed 14 Produk beserta Gambar & Varian secara idempotent
  const productMap = {};
  for (const prod of PRODUCTS) {
    const category = categoryMap[prod.categorySlug];
    const savedProduct = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        category_id: category.id,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        base_price: prod.base_price,
        rating: prod.rating,
        is_featured: prod.is_featured,
        is_active: prod.is_active,
      },
      create: {
        category_id: category.id,
        sku: prod.sku,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        base_price: prod.base_price,
        rating: prod.rating,
        is_featured: prod.is_featured,
        is_active: prod.is_active,
      },
    });

    // Refresh product images cleanly
    await prisma.productImage.deleteMany({
      where: { product_id: savedProduct.id },
    });
    await prisma.productImage.createMany({
      data: prod.images.map((img) => ({
        product_id: savedProduct.id,
        image_url: img.image_url,
        is_primary: img.is_primary,
        sort_order: img.sort_order,
      })),
    });

    // Upsert variants preserving IDs across re-runs
    const savedVariants = {};
    for (const variant of prod.variants) {
      const existingVariant = await prisma.productVariant.findFirst({
        where: {
          product_id: savedProduct.id,
          name: variant.name,
        },
      });

      if (existingVariant) {
        savedVariants[variant.name] = await prisma.productVariant.update({
          where: { id: existingVariant.id },
          data: {
            price: variant.price,
            stock: variant.stock,
          },
        });
      } else {
        savedVariants[variant.name] = await prisma.productVariant.create({
          data: {
            product_id: savedProduct.id,
            name: variant.name,
            price: variant.price,
            stock: variant.stock,
          },
        });
      }
    }

    productMap[prod.sku] = {
      product: savedProduct,
      variants: savedVariants,
    };
  }
  console.log(`✅ ${PRODUCTS.length} produk action figure 3D printing beserta gambar & varian berhasil di-seed.`);

  // 4. Seed Alamat Default untuk Raka & Sinta
  const rakaAddress = await upsertDefaultAddress(raka.id, {
    label: 'Home',
    recipient_name: 'Raka Pratama',
    phone: '081288881111',
    full_address: 'Jl. Dago Asri No. 24, Kec. Coblong',
    city: 'Bandung',
    postal_code: '40135',
    is_default: true,
  });

  const sintaAddress = await upsertDefaultAddress(sinta.id, {
    label: 'Home',
    recipient_name: 'Sinta Maharani',
    phone: '081377772222',
    full_address: 'Jl. Kemang Raya No. 18B, Kec. Mampang Prapatan',
    city: 'Jakarta Selatan',
    postal_code: '12730',
    is_default: true,
  });
  console.log('✅ Alamat pengiriman default pelanggan berhasil di-seed.');

  // 5. Seed Wishlist contoh untuk Raka (idempotent)
  const wishlistSkus = ['AV-ANM-001', 'AV-MCH-001', 'AV-KJU-001'];
  for (const sku of wishlistSkus) {
    const product = productMap[sku].product;
    await prisma.wishlist.upsert({
      where: {
        user_id_product_id: {
          user_id: raka.id,
          product_id: product.id,
        },
      },
      update: {},
      create: {
        user_id: raka.id,
        product_id: product.id,
      },
    });
  }

  // 6. Seed Riwayat Pesanan Contoh (agar Dashboard Admin & Order History langsung hidup)
  const phainon = productMap['AV-ANM-001'];
  const vanguard = productMap['AV-MCH-001'];
  const crimsonKnight = productMap['AV-HRS-001'];
  const leviathan = productMap['AV-KJU-001'];

  // Raka Order 1: DELIVERED (bulan lalu)
  await upsertSeedOrder({
    orderNumber: 'AV-20261120-001',
    userId: raka.id,
    address: rakaAddress,
    paymentMethod: 'QRIS',
    status: 'DELIVERED',
    createdAt: new Date('2026-11-20T10:15:00.000Z'),
    lineItems: [
      {
        productId: phainon.product.id,
        variantId: phainon.variants.Standard.id,
        productName: phainon.product.name,
        variantName: 'Standard',
        unitPrice: phainon.variants.Standard.price,
        quantity: 2,
      },
      {
        productId: crimsonKnight.product.id,
        variantId: crimsonKnight.variants.Standard.id,
        productName: crimsonKnight.product.name,
        variantName: 'Standard',
        unitPrice: crimsonKnight.variants.Standard.price,
        quantity: 1,
      },
    ],
  });

  // Sinta Order 1: DELIVERED (bulan ini)
  await upsertSeedOrder({
    orderNumber: 'AV-20261210-001',
    userId: sinta.id,
    address: sintaAddress,
    paymentMethod: 'Transfer Bank BCA',
    status: 'DELIVERED',
    createdAt: new Date('2026-12-10T14:30:00.000Z'),
    lineItems: [
      {
        productId: phainon.product.id,
        variantId: phainon.variants.Deluxe.id,
        productName: phainon.product.name,
        variantName: 'Deluxe',
        unitPrice: phainon.variants.Deluxe.price,
        quantity: 1,
      },
      {
        productId: leviathan.product.id,
        variantId: leviathan.variants.Deluxe.id,
        productName: leviathan.product.name,
        variantName: 'Deluxe',
        unitPrice: leviathan.variants.Deluxe.price,
        quantity: 1,
      },
    ],
  });

  // Raka Order 2: PROCESSING (bulan ini)
  await upsertSeedOrder({
    orderNumber: 'AV-20261218-001',
    userId: raka.id,
    address: rakaAddress,
    paymentMethod: 'GoPay',
    status: 'PROCESSING',
    createdAt: new Date('2026-12-18T09:00:00.000Z'),
    lineItems: [
      {
        productId: vanguard.product.id,
        variantId: vanguard.variants.Deluxe.id,
        productName: vanguard.product.name,
        variantName: 'Deluxe',
        unitPrice: vanguard.variants.Deluxe.price,
        quantity: 1,
      },
    ],
  });

  console.log('✅ Contoh riwayat pesanan (DELIVERED & PROCESSING) berhasil di-seed.');
  console.log('🎉 Seeding ActionVerse selesai dan siap untuk Demo Day!');
}

main()
  .catch((err) => {
    console.error('❌ Gagal menjalankan seeder:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
