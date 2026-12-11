import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Kopi Wangsa CRM database...');

  // Clean in reverse dependency order for idempotent re-seeding
  await prisma.campaign.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.complaintMessage.deleteMany();
  await prisma.complaintTicket.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.pointTransaction.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.userVoucher.deleteMany();
  await prisma.voucher.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();

  // 1. Branches (PDF + Figma)
  const [kemang, tebet, depok, pondokBambu, bogor] = await Promise.all([
    prisma.branch.create({
      data: {
        code: 'KMG',
        branchName: 'Kopi Wangsa Kemang',
        shortName: 'Wangsa Kemang',
        address: 'Jl. Kemang Raya No. 18, Jakarta Selatan',
        city: 'Jakarta Selatan',
        openHours: '08.00–22.00',
        isOpen: true,
        estimatedPrepMinutes: 12,
        estimatedPrepRange: '10–15 menit',
        latitude: -6.2607,
        longitude: 106.8135,
      },
    }),
    prisma.branch.create({
      data: {
        code: 'TBT',
        branchName: 'Kopi Wangsa Tebet',
        shortName: 'Wangsa Tebet',
        address: 'Jl. Tebet Raya No. 42, Jakarta Selatan',
        city: 'Jakarta Selatan',
        openHours: '07.00–22.00',
        isOpen: true,
        estimatedPrepMinutes: 17,
        estimatedPrepRange: '15–20 menit',
        latitude: -6.2297,
        longitude: 106.8511,
      },
    }),
    prisma.branch.create({
      data: {
        code: 'DPK',
        branchName: 'Kopi Wangsa Depok',
        shortName: 'Wangsa Depok',
        address: 'Jl. Margonda Raya No. 88, Depok',
        city: 'Depok',
        openHours: '08.00–23.00',
        isOpen: true,
        estimatedPrepMinutes: 8,
        estimatedPrepRange: '5–10 menit',
        latitude: -6.3728,
        longitude: 106.8323,
      },
    }),
    prisma.branch.create({
      data: {
        code: 'PDB',
        branchName: 'Kopi Wangsa Pondok Bambu',
        shortName: 'Wangsa Pondok Bambu',
        address: 'Jl. Pahlawan Revolusi No. 12, Jakarta Timur',
        city: 'Jakarta Timur',
        openHours: '08.00–22.00',
        isOpen: true,
        estimatedPrepMinutes: 12,
        estimatedPrepRange: '10–15 menit',
        latitude: -6.2352,
        longitude: 106.9012,
      },
    }),
    prisma.branch.create({
      data: {
        code: 'BGR',
        branchName: 'Kopi Wangsa Bogor',
        shortName: 'Wangsa Bogor',
        address: 'Jl. Raya Pajajaran No. 55, Bogor',
        city: 'Bogor',
        openHours: '08.00–22.00',
        isOpen: true,
        estimatedPrepMinutes: 12,
        estimatedPrepRange: '10–15 menit',
        latitude: -6.5971,
        longitude: 106.806,
      },
    }),
  ]);

  // 2. Menu Items (Figma 08 & 09 + Bakery)
  const [kopiSusu, americano, matcha, cokelat, croissant, kopiAren] =
    await Promise.all([
      prisma.menuItem.create({
        data: {
          sku: 'WGS-KSW-01',
          name: 'Kopi Susu Wangsa',
          description:
            'Espresso pilihan, susu segar, dan gula aren asli. Lembut, seimbang, selalu bikin rindu.',
          category: 'KOPI',
          subCategory: 'KOPI_SUSU',
          badge: 'TERLARIS',
          basePrice: 28000,
          largeSizeUpcharge: 5000,
          supportsHot: true,
          supportsIced: true,
          supportsSweetness: true,
          flavorTags: 'kopi,keduanya,kopi_susu,sedikit_manis,normal,kerja_dari_kafe,siang,pagi',
          orderCount: 248,
        },
      }),
      prisma.menuItem.create({
        data: {
          sku: 'WGS-AMR-02',
          name: 'Americano Dingin',
          description:
            'Espresso berkarakter, air dingin, dan kesegaran yang sederhana untuk fokus seharian.',
          category: 'KOPI',
          subCategory: 'ESPRESSO',
          badge: null,
          basePrice: 22000,
          largeSizeUpcharge: 5000,
          supportsHot: true,
          supportsIced: true,
          supportsSweetness: true,
          flavorTags: 'kopi,keduanya,espresso,tanpa_gula,sedikit_manis,kerja_dari_kafe,belajar,pagi,siang',
          orderCount: 192,
        },
      }),
      prisma.menuItem.create({
        data: {
          sku: 'WGS-MTC-03',
          name: 'Matcha Latte',
          description:
            'Matcha Uji Jepang autentik berpadu susu lembut yang creamy dan menenangkan.',
          category: 'NONKOPI',
          subCategory: 'TEH',
          badge: 'FAVORIT',
          basePrice: 30000,
          largeSizeUpcharge: 5000,
          supportsHot: true,
          supportsIced: true,
          supportsSweetness: true,
          flavorTags: 'nonkopi,keduanya,teh,sedikit_manis,normal,belajar,kumpul_teman,siang,malam',
          orderCount: 164,
        },
      }),
      prisma.menuItem.create({
        data: {
          sku: 'WGS-CKL-04',
          name: 'Cokelat Klasik',
          description:
            'Cokelat hitam premium dengan tekstur rich dan manis yang pas di segala suasana.',
          category: 'NONKOPI',
          subCategory: 'COKELAT',
          badge: null,
          basePrice: 26000,
          largeSizeUpcharge: 5000,
          supportsHot: true,
          supportsIced: true,
          supportsSweetness: true,
          flavorTags: 'nonkopi,keduanya,cokelat,normal,ekstra_manis,kumpul_teman,malam',
          orderCount: 118,
        },
      }),
      prisma.menuItem.create({
        data: {
          sku: 'WGS-CRS-05',
          name: 'Butter Croissant',
          description:
            'Pastry berlapis renyah dengan mentega Prancis panggang hangat setiap pagi.',
          category: 'CAMILAN',
          subCategory: 'BAKERY',
          badge: null,
          basePrice: 24000,
          largeSizeUpcharge: 0,
          supportsHot: false,
          supportsIced: false,
          supportsSweetness: false,
          flavorTags: 'camilan,bakery,pagi,siang,kerja_dari_kafe,kumpul_teman',
          orderCount: 135,
        },
      }),
      prisma.menuItem.create({
        data: {
          sku: 'WGS-KSA-06',
          name: 'Kopi Susu Aren',
          description:
            'Racikan signature gula aren Nusantara dengan double shot espresso pilihan.',
          category: 'SIGNATURE',
          subCategory: 'KOPI_SUSU',
          badge: 'BARU',
          basePrice: 29000,
          largeSizeUpcharge: 5000,
          supportsHot: true,
          supportsIced: true,
          supportsSweetness: true,
          flavorTags: 'kopi,keduanya,kopi_susu,sedikit_manis,ekstra_manis,bawa_pulang,siang',
          orderCount: 95,
        },
      }),
    ]);

  await Promise.all([
    prisma.menuItem.create({
      data: {
        sku: 'WGS-V60-07',
        name: 'V60 Manual Brew',
        description:
          'Seduhan manual single origin pilihan barista dengan karakter floral dan clean finish.',
        category: 'KOPI',
        subCategory: 'SEDUH_MANUAL',
        badge: null,
        basePrice: 32000,
        largeSizeUpcharge: 5000,
        supportsHot: true,
        supportsIced: true,
        supportsSweetness: false,
        flavorTags: 'kopi,seduh_manual,tanpa_gula,kerja_dari_kafe,pagi,malam',
        orderCount: 74,
      },
    }),
    prisma.menuItem.create({
      data: {
        sku: 'WGS-THT-08',
        name: 'Teh Tarik Wangsa',
        description:
          'Teh hitam aromatik berpadu susu evaporasi yang lembut untuk teman santai sore.',
        category: 'TEH',
        subCategory: 'TEH',
        badge: null,
        basePrice: 22000,
        largeSizeUpcharge: 5000,
        supportsHot: true,
        supportsIced: true,
        supportsSweetness: true,
        flavorTags: 'nonkopi,keduanya,teh,normal,kumpul_teman,siang,malam',
        orderCount: 88,
      },
    }),
  ]);

  // 3. Vouchers & Rewards Catalog (Figma 06, 18, 19, 25)
  const [welcomeVoucher, americanoReward, kopiSusuReward, diskon20Reward, upsizeReward] =
    await Promise.all([
      prisma.voucher.create({
        data: {
          promoCode: 'WELCOME50',
          title: 'Diskon 50%',
          label: 'VOUCHER SAMBUTAN',
          description: 'Selamat datang! Nikmati diskon 50% untuk pesanan pertamamu.',
          terms:
            'Maks. Rp14.000 · Tanpa minimum belanja · Berlaku 7 hari · 1× pemakaian',
          rewardType: 'WELCOME',
          discountPercent: 50,
          maxDiscountAmount: 14000,
          minOrderAmount: 0,
          pointsRequired: 0,
          targetSegment: 'NEW',
          validDaysAfterClaim: 7,
          isRedeemable: false,
        },
      }),
      prisma.voucher.create({
        data: {
          promoCode: 'REWARD-AMERICANO',
          title: 'Americano gratis',
          label: 'HADIAH REWARDS',
          description:
            'Espresso berkarakter, air dingin, dan kesegaran yang sederhana. Nikmati Americano favoritmu.',
          terms:
            'Berlaku untuk 1 Americano reguler · Dapat digunakan di seluruh gerai Wangsa · Berlaku 7 hari setelah penukaran · Tidak dapat digabung dengan promo lain',
          rewardType: 'FREE_ITEM',
          fixedDiscountAmount: 22000,
          minOrderAmount: 0,
          pointsRequired: 150,
          targetSegment: 'ALL',
          validDaysAfterClaim: 7,
          isRedeemable: true,
        },
      }),
      prisma.voucher.create({
        data: {
          promoCode: 'REWARD-KOPISUSU',
          title: 'Kopi Susu Wangsa gratis',
          label: 'HADIAH REWARDS',
          description:
            'Satu cangkir kebahagiaan, dari kami untukmu. Nikmati signature Wangsa favoritmu.',
          terms:
            'Berlaku untuk 1 Kopi Susu Wangsa reguler · Dapat digunakan di seluruh gerai Wangsa · Berlaku 7 hari setelah penukaran · Tidak dapat digabung dengan promo lain',
          rewardType: 'FREE_ITEM',
          fixedDiscountAmount: 28000,
          minOrderAmount: 0,
          pointsRequired: 250,
          targetSegment: 'ALL',
          validDaysAfterClaim: 7,
          isRedeemable: true,
        },
      }),
      prisma.voucher.create({
        data: {
          promoCode: 'REWARD-DISKON20',
          title: 'Voucher diskon 20%',
          label: 'NGOPI LEBIH HEMAT',
          description:
            'Kopi dan camilan favorit, lebih hemat. Diskon 20% untuk pesanan berikutnya.',
          terms:
            'Diskon 20%, maksimum Rp10.000 · Minimum transaksi Rp40.000 · Berlaku 7 hari setelah penukaran · Tidak dapat digabung dengan promo lain',
          rewardType: 'PERCENT_DISCOUNT',
          discountPercent: 20,
          maxDiscountAmount: 10000,
          minOrderAmount: 40000,
          pointsRequired: 200,
          targetSegment: 'ALL',
          validDaysAfterClaim: 7,
          isRedeemable: true,
        },
      }),
      prisma.voucher.create({
        data: {
          promoCode: 'REWARD-UPSIZE',
          title: 'Naik ukuran gratis',
          label: 'HADIAH REWARDS',
          description:
            'Tambah ukuran, tambah waktu menikmati. Naik ke ukuran besar tanpa biaya tambahan.',
          terms:
            'Gratis naik dari reguler ke besar · Berlaku untuk satu minuman pilihan · Berlaku 7 hari setelah penukaran · Tidak dapat digabung dengan promo lain',
          rewardType: 'FREE_UPSIZE',
          fixedDiscountAmount: 5000,
          minOrderAmount: 0,
          pointsRequired: 100,
          targetSegment: 'ALL',
          validDaysAfterClaim: 7,
          isRedeemable: true,
        },
      }),
    ]);

  // Suppress unused variable warnings for branches/rewards kept for reference
  void [tebet, depok, pondokBambu, bogor, matcha, cokelat, croissant, kopiAren, americanoReward, kopiSusuReward, upsizeReward];

  // 4. Users (Customer Ilham Doe, Referrals, At-Risk Customer, Staff, Admin)
  const customerPass = await bcrypt.hash('Password123!', 10);
  const staffPass = await bcrypt.hash('Staff123!', 10);
  const adminPass = await bcrypt.hash('Admin123!', 10);

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const plusDays = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const ilham = await prisma.user.create({
    data: {
      memberCode: 'WGS-000248',
      memberQrCode: 'WANGSA:MEMBER:WGS-000248',
      referralCode: 'WANGSAILHAM',
      name: 'Ilham Doe',
      email: 'ilham.doe@gmail.com',
      phone: '081234567890',
      passwordHash: customerPass,
      role: 'CUSTOMER',
      preferredBranchId: kemang.id,
      pointsBalance: 320,
      lifetimePoints: 320,
      memberTier: 'SILVER',
      rfmSegment: 'LOYAL',
      rfmRecencyDays: 1,
      rfmFrequency: 3,
      rfmMonetary: 92000,
      lastOrderAt: daysAgo(1),
      notifyOrderStatus: true,
      notifyPromoRecommendation: true,
      notifyCommunityNews: false,
      preference: {
        create: {
          drinkType: 'KEDUANYA',
          sweetnessLevel: 'SEDIKIT_MANIS',
          favoriteCategory: 'KOPI_SUSU',
          cafeActivity: 'KERJA_DARI_KAFE',
          favoriteTime: 'SIANG',
          iceLevel: 'NORMAL',
          milkType: 'FRESH_MILK',
        },
      },
    },
  });

  // Referred friends for Ilham (3/5 progress in Figma screen 23)
  const [nadia, rizky, alya] = await Promise.all([
    prisma.user.create({
      data: {
        memberCode: 'WGS-000249',
        memberQrCode: 'WANGSA:MEMBER:WGS-000249',
        referralCode: 'WANGSANADIA',
        referredByUserId: ilham.id,
        name: 'Nadia Putri',
        email: 'nadia.putri@gmail.com',
        phone: '081234567891',
        passwordHash: customerPass,
        role: 'CUSTOMER',
        preferredBranchId: kemang.id,
        pointsBalance: 78,
        lifetimePoints: 78,
        memberTier: 'BRONZE',
        rfmSegment: 'NEW',
        rfmFrequency: 1,
        rfmMonetary: 28000,
        lastOrderAt: daysAgo(2),
      },
    }),
    prisma.user.create({
      data: {
        memberCode: 'WGS-000250',
        memberQrCode: 'WANGSA:MEMBER:WGS-000250',
        referralCode: 'WANGSARIZKY',
        referredByUserId: ilham.id,
        name: 'Rizky Maulana',
        email: 'rizky.maulana@gmail.com',
        phone: '081234567892',
        passwordHash: customerPass,
        role: 'CUSTOMER',
        preferredBranchId: tebet.id,
        pointsBalance: 72,
        lifetimePoints: 72,
        memberTier: 'BRONZE',
        rfmSegment: 'NEW',
        rfmFrequency: 1,
        rfmMonetary: 22000,
        lastOrderAt: daysAgo(6),
      },
    }),
    prisma.user.create({
      data: {
        memberCode: 'WGS-000251',
        memberQrCode: 'WANGSA:MEMBER:WGS-000251',
        referralCode: 'WANGSAALYA',
        referredByUserId: ilham.id,
        name: 'Alya Rahma',
        email: 'alya.rahma@gmail.com',
        phone: '081234567893',
        passwordHash: customerPass,
        role: 'CUSTOMER',
        preferredBranchId: depok.id,
        pointsBalance: 80,
        lifetimePoints: 80,
        memberTier: 'BRONZE',
        rfmSegment: 'NEW',
        rfmFrequency: 1,
        rfmMonetary: 30000,
        lastOrderAt: daysAgo(10),
      },
    }),
  ]);

  await Promise.all([
    prisma.referral.create({
      data: {
        referrerId: ilham.id,
        refereeId: nadia.id,
        status: 'QUALIFIED',
        pointsAwarded: 50,
        qualifiedAt: daysAgo(2),
      },
    }),
    prisma.referral.create({
      data: {
        referrerId: ilham.id,
        refereeId: rizky.id,
        status: 'QUALIFIED',
        pointsAwarded: 50,
        qualifiedAt: daysAgo(6),
      },
    }),
    prisma.referral.create({
      data: {
        referrerId: ilham.id,
        refereeId: alya.id,
        status: 'QUALIFIED',
        pointsAwarded: 50,
        qualifiedAt: daysAgo(10),
      },
    }),
  ]);

  // At-Risk & Dormant customers for RFM Segmentation analytics
  await Promise.all([
    prisma.user.create({
      data: {
        memberCode: 'WGS-000180',
        memberQrCode: 'WANGSA:MEMBER:WGS-000180',
        referralCode: 'WANGSABUDI',
        name: 'Budi Santoso',
        email: 'budi.santoso@gmail.com',
        phone: '081234567894',
        passwordHash: customerPass,
        role: 'CUSTOMER',
        preferredBranchId: pondokBambu.id,
        pointsBalance: 140,
        lifetimePoints: 140,
        memberTier: 'SILVER',
        rfmSegment: 'AT_RISK',
        rfmRecencyDays: 42,
        rfmFrequency: 4,
        rfmMonetary: 140000,
        lastOrderAt: daysAgo(42),
      },
    }),
    prisma.user.create({
      data: {
        memberCode: 'WGS-000112',
        memberQrCode: 'WANGSA:MEMBER:WGS-000112',
        referralCode: 'WANGSASARI',
        name: 'Sari Dewi',
        email: 'sari.dewi@gmail.com',
        phone: '081234567895',
        passwordHash: customerPass,
        role: 'CUSTOMER',
        preferredBranchId: bogor.id,
        pointsBalance: 45,
        lifetimePoints: 45,
        memberTier: 'BRONZE',
        rfmSegment: 'DORMANT',
        rfmRecencyDays: 75,
        rfmFrequency: 2,
        rfmMonetary: 58000,
        lastOrderAt: daysAgo(75),
      },
    }),
    prisma.user.create({
      data: {
        memberCode: 'WGS-STF-001',
        memberQrCode: 'WANGSA:STAFF:WGS-STF-001',
        referralCode: 'STAFFKEMANG',
        name: 'Kasir Kemang',
        email: 'kasir.kemang@kopiwangsa.id',
        phone: '081111111111',
        passwordHash: staffPass,
        role: 'STAFF',
        staffBranchId: kemang.id,
      },
    }),
    prisma.user.create({
      data: {
        memberCode: 'WGS-ADM-001',
        memberQrCode: 'WANGSA:ADMIN:WGS-ADM-001',
        referralCode: 'ADMINWANGSA',
        name: 'Manajemen Kopi Wangsa',
        email: 'admin@kopiwangsa.id',
        phone: '081000000000',
        passwordHash: adminPass,
        role: 'ADMIN',
      },
    }),
  ]);

  // 5. Ilham's active vouchers (Figma 25 · Voucher saya)
  await Promise.all([
    prisma.userVoucher.create({
      data: {
        userId: ilham.id,
        voucherId: welcomeVoucher.id,
        rewardCode: 'WGS-WLCM-0248',
        status: 'ACTIVE',
        expiredAt: plusDays(7),
      },
    }),
    prisma.userVoucher.create({
      data: {
        userId: ilham.id,
        voucherId: diskon20Reward.id,
        rewardCode: 'WGS-HADIAH-0201',
        status: 'ACTIVE',
        expiredAt: plusDays(15),
      },
    }),
  ]);

  // 6. Ilham's Orders (Figma 13, 14, 21)
  const order1 = await prisma.order.create({
    data: {
      orderNumber: 'WGS-1130-024',
      userId: ilham.id,
      branchId: kemang.id,
      orderChannel: 'APP',
      orderStatus: 'PREPARING',
      paymentMethod: 'QRIS',
      paymentProvider: 'QRIS',
      paymentStatus: 'PAID',
      paidAt: daysAgo(0),
      subtotalAmount: 28000,
      voucherDiscountAmount: 14000,
      totalAmount: 14000,
      pointsEarned: 14,
      receivedAt: new Date(now.getTime() - 12 * 60 * 1000),
      preparingAt: new Date(now.getTime() - 10 * 60 * 1000),
      estimatedReadyAt: new Date(now.getTime() + 5 * 60 * 1000),
      items: {
        create: [
          {
            menuId: kopiSusu.id,
            quantity: 1,
            temperature: 'DINGIN',
            size: 'REGULER',
            sweetness: 'SEDIKIT',
            unitPrice: 28000,
            subtotal: 28000,
          },
        ],
      },
    },
  });

  const order2 = await prisma.order.create({
    data: {
      orderNumber: 'WGS-1127-019',
      userId: ilham.id,
      branchId: kemang.id,
      orderChannel: 'QR_TABLE',
      tableNumber: 'M-04',
      orderStatus: 'COMPLETED',
      paymentMethod: 'EWALLET',
      paymentProvider: 'GOPAY',
      paymentStatus: 'PAID',
      paidAt: daysAgo(3),
      subtotalAmount: 56000,
      totalAmount: 56000,
      pointsEarned: 56,
      receivedAt: daysAgo(3),
      preparingAt: daysAgo(3),
      readyAt: daysAgo(3),
      completedAt: daysAgo(3),
      items: {
        create: [
          {
            menuId: kopiSusu.id,
            quantity: 2,
            temperature: 'DINGIN',
            size: 'REGULER',
            sweetness: 'SEDIKIT',
            unitPrice: 28000,
            subtotal: 56000,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: 'WGS-1122-011',
      userId: ilham.id,
      branchId: kemang.id,
      orderChannel: 'POS',
      orderStatus: 'COMPLETED',
      paymentMethod: 'CASH_AT_OUTLET',
      paymentProvider: 'CASH',
      paymentStatus: 'PAID',
      paidAt: daysAgo(8),
      subtotalAmount: 22000,
      totalAmount: 22000,
      pointsEarned: 22,
      receivedAt: daysAgo(8),
      preparingAt: daysAgo(8),
      readyAt: daysAgo(8),
      completedAt: daysAgo(8),
      items: {
        create: [
          {
            menuId: americano.id,
            quantity: 1,
            temperature: 'DINGIN',
            size: 'REGULER',
            sweetness: 'TANPA_GULA',
            unitPrice: 22000,
            subtotal: 22000,
          },
        ],
      },
    },
  });

  // 7. Point Ledger history for Ilham
  await prisma.pointTransaction.createMany({
    data: [
      {
        userId: ilham.id,
        type: 'REFERRAL_BONUS',
        pointsDelta: 150,
        balanceAfter: 150,
        description: 'Bonus referral 3 teman berhasil transaksi',
      },
      {
        userId: ilham.id,
        type: 'EARN_ORDER',
        pointsDelta: 56,
        balanceAfter: 206,
        description: 'Poin pesanan #WGS-1127-019 (Wangsa Kemang)',
        referenceId: order2.id,
      },
      {
        userId: ilham.id,
        type: 'ADMIN_ADJUST',
        pointsDelta: 100,
        balanceAfter: 306,
        description: 'Bonus keanggotaan Silver Circle',
      },
      {
        userId: ilham.id,
        type: 'EARN_ORDER',
        pointsDelta: 14,
        balanceAfter: 320,
        description: 'Poin pesanan #WGS-1130-024 (Wangsa Kemang)',
        referenceId: order1.id,
      },
    ],
  });

  // 8. Review & Complaint Ticket (Figma 15, 16, 17, 28)
  await prisma.review.create({
    data: {
      orderId: order2.id,
      userId: ilham.id,
      branchId: kemang.id,
      overallRating: 5,
      productQualityScore: 5,
      serviceQualityScore: 5,
      waitTimeScore: 5,
      csatScore: 5,
      cesScore: 5,
      comment: 'Kopinya pas, tempatnya nyaman untuk kerja. Terima kasih, Wangsa!',
      adminReply: 'Terima kasih, Ilham! Sampai ketemu di cangkir berikutnya.',
      repliedAt: daysAgo(2),
    },
  });

  await prisma.complaintTicket.create({
    data: {
      ticketNumber: 'CS-0248',
      orderId: order1.id,
      userId: ilham.id,
      branchId: kemang.id,
      category: 'PRODUCT_QUALITY',
      description: 'Minuman terasa lebih manis dari pilihan saya. Mohon bantuannya, terima kasih.',
      status: 'IN_PROGRESS',
      submittedAt: new Date(now.getTime() - 20 * 60 * 1000),
      inProgressAt: new Date(now.getTime() - 7 * 60 * 1000),
      messages: {
        create: [
          {
            senderRole: 'ADMIN',
            senderName: 'TIM WANGSA',
            message:
              'Halo Ilham, terima kasih sudah bercerita. Kami sedang memeriksa racikan pesananmu bersama barista Kemang. Kami akan segera menghubungimu kembali.',
          },
        ],
      },
    },
  });

  // 9. Notifications (Figma 27 · Notifikasi)
  await prisma.notification.createMany({
    data: [
      {
        userId: ilham.id,
        category: 'ORDER_STATUS',
        title: 'Pesanan sedang disiapkan',
        body: 'Barista Kemang sedang meracik kopimu. Lihat estimasi dan status pesanan.',
        actionUrl: `/orders/${order1.id}`,
      },
      {
        userId: ilham.id,
        category: 'PROMO_RECOMMENDATION',
        title: 'Voucher sambutan menunggumu',
        body: 'Diskon 50% untuk pesanan pertamamu. Berlaku 7 hari.',
        actionUrl: '/vouchers',
      },
      {
        userId: ilham.id,
        category: 'COMMUNITY_NEWS',
        title: 'Temanmu berhasil bergabung',
        body: 'Nadia sudah melakukan transaksi pertama. 50 poin referral sudah masuk.',
        actionUrl: '/referrals',
      },
    ],
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
