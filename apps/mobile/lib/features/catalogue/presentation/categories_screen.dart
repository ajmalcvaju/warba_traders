import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';

class CategoriesScreen extends ConsumerStatefulWidget {
  const CategoriesScreen({super.key});

  @override
  ConsumerState<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends ConsumerState<CategoriesScreen> {
  String _query = '';

  int _countForDepartment(
      List<LiveProductItem> products, String slugRaw, String nameRaw) {
    final slug = slugRaw.toLowerCase();
    final name = nameRaw.toLowerCase();
    return products.where((p) {
      final cat = p.category.toLowerCase();
      if (cat == slug || cat == name) return true;
      switch (slug) {
        case 'plumbing':
          return cat.contains('plumb') ||
              cat.contains('pipe') ||
              cat.contains('tank');
        case 'electrical':
          return cat.contains('electr') || cat.contains('wire');
        case 'sanitary':
          return cat.contains('sanitar') || cat.contains('cp');
        case 'hardware':
          return cat.contains('hardware') || cat.contains('lock');
        case 'lighting':
          return cat.contains('light') || cat.contains('led');
        case 'paints':
          return cat.contains('paint') ||
              cat.contains('putty') ||
              cat.contains('tile');
        case 'tools':
          return cat.contains('tool');
        default:
          return cat.contains(slug);
      }
    }).length;
  }

  DepartmentItem _departmentForCategory(String category) {
    final cat = category.toLowerCase();
    for (final d in warbaDepartments) {
      if (cat.contains(d.slug) || cat.contains(d.name.toLowerCase())) {
        return d;
      }
    }
    return warbaDepartments.first;
  }

  @override
  Widget build(BuildContext context) {
    final liveProducts =
        ref.watch(liveProductsProvider).valueOrNull ?? const [];
    final q = _query.trim().toLowerCase();

    final gridDepts = warbaDepartments
        .where((d) =>
            d.slug != 'tools' &&
            (q.isEmpty || d.name.toLowerCase().contains(q)))
        .toList();

    final matchingProducts = liveProducts.where((p) {
      if (q.isEmpty) return true;
      return p.name.toLowerCase().contains(q) ||
          p.brand.toLowerCase().contains(q) ||
          p.category.toLowerCase().contains(q) ||
          p.sku.toLowerCase().contains(q);
    }).toList();

    final mappedProducts = matchingProducts.map((lp) {
      final dept = _departmentForCategory(lp.category);
      return SampleProduct(
        id: lp.id,
        sku: lp.sku,
        name: lp.name,
        brand: lp.brand,
        departmentSlug: dept.slug,
        departmentName: lp.category,
        pricePaise: (lp.price * 100).round(),
        inStock: true,
        icon: dept.icon,
        accent: dept.accent,
        imageUrl: lp.imageUrl,
        description: '${lp.brand} · ${lp.category}',
        highlights: {'Unit': lp.unit, 'Brand': lp.brand},
        specs: lp.specs.isEmpty
            ? {'Category': lp.category, 'Brand': lp.brand}
            : lp.specs,
      );
    }).toList();

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Product Categories'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Center(
              child: StatusPill(
                label:
                    '${liveProducts.length} ${liveProducts.length == 1 ? 'Product' : 'Products'}',
                fg: WarbaColors.info,
                bg: WarbaColors.infoSoft,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 110),
        children: [
          AnimatedSearchBar(
            hintText: 'Search pipes, valves, lights, paints...',
            onChanged: (v) => setState(() => _query = v),
          ),
          const SizedBox(height: 16),
          if (gridDepts.isNotEmpty) ...[
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: gridDepts.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 1.28,
              ),
              itemBuilder: (context, i) {
                final d = gridDepts[i];
                final count = _countForDepartment(liveProducts, d.slug, d.name);
                return StaggeredEntrance(
                  index: i,
                  child: AnimatedPremiumCard(
                    onTap: () => context.push('/products/category/${d.slug}'),
                    padding: EdgeInsets.zero,
                    borderRadius: BorderRadius.circular(22),
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [d.softBg, Colors.white],
                    ),
                    border: Border.all(
                      color: d.accent.withValues(alpha: count > 0 ? 0.34 : 0.18),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(21),
                      child: Stack(
                        children: [
                          Positioned(
                            right: -12,
                            bottom: -14,
                            child: Icon(
                              d.icon,
                              size: 72,
                              color: d.accent.withValues(alpha: 0.10),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Container(
                                      width: 40,
                                      height: 40,
                                      decoration: BoxDecoration(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(13),
                                        boxShadow: [
                                          BoxShadow(
                                            color: d.accent
                                                .withValues(alpha: 0.14),
                                            blurRadius: 10,
                                            offset: const Offset(0, 4),
                                          ),
                                        ],
                                      ),
                                      child: Icon(d.icon,
                                          color: d.accent, size: 21),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: count > 0
                                            ? d.accent.withValues(alpha: 0.12)
                                            : Colors.white.withValues(alpha: 0.8),
                                        borderRadius:
                                            BorderRadius.circular(999),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text(
                                            '$count',
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.w900,
                                              color: count > 0
                                                  ? d.accent
                                                  : WarbaColors.inkMuted,
                                            ),
                                          ),
                                          const SizedBox(width: 2),
                                          Icon(
                                            Icons.arrow_forward_rounded,
                                            size: 13,
                                            color: d.accent,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      d.name,
                                      style: TextStyle(
                                        fontSize: 15.5,
                                        fontWeight: FontWeight.w900,
                                        color: d.accent,
                                      ),
                                    ),
                                    Text(
                                      count == 0
                                          ? 'Coming soon'
                                          : '$count ${count == 1 ? 'product' : 'products'} available',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: WarbaColors.inkSecondary,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ],

          // Live Products Showcase right below Categories
          if (mappedProducts.isNotEmpty) ...[
            const SizedBox(height: 22),
            SectionHeader(
              title: q.isEmpty
                  ? 'All Products (${mappedProducts.length})'
                  : 'Search Results (${mappedProducts.length})',
              actionLabel: 'Browse All',
              onAction: () => context.push('/products/category/all'),
            ),
            const SizedBox(height: 12),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: mappedProducts.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 0.72,
              ),
              itemBuilder: (context, i) {
                final product = mappedProducts[i];
                return StaggeredEntrance(
                  index: i + 6,
                  child: AnimatedProductCard(
                    product: product,
                    onTap: () => context.push('/products/${product.id}'),
                  ),
                );
              },
            ),
          ] else if (gridDepts.isEmpty) ...[
            AnimatedEmptyState(
              icon: Icons.search_off_rounded,
              title: 'No matching products',
              message: 'Try searching Plumbing, PVC, Ball Valve, or Paints.',
              actionLabel: 'Clear Search',
              onAction: () => setState(() => _query = ''),
            ),
          ],
        ],
      ),
    );
  }
}
