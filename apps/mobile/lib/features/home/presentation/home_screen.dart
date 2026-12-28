import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/motion/flagship_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_logo.dart';

const _bannerPalettes = <List<Color>>[
  [Color(0xFF7B131E), Color(0xFF9A3412), Color(0xFFB45309)],
  [Color(0xFF0F766E), Color(0xFF0E7490), Color(0xFF1E3A8A)],
  [Color(0xFF312E81), Color(0xFF6D28D9), Color(0xFF881337)],
];

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    final wallet =
        ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final liveBanners = ref.watch(liveBannersProvider).valueOrNull ?? const [];
    final notifications =
        ref.watch(liveNotificationsProvider).valueOrNull ?? const [];
    final unreadNotifications = notifications.where((n) => !n.read).length;
    final liveProductsRaw =
        ref.watch(liveProductsProvider).valueOrNull ?? const [];
    final liveProducts = liveProductsRaw
        .map(
          (lp) => SampleProduct(
            id: lp.id,
            sku: lp.sku,
            name: lp.name,
            brand: lp.brand,
            departmentSlug: lp.category.toLowerCase(),
            departmentName: lp.category,
            pricePaise: (lp.price * 100).round(),
            inStock: lp.inStock,
            badgeText: lp.inStock ? null : 'Out of Stock',
            icon: Icons.inventory_2_outlined,
            accent: WarbaColors.primary,
            imageUrl: lp.imageUrl,
            description: '${lp.brand} · ${lp.category}',
            highlights: {'Unit': lp.unit, 'Brand': lp.brand},
            specs: lp.specs.isEmpty
                ? {'Category': lp.category, 'Brand': lp.brand}
                : lp.specs,
          ),
        )
        .toList();

    final isMarketingStaff = profile?.isMarketingStaff ?? false;
    final firstName = (profile?.fullName ??
            (isMarketingStaff ? 'Employee' : 'Plumber'))
        .trim()
        .split(' ')
        .first;
    final locationLabel = [profile?.city, profile?.district]
        .where((s) => s != null && s.isNotEmpty)
        .join(', ');
    final initials = (profile?.fullName ?? 'WT')
        .trim()
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s[0].toUpperCase())
        .join();
    final photoUrl = (profile?.photoUrl ?? '').trim();
    ImageProvider? avatarProvider;
    if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
      avatarProvider = NetworkImage(photoUrl);
    } else if (photoUrl.startsWith('data:image') && photoUrl.contains(',')) {
      try {
        avatarProvider = MemoryImage(base64Decode(photoUrl.split(',').last));
      } catch (_) {}
    }

    final visibleBanners = liveBanners.where((b) {
      if (b.audience == 'employee') return isMarketingStaff;
      if (b.audience == 'plumber') return !isMarketingStaff;
      return true;
    }).toList();

    final slides = List<ParallaxBannerData>.generate(visibleBanners.length, (i) {
      final b = visibleBanners[i];
      return ParallaxBannerData(
        badge: 'WARBA Live Offer',
        title: b.title,
        subtitle: b.subtitle,
        cta: b.ctaLabel,
        route: '/products',
        watermarkIcon: Icons.local_offer_rounded,
        gradient: _bannerPalettes[i % _bannerPalettes.length],
        imageUrl: b.imageUrl,
      );
    });
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      body: WarbaLatticeBackground(
        child: SafeArea(
          child: RefreshIndicator(
            color: WarbaColors.primary,
            onRefresh: () async =>
                Future<void>.delayed(const Duration(milliseconds: 350)),
            child: CustomScrollView(
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                  sliver: SliverToBoxAdapter(
                    child: StaggeredEntrance(
                      index: 0,
                      child: Row(
                        children: [
                          const WarbaEmblem(size: 42, elevatedCard: true),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Welcome, $firstName',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 15.5,
                                    fontWeight: FontWeight.w900,
                                    color: WarbaColors.inkPrimary,
                                  ),
                                ),
                                Text(
                                  '${locationLabel.isNotEmpty ? locationLabel : 'Muttanchery Road, Pullaloor'} · ${isMarketingStaff ? 'Employee' : 'Registered Plumber'}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                    color: WarbaColors.inkSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          IconButton.filledTonal(
                            onPressed: () => context.push('/notifications'),
                            style: IconButton.styleFrom(
                                backgroundColor: Colors.white),
                            icon: Badge(
                              isLabelVisible: unreadNotifications > 0,
                              label: Text('$unreadNotifications'),
                              backgroundColor: WarbaColors.primary,
                              child: const Icon(Icons.notifications_none_rounded,
                                  color: WarbaColors.inkPrimary),
                            ),
                          ),
                          const SizedBox(width: 6),
                          GestureDetector(
                            onTap: () => context.go('/profile'),
                            child: CircleAvatar(
                              radius: 19,
                              backgroundColor: WarbaColors.primary,
                              backgroundImage: avatarProvider,
                              child: avatarProvider == null
                                  ? Text(
                                      initials.isEmpty ? 'WT' : initials,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 12,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    )
                                  : null,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                // Search Bar
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                  sliver: SliverToBoxAdapter(
                    child: StaggeredEntrance(
                      index: 1,
                      child: AnimatedSearchBar(
                        hintText: 'Search pipes, lights, paints, tools...',
                        onChanged: (q) {
                          if (q.trim().length >= 3) {
                            context.go('/products');
                          }
                        },
                        onFilterTap: () => context.go('/products'),
                      ),
                    ),
                  ),
                ),

                // Scroll-Linked Parallax Promotional Carousel (100% Live Firestore)
                if (slides.isNotEmpty)
                  SliverToBoxAdapter(
                    child: StaggeredEntrance(
                      index: 2,
                      child: ParallaxPromoCarousel(
                        slides: slides,
                        onNavigate: (route) => context.go(route),
                      ),
                    ),
                  ),

                // Signature Animated Loyalty Wallet Card
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                  sliver: SliverToBoxAdapter(
                    child: StaggeredEntrance(
                      index: 3,
                      child: AnimatedWalletCard(
                        headerLabel: 'AVAILABLE REWARDS',
                        availablePaise: wallet.availablePaise,
                        pendingPaise: wallet.pendingPaise,
                        reservedPaise: wallet.reservedPaise,
                        subtitleText: isMarketingStaff
                            ? '0.25% loyalty cash on verified sales & activities'
                            : 'Up to 1% loyalty cash on verified ESTIMATE bills',
                        progressLabel: wallet.availablePaise >= 50000
                            ? 'Cashout ready (₹500+ unlocked)'
                            : 'Min. cashout target: ₹500',
                        progress: (wallet.availablePaise / 50000).clamp(0.0, 1.0),
                        showPrimaryButton: !isMarketingStaff,
                        rewardRateBadge:
                            isMarketingStaff ? '0.25% Reward' : '1% Reward',
                        onPrimaryTap: () => context.go('/bills'),
                        onSecondaryTap: () => context.push('/rewards/redeem'),
                      ),
                    ),
                  ),
                ),

                // Plumber Quick Action Dock
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                  sliver: SliverToBoxAdapter(
                    child: StaggeredEntrance(
                      index: 4,
                      child: Row(
                        children: [
                          if (!isMarketingStaff) ...[
                            Expanded(
                              child: _QuickActionPill(
                                icon: Icons.upload_file_rounded,
                                label: 'Upload Bill',
                                color: WarbaColors.primary,
                                bg: WarbaColors.primarySoft,
                                onTap: () => context.go('/bills'),
                              ),
                            ),
                            const SizedBox(width: 8),
                          ],
                          Expanded(
                            child: _QuickActionPill(
                              icon: Icons.payments_outlined,
                              label: 'Cashout',
                              color: WarbaColors.success,
                              bg: WarbaColors.successSoft,
                              onTap: () => context.push('/rewards/redeem'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _QuickActionPill(
                              icon: Icons.badge_rounded,
                              label: isMarketingStaff
                                  ? 'My ID Card'
                                  : 'Privilege Card',
                              color: WarbaColors.info,
                              bg: WarbaColors.infoSoft,
                              onTap: () => context.push('/privilege-card'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                // Shop by Category
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 22, 16, 10),
                  sliver: SliverToBoxAdapter(
                    child: SectionHeader(
                      title: 'Shop by Category',
                      actionLabel: 'View All',
                      onAction: () => context.go('/products'),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  sliver: SliverGrid(
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 4,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 0.88,
                    ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) {
                        if (index == 7) {
                          return _AnimatedCategoryChip(
                            label: 'All',
                            icon: Icons.grid_view_rounded,
                            accent: WarbaColors.primary,
                            softBg: WarbaColors.primarySoft,
                            onTap: () => context.go('/products'),
                          );
                        }
                        final dept = warbaDepartments[index];
                        return _AnimatedCategoryChip(
                          label: dept.name.split(' ').first,
                          icon: dept.icon,
                          accent: dept.accent,
                          softBg: dept.softBg,
                          onTap: () =>
                              context.push('/products/category/${dept.slug}'),
                        );
                      },
                      childCount: 8,
                    ),
                  ),
                ),

                // Featured Products
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 22, 16, 10),
                  sliver: SliverToBoxAdapter(
                    child: SectionHeader(
                      title: 'Featured Products',
                      actionLabel: 'See All',
                      onAction: () => context.push('/products/category/plumbing'),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  sliver: liveProducts.isEmpty
                      ? SliverToBoxAdapter(
                          child: AnimatedPremiumCard(
                            padding: const EdgeInsets.all(20),
                            borderRadius: BorderRadius.circular(20),
                            child: const Column(
                              children: [
                                Icon(Icons.inventory_2_outlined,
                                    size: 32, color: WarbaColors.inkSecondary),
                                SizedBox(height: 8),
                                Text(
                                  'Live Catalogue Ready',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 14,
                                  ),
                                ),
                                SizedBox(height: 4),
                                Text(
                                  'Products published from WARBA Super Admin will appear here automatically.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: WarbaColors.inkSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        )
                      : SliverGrid(
                          gridDelegate:
                              const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            mainAxisSpacing: 12,
                            crossAxisSpacing: 12,
                            childAspectRatio: 0.67,
                          ),
                          delegate: SliverChildBuilderDelegate(
                            (context, i) {
                              final p = liveProducts[i];
                              return AnimatedProductCard(
                                product: p,
                                onTap: () => context.push('/products/${p.id}'),
                              );
                            },
                            childCount: liveProducts.length > 4
                                ? 4
                                : liveProducts.length,
                          ),
                        ),
                ),

                // WhatsApp Support Card + Bottom Safe Space
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 20, 16, 112),
                  sliver: SliverToBoxAdapter(
                    child: AnimatedPremiumCard(
                      color: WarbaColors.plumbingSoft,
                      border: Border.all(
                          color: WarbaColors.plumbing.withValues(alpha: 0.2)),
                      onTap: () => launchWhatsAppEnquiry(
                        message:
                            'Hello WARBA TRADERS, I need help finding a product.',
                      ),
                      child: const Row(
                        children: [
                          CircleAvatar(
                            backgroundColor: Colors.white,
                            child: Icon(Icons.support_agent_rounded,
                                color: WarbaColors.success),
                          ),
                          SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Need help finding a product?',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 13,
                                    color: WarbaColors.inkPrimary,
                                  ),
                                ),
                                Text(
                                  'Pullaloor, Calicut · +91 9746 22 33 11',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: WarbaColors.inkSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          StatusPill(
                            label: 'WhatsApp',
                            fg: WarbaColors.success,
                            bg: Colors.white,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _QuickActionPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final Color bg;
  final VoidCallback onTap;

  const _QuickActionPill({
    required this.icon,
    required this.label,
    required this.color,
    required this.bg,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedPremiumCard(
      onTap: onTap,
      padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 10),
      borderRadius: BorderRadius.circular(16),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(9),
            ),
            child: Icon(icon, size: 16, color: color),
          ),
          const SizedBox(width: 7),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: WarbaColors.inkPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AnimatedCategoryChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color accent;
  final Color softBg;
  final VoidCallback onTap;

  const _AnimatedCategoryChip({
    required this.label,
    required this.icon,
    required this.accent,
    required this.softBg,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedPremiumCard(
      onTap: onTap,
      color: softBg,
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: accent.withValues(alpha: 0.16)),
      boxShadow: const [],
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, size: 20, color: accent),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: accent,
              fontSize: 11,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}
