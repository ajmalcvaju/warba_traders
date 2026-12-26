import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';

class ProductListingScreen extends ConsumerStatefulWidget {
  final String categorySlug;
  final bool isRootTab;

  const ProductListingScreen({
    super.key,
    required this.categorySlug,
    this.isRootTab = false,
  });

  @override
  ConsumerState<ProductListingScreen> createState() =>
      _ProductListingScreenState();
}

class _ProductListingScreenState extends ConsumerState<ProductListingScreen> {
  late String _selectedCategory;
  bool _inStockOnly = false;
  String _search = '';
  String _sortBy = 'Popular';
  String _selectedBrand = 'All';
  String _priceBand = 'Any';

  static const _priceBands = [
    'Any',
    'Under ₹100',
    '₹100 – ₹500',
    '₹500 – ₹2,000',
    '₹2,000+',
  ];

  static const _sortOptions = [
    'Popular',
    'Price: Low to High',
    'Price: High to Low',
    'Name: A–Z',
  ];

  @override
  void initState() {
    super.initState();
    _selectedCategory = widget.categorySlug.trim().isEmpty
        ? 'all'
        : widget.categorySlug.toLowerCase();
  }

  @override
  void didUpdateWidget(covariant ProductListingScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.categorySlug != widget.categorySlug) {
      _selectedCategory = widget.categorySlug.trim().isEmpty
          ? 'all'
          : widget.categorySlug.toLowerCase();
      _selectedBrand = 'All';
    }
  }

  bool _matchesCategorySlug(String categoryRaw, String slugRaw, String nameRaw) {
    final slug = slugRaw.toLowerCase();
    if (slug == 'all' || slug.isEmpty) return true;
    final cat = categoryRaw.toLowerCase();
    final name = nameRaw.toLowerCase();
    if (cat == slug || cat == name) return true;
    switch (slug) {
      case 'plumbing':
        return cat.contains('plumb') ||
            cat.contains('pipe') ||
            cat.contains('tank');
      case 'electrical':
        return cat.contains('electr') ||
            cat.contains('wire') ||
            cat.contains('switch');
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
  }

  bool _matchesPriceBand(int pricePaise) {
    final rupees = pricePaise / 100.0;
    switch (_priceBand) {
      case 'Under ₹100':
        return rupees < 100;
      case '₹100 – ₹500':
        return rupees >= 100 && rupees <= 500;
      case '₹500 – ₹2,000':
        return rupees > 500 && rupees <= 2000;
      case '₹2,000+':
        return rupees > 2000;
      default:
        return true;
    }
  }

  int _countForCategory(List<LiveProductItem> all, String slug, String name) {
    if (slug == 'all') return all.length;
    return all.where((p) => _matchesCategorySlug(p.category, slug, name)).length;
  }

  DepartmentItem _departmentForCategory(String category) {
    final cat = category.toLowerCase();
    for (final d in warbaDepartments) {
      if (_matchesCategorySlug(cat, d.slug, d.name)) return d;
    }
    return warbaDepartments.first;
  }

  int get _activeFilterCount {
    var count = 0;
    if (_selectedBrand != 'All') count++;
    if (_priceBand != 'Any') count++;
    if (_inStockOnly) count++;
    if (_sortBy != 'Popular') count++;
    return count;
  }

  void _resetAllFilters() {
    setState(() {
      _search = '';
      _selectedBrand = 'All';
      _priceBand = 'Any';
      _inStockOnly = false;
      _sortBy = 'Popular';
    });
  }

  void _openFilterSheet(
    List<LiveProductItem> allProducts,
    List<String> availableBrands,
  ) {
    final visibleDepts =
        warbaDepartments.where((d) => d.slug != 'tools').toList();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          return SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 22),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: WarbaColors.border,
                        borderRadius: BorderRadius.circular(99),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Filter & Sort Products',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      TextButton(
                        onPressed: () {
                          setSheetState(() {
                            _selectedCategory = 'all';
                            _selectedBrand = 'All';
                            _priceBand = 'Any';
                            _inStockOnly = false;
                            _sortBy = 'Popular';
                          });
                          setState(() {});
                        },
                        child: const Text(
                          'Reset All',
                          style: TextStyle(
                            color: WarbaColors.primary,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Category',
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      ChoiceChip(
                        label: Text('All (${allProducts.length})'),
                        selected: _selectedCategory == 'all',
                        selectedColor: WarbaColors.primarySoft,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: _selectedCategory == 'all'
                              ? WarbaColors.primary
                              : WarbaColors.inkPrimary,
                        ),
                        onSelected: (_) {
                          setSheetState(() {
                            _selectedCategory = 'all';
                            _selectedBrand = 'All';
                          });
                          setState(() {});
                        },
                      ),
                      ...visibleDepts.map((d) {
                        final count =
                            _countForCategory(allProducts, d.slug, d.name);
                        final selected = _selectedCategory == d.slug;
                        return ChoiceChip(
                          label: Text('${d.name.split(' ').first} ($count)'),
                          selected: selected,
                          selectedColor: d.softBg,
                          labelStyle: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 12,
                            color: selected ? d.accent : WarbaColors.inkPrimary,
                          ),
                          onSelected: (_) {
                            setSheetState(() {
                              _selectedCategory = d.slug;
                              _selectedBrand = 'All';
                            });
                            setState(() {});
                          },
                        );
                      }),
                    ],
                  ),
                  if (availableBrands.length > 1) ...[
                    const SizedBox(height: 16),
                    const Text(
                      'Brand',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: WarbaColors.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: availableBrands.map((brand) {
                        final selected = _selectedBrand == brand;
                        return ChoiceChip(
                          label: Text(brand),
                          selected: selected,
                          selectedColor: WarbaColors.primarySoft,
                          labelStyle: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 12,
                            color: selected
                                ? WarbaColors.primary
                                : WarbaColors.inkPrimary,
                          ),
                          onSelected: (_) {
                            setSheetState(() => _selectedBrand = brand);
                            setState(() {});
                          },
                        );
                      }).toList(),
                    ),
                  ],
                  const SizedBox(height: 16),
                  const Text(
                    'Price Range',
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _priceBands.map((band) {
                      final selected = _priceBand == band;
                      return ChoiceChip(
                        label: Text(band),
                        selected: selected,
                        selectedColor: WarbaColors.primarySoft,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: selected
                              ? WarbaColors.primary
                              : WarbaColors.inkPrimary,
                        ),
                        onSelected: (_) {
                          setSheetState(() => _priceBand = band);
                          setState(() {});
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Sort By',
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _sortOptions.map((s) {
                      final selected = _sortBy == s;
                      return ChoiceChip(
                        label: Text(s),
                        selected: selected,
                        selectedColor: WarbaColors.primarySoft,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: selected
                              ? WarbaColors.primary
                              : WarbaColors.inkPrimary,
                        ),
                        onSelected: (_) {
                          setSheetState(() => _sortBy = s);
                          setState(() {});
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 10),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text(
                      'In Stock Only',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                      ),
                    ),
                    value: _inStockOnly,
                    activeThumbColor: WarbaColors.primary,
                    onChanged: (v) {
                      setSheetState(() => _inStockOnly = v);
                      setState(() {});
                    },
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      child: const Text('Apply Filters'),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isAll = _selectedCategory == 'all';
    final visibleDepts =
        warbaDepartments.where((d) => d.slug != 'tools').toList();
    final dept = warbaDepartments.firstWhere(
      (d) => d.slug == _selectedCategory,
      orElse: () => warbaDepartments.first,
    );
    final headerTitle = isAll ? 'Products' : dept.name;

    final liveProducts = ref.watch(liveProductsProvider).valueOrNull ?? const [];
    final categoryFiltered = liveProducts
        .where(
          (lp) => _matchesCategorySlug(lp.category, _selectedCategory, dept.name),
        )
        .toList();

    final availableBrands = <String>[
      'All',
      ...categoryFiltered
          .map((p) => p.brand.trim())
          .where((b) => b.isNotEmpty)
          .toSet()
          .toList()
        ..sort((a, b) => a.toLowerCase().compareTo(b.toLowerCase())),
    ];
    final effectiveBrand =
        availableBrands.contains(_selectedBrand) ? _selectedBrand : 'All';

    final mappedLive = categoryFiltered.map((lp) {
      final itemDept = _departmentForCategory(lp.category);
      return SampleProduct(
        id: lp.id,
        sku: lp.sku,
        name: lp.name,
        brand: lp.brand,
        departmentSlug: itemDept.slug,
        departmentName: lp.category,
        pricePaise: (lp.price * 100).round(),
        inStock: lp.inStock,
        badgeText: lp.inStock ? null : 'Out of Stock',
        icon: itemDept.icon,
        accent: itemDept.accent,
        imageUrl: lp.imageUrl,
        description: '${lp.brand} · ${lp.category}',
        highlights: {'Unit': lp.unit, 'Brand': lp.brand},
        specs: lp.specs.isEmpty
            ? {'Category': lp.category, 'Brand': lp.brand}
            : lp.specs,
      );
    }).toList();

    final items = mappedLive.where((p) {
      final q = _search.trim().toLowerCase();
      final matchesSearch = q.isEmpty ||
          p.name.toLowerCase().contains(q) ||
          p.brand.toLowerCase().contains(q) ||
          p.departmentName.toLowerCase().contains(q) ||
          p.sku.toLowerCase().contains(q);
      final matchesBrand = effectiveBrand == 'All' ||
          p.brand.trim().toLowerCase() == effectiveBrand.toLowerCase();
      final matchesPrice = _matchesPriceBand(p.pricePaise);
      final matchesStock = !_inStockOnly || p.inStock;
      return matchesSearch && matchesBrand && matchesPrice && matchesStock;
    }).toList();

    if (_sortBy == 'Price: Low to High') {
      items.sort((a, b) => a.pricePaise.compareTo(b.pricePaise));
    } else if (_sortBy == 'Price: High to Low') {
      items.sort((a, b) => b.pricePaise.compareTo(a.pricePaise));
    } else if (_sortBy == 'Name: A–Z') {
      items.sort((a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()));
    }

    final uniqueBrands = categoryFiltered
        .map((p) => p.brand.trim())
        .where((b) => b.isNotEmpty)
        .toSet()
        .take(3)
        .toList();
    final brandsHeadline = uniqueBrands.isNotEmpty
        ? uniqueBrands.join(', ')
        : 'WARBA TRADERS · $headerTitle';

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        automaticallyImplyLeading: !widget.isRootTab,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(headerTitle, style: const TextStyle(fontSize: 17)),
            Text(
              '${items.length} ${items.length == 1 ? 'live item' : 'live items'}',
              style:
                  const TextStyle(fontSize: 11, color: WarbaColors.inkSecondary),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: Center(
              child: StatusPill(
                label: '${liveProducts.length} Total',
                fg: WarbaColors.primary,
                bg: WarbaColors.primarySoft,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(16, 12, 16, widget.isRootTab ? 110 : 28),
        children: [
          // Dynamic Brand & Reward Info Strip
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isAll ? WarbaColors.primarySoft : dept.softBg,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  backgroundColor: Colors.white,
                  child: Icon(
                    isAll ? Icons.inventory_2_rounded : dept.icon,
                    color: isAll ? WarbaColors.primary : dept.accent,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        brandsHeadline,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 13,
                          color: isAll ? WarbaColors.primary : dept.accent,
                        ),
                      ),
                      const Text(
                        'Earn 1% cash reward on every verified bill',
                        style: TextStyle(
                          fontSize: 11,
                          color: WarbaColors.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  label: '1% Back',
                  fg: isAll ? WarbaColors.primary : dept.accent,
                  bg: Colors.white,
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Search Bar with Filter Sheet Button
          AnimatedSearchBar(
            hintText: 'Search pipes, valves, switches, paints...',
            onChanged: (v) => setState(() => _search = v),
            onFilterTap: () => _openFilterSheet(liveProducts, availableBrands),
          ),
          const SizedBox(height: 12),

          // Horizontal Category Selector Strip
          SizedBox(
            height: 38,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                _CategoryFilterPill(
                  label: 'All (${liveProducts.length})',
                  icon: Icons.grid_view_rounded,
                  selected: _selectedCategory == 'all',
                  accent: WarbaColors.primary,
                  onTap: () => setState(() {
                    _selectedCategory = 'all';
                    _selectedBrand = 'All';
                  }),
                ),
                const SizedBox(width: 8),
                ...visibleDepts.map((d) {
                  final count =
                      _countForCategory(liveProducts, d.slug, d.name);
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: _CategoryFilterPill(
                      label: '${d.name.split(' ').first} ($count)',
                      icon: d.icon,
                      selected: _selectedCategory == d.slug,
                      accent: d.accent,
                      onTap: () => setState(() {
                        _selectedCategory = d.slug;
                        _selectedBrand = 'All';
                      }),
                    ),
                  );
                }),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Quick Filter & Sort Chips Row
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                ActionChip(
                  avatar: Icon(
                    Icons.tune_rounded,
                    size: 16,
                    color: _activeFilterCount > 0
                        ? WarbaColors.primary
                        : WarbaColors.inkPrimary,
                  ),
                  label: Text(
                    _activeFilterCount > 0
                        ? 'Filters ($_activeFilterCount)'
                        : 'Filters',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: _activeFilterCount > 0
                          ? WarbaColors.primary
                          : WarbaColors.inkPrimary,
                    ),
                  ),
                  backgroundColor: _activeFilterCount > 0
                      ? WarbaColors.primarySoft
                      : Colors.white,
                  side: BorderSide(
                    color: _activeFilterCount > 0
                        ? WarbaColors.primary.withValues(alpha: 0.35)
                        : WarbaColors.border,
                  ),
                  onPressed: () =>
                      _openFilterSheet(liveProducts, availableBrands),
                ),
                const SizedBox(width: 8),
                ActionChip(
                  label: Text(
                    'Sort: $_sortBy',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  backgroundColor: Colors.white,
                  side: const BorderSide(color: WarbaColors.border),
                  onPressed: () =>
                      _openFilterSheet(liveProducts, availableBrands),
                ),
                if (effectiveBrand != 'All') ...[
                  const SizedBox(width: 8),
                  InputChip(
                    label: Text(
                      effectiveBrand,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: WarbaColors.primary,
                      ),
                    ),
                    backgroundColor: WarbaColors.primarySoft,
                    deleteIconColor: WarbaColors.primary,
                    onDeleted: () => setState(() => _selectedBrand = 'All'),
                  ),
                ],
                if (_priceBand != 'Any') ...[
                  const SizedBox(width: 8),
                  InputChip(
                    label: Text(
                      _priceBand,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: WarbaColors.primary,
                      ),
                    ),
                    backgroundColor: WarbaColors.primarySoft,
                    deleteIconColor: WarbaColors.primary,
                    onDeleted: () => setState(() => _priceBand = 'Any'),
                  ),
                ],
                if (_activeFilterCount > 0 || _search.isNotEmpty) ...[
                  const SizedBox(width: 8),
                  TextButton(
                    onPressed: _resetAllFilters,
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      minimumSize: Size.zero,
                    ),
                    child: const Text(
                      'Clear',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: WarbaColors.primary,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),

          if (items.isEmpty)
            AnimatedEmptyState(
              icon: (_search.isNotEmpty || _activeFilterCount > 0)
                  ? Icons.search_off_rounded
                  : (isAll ? Icons.inventory_2_outlined : dept.icon),
              title: (_search.isNotEmpty || _activeFilterCount > 0)
                  ? 'No matching products'
                  : 'No $headerTitle products yet',
              message: (_search.isNotEmpty || _activeFilterCount > 0)
                  ? 'Try clearing your search or filters to see more products.'
                  : 'Products added under $headerTitle will appear here automatically. Need an item right now? Enquire on WhatsApp.',
              actionLabel: (_search.isNotEmpty || _activeFilterCount > 0)
                  ? 'Reset Filters'
                  : 'Enquire on WhatsApp',
              onAction: () {
                if (_search.isNotEmpty || _activeFilterCount > 0) {
                  _resetAllFilters();
                } else {
                  launchWhatsAppEnquiry(
                    message:
                        'Hello WARBA TRADERS, I would like to enquire about $headerTitle products.',
                  );
                }
              },
            )
          else
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: items.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 0.66,
              ),
              itemBuilder: (context, i) => AnimatedProductCard(
                product: items[i],
                onTap: () => context.push('/products/${items[i].id}'),
              ),
            ),
        ],
      ),
    );
  }
}

class _CategoryFilterPill extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final Color accent;
  final VoidCallback onTap;

  const _CategoryFilterPill({
    required this.label,
    required this.icon,
    required this.selected,
    required this.accent,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? accent : Colors.white,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: selected ? accent : WarbaColors.border,
          ),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: accent.withValues(alpha: 0.22),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 14,
              color: selected ? Colors.white : accent,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: selected ? Colors.white : WarbaColors.inkPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
