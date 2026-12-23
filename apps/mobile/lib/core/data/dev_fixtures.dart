import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../app/theme.dart';

/// Official WARBA TRADERS Store Details (from supplied logo & visiting card)
class WarbaBrandInfo {
  static const String name = 'WARBA TRADERS';
  static const String tagline = 'Build Better. Earn More.';
  static const String address = 'Muttanchery Road, Pullaloor, Calicut';
  static const String shortLocation = 'Pullaloor, Calicut';
  static const String gstin = '32AADFW7214K1Z5';
  static const String primaryPhone = '+91 9746 22 33 11';
  static const String whatsappDigits = '919746223311';
  static const String landline = '0495 2966 291';
  static const String storeHours = '9 AM – 8 PM';
}

String formatInrFromPaise(int paise, {bool decimals = true}) {
  final f = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: decimals ? 2 : 0,
  );
  return f.format(paise / 100);
}

class DepartmentItem {
  final String slug;
  final String name;
  final int productCount;
  final String subtitle;
  final IconData icon;
  final Color accent;
  final Color softBg;
  final String whatsappPhone;

  const DepartmentItem({
    required this.slug,
    required this.name,
    required this.productCount,
    required this.subtitle,
    required this.icon,
    required this.accent,
    required this.softBg,
    required this.whatsappPhone,
  });
}

const List<DepartmentItem> warbaDepartments = [
  DepartmentItem(
    slug: 'plumbing',
    name: 'Plumbing',
    productCount: 124,
    subtitle: '124 products',
    icon: Icons.water_drop_outlined,
    accent: WarbaColors.plumbing,
    softBg: WarbaColors.plumbingSoft,
    whatsappPhone: '919746223311',
  ),
  DepartmentItem(
    slug: 'electrical',
    name: 'Electrical',
    productCount: 96,
    subtitle: '96 products',
    icon: Icons.bolt_rounded,
    accent: WarbaColors.electrical,
    softBg: WarbaColors.electricalSoft,
    whatsappPhone: '918714053111',
  ),
  DepartmentItem(
    slug: 'sanitary',
    name: 'Sanitary',
    productCount: 78,
    subtitle: '78 products',
    icon: Icons.shower_outlined,
    accent: WarbaColors.sanitary,
    softBg: WarbaColors.sanitarySoft,
    whatsappPhone: '919746223311',
  ),
  DepartmentItem(
    slug: 'hardware',
    name: 'Hardware',
    productCount: 142,
    subtitle: '142 products',
    icon: Icons.handyman_outlined,
    accent: WarbaColors.hardware,
    softBg: WarbaColors.hardwareSoft,
    whatsappPhone: '918089983111',
  ),
  DepartmentItem(
    slug: 'lighting',
    name: 'Lighting',
    productCount: 64,
    subtitle: '64 products',
    icon: Icons.lightbulb_outline_rounded,
    accent: WarbaColors.lighting,
    softBg: WarbaColors.lightingSoft,
    whatsappPhone: '919746223311',
  ),
  DepartmentItem(
    slug: 'paints',
    name: 'Paints',
    productCount: 58,
    subtitle: '58 products',
    icon: Icons.format_paint_outlined,
    accent: WarbaColors.paints,
    softBg: WarbaColors.paintsSoft,
    whatsappPhone: '918891238111',
  ),
  DepartmentItem(
    slug: 'tools',
    name: 'Power & Hand Tools',
    productCount: 49,
    subtitle: '49 heavy-duty drills, cutters & kits',
    icon: Icons.build_rounded,
    accent: WarbaColors.tools,
    softBg: WarbaColors.toolsSoft,
    whatsappPhone: '919746223311',
  ),
];

const List<String> authorisedBrands = [
  'Astral Pipes',
  'Jaquar',
  'Havells',
  'Asian Paints',
  'Zoloto',
  'Philips',
  'Bosch',
];

class SampleProduct {
  final String id;
  final String sku;
  final String name;
  final String brand;
  final String departmentSlug;
  final String departmentName;
  final int pricePaise;
  final int? mrpPaise;
  final String? badgeText;
  final bool inStock;
  final bool priceOnEnquiry;
  final IconData icon;
  final Color accent;
  final String? imageUrl;
  final String description;
  final Map<String, String> highlights;
  final Map<String, String> specs;

  const SampleProduct({
    required this.id,
    required this.sku,
    required this.name,
    required this.brand,
    required this.departmentSlug,
    required this.departmentName,
    required this.pricePaise,
    this.mrpPaise,
    this.badgeText,
    this.inStock = true,
    this.priceOnEnquiry = false,
    required this.icon,
    required this.accent,
    this.imageUrl,
    required this.description,
    required this.highlights,
    required this.specs,
  });

  int get rewardPaise => (pricePaise / 100).floor();
}

const List<SampleProduct> devProducts = [
  SampleProduct(
    id: 'wt-zol-bv25',
    sku: 'WT-ZOL-BV25',
    name: 'Forged Brass Ball Valve 1" (BSP Thread)',
    brand: 'Zoloto',
    departmentSlug: 'plumbing',
    departmentName: 'Plumbing',
    pricePaise: 68000,
    mrpPaise: 80000,
    badgeText: '15% Off',
    icon: Icons.settings_input_component_rounded,
    accent: WarbaColors.plumbing,
    description:
        'Heavy-duty forged brass full-bore ball valve engineered for residential and commercial water supply lines. Features PTFE seat rings, blowout-proof stem, and corrosion-resistant chrome-plated brass ball.',
    highlights: {
      'Material': 'IS 6912',
      'Pressure': '25 Bar',
      'Thread': '1" BSP',
    },
    specs: {
      'Body Material': 'Forged Brass (IS 6912)',
      'Nominal Size': '25 mm (1 Inch)',
      'Pressure Rating': 'PN 25 (25 Bar)',
      'End Connection': 'Female BSP Parallel',
    },
  ),
  SampleProduct(
    id: 'wt-jaq-tap01',
    sku: 'WT-JAQ-TAP01',
    name: 'Brushed Steel Basin Tap',
    brand: 'Jaquar',
    departmentSlug: 'sanitary',
    departmentName: 'Sanitary',
    pricePaise: 145000,
    icon: Icons.water_rounded,
    accent: WarbaColors.sanitary,
    description:
        'Modern single-lever deck-mounted basin mixer tap in brushed stainless finish with 35mm ceramic disc cartridge for smooth, drip-free water flow.',
    highlights: {
      'Finish': 'Brushed Steel',
      'Cartridge': '35mm Disc',
      'Warranty': '10 Years',
    },
    specs: {
      'Body Material': 'Lead-Free Brass',
      'Mounting': 'Deck Mounted',
      'Cartridge': '35 mm Ceramic',
      'Warranty': '10 Years Jaquar',
    },
  ),
  SampleProduct(
    id: 'wt-phl-led18',
    sku: 'WT-PHL-LED18',
    name: 'LED Ceiling Light 18W',
    brand: 'Philips',
    departmentSlug: 'lighting',
    departmentName: 'Lighting',
    pricePaise: 54000,
    badgeText: 'New',
    icon: Icons.lightbulb_rounded,
    accent: WarbaColors.lighting,
    description:
        'Ultra-slim recessed LED ceiling panel with eye-comfort diffuser, 6500K cool daylight output, and surge protection up to 2.5kV.',
    highlights: {
      'Power': '18W LED',
      'Output': '6500K',
      'Warranty': '2 Years',
    },
    specs: {
      'Wattage': '18 Watts',
      'Color Temp': '6500K Cool Daylight',
      'Cutout Size': '205 mm Round',
      'Surge Guard': '2.5 kV Inbuilt',
    },
  ),
  SampleProduct(
    id: 'wt-bsh-drl18',
    sku: 'WT-BSH-DRL18',
    name: 'Cordless Drill 18V',
    brand: 'Bosch',
    departmentSlug: 'tools',
    departmentName: 'Power & Hand Tools',
    pricePaise: 629000,
    icon: Icons.construction_rounded,
    accent: WarbaColors.tools,
    description:
        'Heavy-duty 18V cordless impact drill driver with dual-speed planetary gearbox, LED work light, and twin Li-Ion battery pack.',
    highlights: {
      'Voltage': '18V Li-Ion',
      'Torque': '55 Nm',
      'Chuck': '13 mm',
    },
    specs: {
      'Battery': '18V 2.0Ah Li-Ion',
      'Max Torque': '55 Nm',
      'Chuck Capacity': '13 mm Keyless',
      'Weight': '1.6 kg',
    },
  ),
  SampleProduct(
    id: 'wt-ast-cpvc',
    sku: 'WT-AST-CPVC',
    name: 'CPVC Elbow & Tee Set',
    brand: 'Astral Pipes',
    departmentSlug: 'plumbing',
    departmentName: 'Plumbing',
    pricePaise: 0,
    priceOnEnquiry: true,
    icon: Icons.plumbing_rounded,
    accent: WarbaColors.lighting,
    description:
        'Certified Astral CPVC Pro hot & cold water elbow and tee contractor assortment kit.',
    highlights: {
      'Grade': 'SDR 11',
      'Temp': 'Up to 93°C',
      'Pack': 'Assorted',
    },
    specs: {
      'Standard': 'IS 15778 CPVC',
      'Application': 'Hot & Cold Water',
      'Brand': 'Astral Pipes',
    },
  ),
  SampleProduct(
    id: 'wt-ldr-gv2',
    sku: 'WT-LDR-GV2',
    name: 'Heavy Gate Valve 2"',
    brand: 'Leader',
    departmentSlug: 'plumbing',
    departmentName: 'Plumbing',
    pricePaise: 189000,
    inStock: false,
    badgeText: 'Out of Stock',
    icon: Icons.precision_manufacturing_rounded,
    accent: WarbaColors.inkMuted,
    description:
        'Industrial-grade 2-inch gunmetal gate valve suitable for main line water isolation.',
    highlights: {
      'Size': '2 Inch',
      'Body': 'Gunmetal',
      'Class': 'PN 16',
    },
    specs: {
      'Nominal Size': '50 mm (2 Inch)',
      'Material': 'Gunmetal',
      'Status': 'Restocking soon',
    },
  ),
];

class SampleTransaction {
  final String title;
  final String subtitle;
  final int amountPaise;
  final bool positive;
  final String status;
  final String category; // earned | redeemed | pending

  const SampleTransaction({
    required this.title,
    required this.subtitle,
    required this.amountPaise,
    required this.positive,
    required this.status,
    required this.category,
  });
}

const List<SampleTransaction> devTransactions = [
  SampleTransaction(
    title: 'Cashout Request · UPI',
    subtitle: '15 Dec 2026 · RED-2026-0842',
    amountPaise: -100000,
    positive: false,
    status: 'Processing',
    category: 'redeemed',
  ),
  SampleTransaction(
    title: 'Bill Reward Credited',
    subtitle: '12 Dec 2026 · WT/2026/1042',
    amountPaise: 18500,
    positive: true,
    status: 'Credited',
    category: 'earned',
  ),
  SampleTransaction(
    title: 'Bill Under Review',
    subtitle: '10 Dec 2026 · WT/2026/1038',
    amountPaise: 35000,
    positive: true,
    status: 'Verifying',
    category: 'pending',
  ),
  SampleTransaction(
    title: 'Bank Payout · Federal',
    subtitle: '06 Dec 2026 · RED-2026-0795',
    amountPaise: -50000,
    positive: false,
    status: 'Paid',
    category: 'redeemed',
  ),
  SampleTransaction(
    title: 'Bill Reward Credited',
    subtitle: '02 Dec 2026 · WT/2026/0994',
    amountPaise: 8500,
    positive: true,
    status: 'Credited',
    category: 'earned',
  ),
];

class SampleNotificationItem {
  final String id;
  final String title;
  final String body;
  final String time;
  final IconData icon;
  final Color accent;
  final Color softBg;
  final bool unread;

  const SampleNotificationItem({
    required this.id,
    required this.title,
    required this.body,
    required this.time,
    required this.icon,
    required this.accent,
    required this.softBg,
    required this.unread,
  });
}

const List<SampleNotificationItem> devNotifications = [
  SampleNotificationItem(
    id: 'n1',
    title: 'Bill Approved & Credited',
    body: 'Your invoice WT/2026/1042 has been verified. ₹185 added to your reward balance.',
    time: '2 hours ago',
    icon: Icons.verified_rounded,
    accent: WarbaColors.success,
    softBg: WarbaColors.successSoft,
    unread: true,
  ),
  SampleNotificationItem(
    id: 'n2',
    title: 'Cashout Request Received',
    body: 'Redemption RED-2026-0842 for ₹1,000 via UPI is queued for settlement.',
    time: 'Today, 10:15 AM',
    icon: Icons.payments_outlined,
    accent: WarbaColors.warning,
    softBg: WarbaColors.warningSoft,
    unread: true,
  ),
  SampleNotificationItem(
    id: 'n3',
    title: 'Astral CPVC Plumber Bonus',
    body: 'Earn 1.5x loyalty points on Astral CPVC pipes and brass valves this week at Pullaloor.',
    time: 'Yesterday',
    icon: Icons.local_offer_outlined,
    accent: WarbaColors.info,
    softBg: WarbaColors.infoSoft,
    unread: true,
  ),
  SampleNotificationItem(
    id: 'n4',
    title: 'Welcome to WARBA Rewards',
    body: 'Your Plumber account has been approved. Start uploading purchase bills to earn cash rewards.',
    time: '01 Dec 2026',
    icon: Icons.stars_rounded,
    accent: WarbaColors.primary,
    softBg: WarbaColors.primarySoft,
    unread: false,
  ),
];
