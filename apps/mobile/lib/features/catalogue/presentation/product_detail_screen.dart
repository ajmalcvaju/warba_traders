import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  final String productId;
  const ProductDetailScreen({super.key, required this.productId});

  @override
  ConsumerState<ProductDetailScreen> createState() =>
      _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  final _galleryCtrl = PageController();
  int _activePhotoIndex = 0;
  bool _sharing = false;
  final Map<String, String> _selectedSpecChips = {};

  @override
  void dispose() {
    _galleryCtrl.dispose();
    super.dispose();
  }

  Future<void> _shareProductWithImage(
    SampleProduct product,
    List<String> galleryUrls,
  ) async {
    if (_sharing) return;
    setState(() => _sharing = true);

    final priceStr = formatInrFromPaise(product.pricePaise);
    final unit = product.highlights['Unit']?.trim();
    final priceLine =
        (unit != null && unit.isNotEmpty) ? '$priceStr / $unit' : priceStr;

    final specLines = product.specs.entries
        .map((e) => '• ${e.key}: ${e.value}')
        .join('\n');

    final caption = StringBuffer()
      ..writeln('*${product.name}*')
      ..writeln('${product.brand} · ${product.departmentName}')
      ..writeln('Barcode: ${product.sku}')
      ..writeln('Price: $priceLine')
      ..writeln(
          product.inStock ? 'Availability: In Stock' : 'Availability: On Request');
    if (specLines.isNotEmpty) {
      caption
        ..writeln()
        ..writeln('*Specifications:*')
        ..writeln(specLines);
    }
    caption
      ..writeln()
      ..write(
          'WARBA TRADERS · Muttanchery Road, Pullaloor, Calicut\nWhatsApp / Call: +91 9746 22 33 11');

    final shareText = caption.toString();

    try {
      String? targetUrl;
      if (galleryUrls.isNotEmpty) {
        final safeIdx = _activePhotoIndex.clamp(0, galleryUrls.length - 1);
        targetUrl = galleryUrls[safeIdx];
      }

      if (targetUrl != null && targetUrl.startsWith('http')) {
        final client = HttpClient()
          ..connectionTimeout = const Duration(seconds: 8);
        try {
          final request = await client.getUrl(Uri.parse(targetUrl));
          final response = await request.close();
          if (response.statusCode == 200) {
            final bytes = <int>[];
            await for (final chunk in response) {
              bytes.addAll(chunk);
            }
            if (bytes.isNotEmpty) {
              final tempDir = await getTemporaryDirectory();
              final safeSku = product.sku
                  .replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '_')
                  .toLowerCase();
              final ext =
                  targetUrl.toLowerCase().contains('.png') ? 'png' : 'jpg';
              final file = File(
                '${tempDir.path}/warba_${safeSku}_${DateTime.now().millisecondsSinceEpoch}.$ext',
              );
              await file.writeAsBytes(bytes, flush: true);
              await Share.shareXFiles(
                [XFile(file.path)],
                text: shareText,
                subject: '${product.name} — WARBA TRADERS',
              );
              return;
            }
          }
        } finally {
          client.close(force: true);
        }
      }

      await Share.share(
        shareText,
        subject: '${product.name} — WARBA TRADERS',
      );
    } catch (_) {
      await Share.share(
        shareText,
        subject: '${product.name} — WARBA TRADERS',
      );
    } finally {
      if (mounted) setState(() => _sharing = false);
    }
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

  String _buildWhatsAppMessage(SampleProduct product) {
    final selectedVariants = _selectedSpecChips.entries
        .map((e) => '${e.key}: ${e.value}')
        .join(', ');
    final variantPart =
        selectedVariants.isNotEmpty ? ' ($selectedVariants)' : '';
    return 'Hello WARBA TRADERS, I would like to enquire about ${product.name}$variantPart (Brand: ${product.brand}, Barcode: ${product.sku}).';
  }

  @override
  Widget build(BuildContext context) {
    final liveProducts =
        ref.watch(liveProductsProvider).valueOrNull ?? const [];
    final liveMatch =
        liveProducts.where((p) => p.id == widget.productId).firstOrNull;

    final dept = liveMatch != null
        ? _departmentForCategory(liveMatch.category)
        : warbaDepartments.first;

    final product = liveMatch != null
        ? SampleProduct(
            id: liveMatch.id,
            sku: liveMatch.sku,
            name: liveMatch.name,
            brand: liveMatch.brand,
            departmentSlug: dept.slug,
            departmentName: liveMatch.category,
            pricePaise: (liveMatch.price * 100).round(),
            inStock: liveMatch.inStock,
            badgeText: liveMatch.inStock ? null : 'Out of Stock',
            icon: dept.icon,
            accent: dept.accent,
            imageUrl: liveMatch.imageUrl,
            description:
                'Genuine ${liveMatch.brand} ${liveMatch.name} supplied directly from WARBA TRADERS, Pullaloor, Calicut. Suitable for residential & commercial ${liveMatch.category.toLowerCase()} installations.',
            highlights: {'Unit': liveMatch.unit, 'Brand': liveMatch.brand},
            specs: liveMatch.specs.isEmpty
                ? {'Category': liveMatch.category, 'Brand': liveMatch.brand}
                : liveMatch.specs,
          )
        : devProducts.firstWhere(
            (p) => p.id == widget.productId,
            orElse: () => devProducts.first,
          );

    final galleryUrls = liveMatch?.imageUrls ?? const <String>[];
    final unitLabel = product.highlights['Unit']?.trim() ?? 'Piece';

    final otherLiveProducts =
        liveProducts.where((p) => p.id != product.id).toList()
          ..sort((a, b) {
            final aSame = a.category.toLowerCase() ==
                product.departmentName.toLowerCase();
            final bSame = b.category.toLowerCase() ==
                product.departmentName.toLowerCase();
            if (aSame != bSame) return aSame ? -1 : 1;
            return a.name.toLowerCase().compareTo(b.name.toLowerCase());
          });
    final related = otherLiveProducts.take(4).map((lp) {
      final rDept = _departmentForCategory(lp.category);
      return SampleProduct(
        id: lp.id,
        sku: lp.sku,
        name: lp.name,
        brand: lp.brand,
        departmentSlug: rDept.slug,
        departmentName: lp.category,
        pricePaise: (lp.price * 100).round(),
        inStock: lp.inStock,
        badgeText: lp.inStock ? null : 'Out of Stock',
        icon: rDept.icon,
        accent: rDept.accent,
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
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: BoxDecoration(
            color: Colors.white,
            border: const Border(top: BorderSide(color: WarbaColors.border)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.06),
                blurRadius: 16,
                offset: const Offset(0, -4),
              ),
            ],
          ),
          child: Row(
            children: [
              SizedBox(
                height: 54,
                width: 54,
                child: OutlinedButton(
                  onPressed: () => launchUrl(
                    Uri(scheme: 'tel', path: '+919746223311'),
                  ),
                  style: OutlinedButton.styleFrom(
                    padding: EdgeInsets.zero,
                    side: const BorderSide(color: WarbaColors.border, width: 1.3),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    backgroundColor: WarbaColors.canvas,
                  ),
                  child: const Icon(
                    Icons.call_rounded,
                    color: WarbaColors.primary,
                    size: 22,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AnimatedGradientButton(
                  label: 'Enquire on WhatsApp',
                  icon: Icons.chat_rounded,
                  colors: const [Color(0xFF059669), Color(0xFF047857)],
                  onPressed: () => launchWhatsAppEnquiry(
                    message: _buildWhatsAppMessage(product),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      body: CustomScrollView(
        slivers: [
          // Premium Studio Hero Stage AppBar
          SliverAppBar(
            expandedHeight: 318,
            pinned: true,
            elevation: 0,
            backgroundColor: Colors.white,
            surfaceTintColor: Colors.white,
            leading: Padding(
              padding: const EdgeInsets.all(8),
              child: _GlassCircleButton(
                icon: Icons.arrow_back_rounded,
                onTap: () => Navigator.of(context).maybePop(),
              ),
            ),
            title: Text(
              product.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: WarbaColors.inkPrimary,
              ),
            ),
            actions: [
              Padding(
                padding: const EdgeInsets.only(right: 10),
                child: _GlassCircleButton(
                  icon: Icons.share_outlined,
                  loading: _sharing,
                  onTap: () => _shareProductWithImage(product, galleryUrls),
                ),
              ),
            ],
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.white,
                      WarbaColors.canvas.withValues(alpha: 0.65),
                    ],
                  ),
                ),
                child: SafeArea(
                  bottom: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 56, 16, 14),
                    child: Column(
                      children: [
                        Expanded(
                          child: Hero(
                            tag: 'product-hero-${product.id}',
                            child: Container(
                              width: double.infinity,
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(26),
                                border: Border.all(
                                  color: WarbaColors.border.withValues(alpha: 0.8),
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.05),
                                    blurRadius: 22,
                                    offset: const Offset(0, 8),
                                  ),
                                ],
                              ),
                              child: Stack(
                                children: [
                                  if (galleryUrls.isNotEmpty)
                                    ClipRRect(
                                      borderRadius: BorderRadius.circular(25),
                                      child: PageView.builder(
                                        controller: _galleryCtrl,
                                        itemCount: galleryUrls.length,
                                        onPageChanged: (i) =>
                                            setState(() => _activePhotoIndex = i),
                                        itemBuilder: (_, idx) {
                                          return GestureDetector(
                                            onTap: () =>
                                                showWarbaImagePreviewDialog(
                                              context,
                                              images: galleryUrls
                                                  .map((u) => NetworkImage(u))
                                                  .toList(),
                                              initialIndex: idx,
                                              title: product.name,
                                            ),
                                            child: Padding(
                                              padding: const EdgeInsets.all(14),
                                              child: Image.network(
                                                galleryUrls[idx],
                                                fit: BoxFit.contain,
                                                errorBuilder: (_, __, ___) =>
                                                    Center(
                                                  child: Icon(
                                                    product.icon,
                                                    size: 88,
                                                    color: product.accent,
                                                  ),
                                                ),
                                              ),
                                            ),
                                          );
                                        },
                                      ),
                                    )
                                  else
                                    Center(
                                      child: Icon(
                                        product.icon,
                                        size: 88,
                                        color: product.accent,
                                      ),
                                    ),
                                  // Top-left Stock Badge
                                  Positioned(
                                    top: 12,
                                    left: 12,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 5,
                                      ),
                                      decoration: BoxDecoration(
                                        color: product.inStock
                                            ? WarbaColors.successSoft
                                            : WarbaColors.dangerSoft,
                                        borderRadius: BorderRadius.circular(999),
                                        border: Border.all(
                                          color: (product.inStock
                                                  ? WarbaColors.success
                                                  : WarbaColors.danger)
                                              .withValues(alpha: 0.28),
                                        ),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            product.inStock
                                                ? Icons.check_circle_rounded
                                                : Icons.remove_circle_outline_rounded,
                                            size: 13,
                                            color: product.inStock
                                                ? WarbaColors.success
                                                : WarbaColors.danger,
                                          ),
                                          const SizedBox(width: 4),
                                          Text(
                                            product.inStock
                                                ? 'In Stock'
                                                : 'Out of Stock',
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.w800,
                                              color: product.inStock
                                                  ? WarbaColors.success
                                                  : WarbaColors.danger,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                  // Bottom-left Gallery Counter
                                  if (galleryUrls.length > 1)
                                    Positioned(
                                      bottom: 12,
                                      left: 12,
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 9,
                                          vertical: 4,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.black
                                              .withValues(alpha: 0.68),
                                          borderRadius:
                                              BorderRadius.circular(99),
                                        ),
                                        child: Text(
                                          '${_activePhotoIndex + 1} / ${galleryUrls.length}',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 11,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                    ),
                                  // Bottom-right Tap to Zoom Pill
                                  if (galleryUrls.isNotEmpty)
                                    Positioned(
                                      bottom: 12,
                                      right: 12,
                                      child: GestureDetector(
                                        onTap: () =>
                                            showWarbaImagePreviewDialog(
                                          context,
                                          images: galleryUrls
                                              .map((u) => NetworkImage(u))
                                              .toList(),
                                          initialIndex: _activePhotoIndex,
                                          title: product.name,
                                        ),
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 5,
                                          ),
                                          decoration: BoxDecoration(
                                            color: WarbaColors.canvas,
                                            borderRadius:
                                                BorderRadius.circular(999),
                                            border: Border.all(
                                              color: WarbaColors.border,
                                            ),
                                          ),
                                          child: const Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Icon(
                                                Icons.zoom_in_rounded,
                                                size: 14,
                                                color: WarbaColors.inkSecondary,
                                              ),
                                              SizedBox(width: 4),
                                              Text(
                                                'Tap to zoom',
                                                style: TextStyle(
                                                  fontSize: 10.5,
                                                  fontWeight: FontWeight.w700,
                                                  color:
                                                      WarbaColors.inkSecondary,
                                                ),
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
                        // Interactive Multi-Photo Thumbnail Strip
                        if (galleryUrls.length > 1) ...[
                          const SizedBox(height: 10),
                          SizedBox(
                            height: 46,
                            child: ListView.separated(
                              scrollDirection: Axis.horizontal,
                              shrinkWrap: true,
                              itemCount: galleryUrls.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(width: 8),
                              itemBuilder: (_, idx) {
                                final active = idx == _activePhotoIndex;
                                return GestureDetector(
                                  onTap: () {
                                    setState(() => _activePhotoIndex = idx);
                                    _galleryCtrl.animateToPage(
                                      idx,
                                      duration:
                                          const Duration(milliseconds: 240),
                                      curve: Curves.easeOutCubic,
                                    );
                                  },
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 180),
                                    width: 46,
                                    padding: const EdgeInsets.all(3),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(
                                        color: active
                                            ? WarbaColors.primary
                                            : WarbaColors.border,
                                        width: active ? 2 : 1,
                                      ),
                                    ),
                                    child: ClipRRect(
                                      borderRadius: BorderRadius.circular(8),
                                      child: Image.network(
                                        galleryUrls[idx],
                                        fit: BoxFit.cover,
                                      ),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),

          // Main Content Body
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // 1. Primary Product Title & Price Card
                StaggeredEntrance(
                  index: 0,
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: WarbaColors.border),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.03),
                          blurRadius: 14,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: dept.softBg,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                '${product.brand} · ${product.departmentName}',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: dept.accent,
                                ),
                              ),
                            ),
                            const Spacer(),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: WarbaColors.surfaceMuted,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                'Barcode: ${product.sku}',
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          product.name,
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.4,
                            color: WarbaColors.inkPrimary,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              formatInrFromPaise(product.pricePaise),
                              style: const TextStyle(
                                fontSize: 28,
                                fontWeight: FontWeight.w900,
                                color: WarbaColors.inkPrimary,
                                height: 1,
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.only(left: 5, bottom: 3),
                              child: Text(
                                '/ $unitLabel',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: WarbaColors.inkMuted,
                                ),
                              ),
                            ),
                            const Spacer(),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: WarbaColors.goldSoft,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: WarbaColors.gold.withValues(alpha: 0.45),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.stars_rounded,
                                    size: 14,
                                    color: WarbaColors.gold,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    '+${formatInrFromPaise(product.rewardPaise)} Back',
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w900,
                                      color: Color(0xFF854D0E),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // 2. Signature WARBA 1% Loyalty Reward Card
                StaggeredEntrance(
                  index: 1,
                  child: GestureDetector(
                    onTap: () => context.go('/bills'),
                    child: Container(
                      padding: const EdgeInsets.all(15),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xFF8F1422), Color(0xFF5D0C16)],
                        ),
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: WarbaColors.primary.withValues(alpha: 0.22),
                            blurRadius: 16,
                            offset: const Offset(0, 6),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            height: 42,
                            width: 42,
                            decoration: BoxDecoration(
                              color: const Color(0xFFFACC15),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(
                              Icons.workspace_premium_rounded,
                              color: Color(0xFF422006),
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Earn ${formatInrFromPaise(product.rewardPaise)} Loyalty Cash',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 14,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'Upload your WARBA TRADERS ESTIMATE bill after purchase',
                                  style: TextStyle(
                                    color: Colors.white.withValues(alpha: 0.84),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.arrow_forward_ios_rounded,
                            color: Color(0xFFFDE047),
                            size: 14,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // 3. Modern 3-Tile Quick Highlights Strip
                StaggeredEntrance(
                  index: 2,
                  child: Row(
                    children: [
                      Expanded(
                        child: _HighlightMetricTile(
                          icon: Icons.verified_outlined,
                          label: 'Brand',
                          value: product.brand,
                          accent: WarbaColors.primary,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _HighlightMetricTile(
                          icon: Icons.straighten_rounded,
                          label: 'Sold By',
                          value: unitLabel,
                          accent: WarbaColors.info,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _HighlightMetricTile(
                          icon: dept.icon,
                          label: 'Category',
                          value: dept.name.split(' ').first,
                          accent: dept.accent,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // 4. Interactive Technical Specifications Card (with Selectable Option Chips)
                StaggeredEntrance(
                  index: 3,
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(color: WarbaColors.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Specifications',
                              style: TextStyle(
                                fontSize: 15.5,
                                fontWeight: FontWeight.w900,
                                color: WarbaColors.inkPrimary,
                              ),
                            ),
                            Text(
                              '${product.specs.length} ${product.specs.length == 1 ? 'detail' : 'details'}',
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: WarbaColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        ...product.specs.entries.map((entry) {
                          final options = entry.value
                              .split(',')
                              .map((s) => s.trim())
                              .where((s) => s.isNotEmpty)
                              .toList();
                          final hasMultiOptions = options.length > 1;

                          if (hasMultiOptions) {
                            final picked = _selectedSpecChips[entry.key];
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Available ${entry.key} (tap to include in enquiry)',
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: WarbaColors.inkSecondary,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 8,
                                    runSpacing: 8,
                                    children: options.map((opt) {
                                      final isSel = picked == opt;
                                      return GestureDetector(
                                        onTap: () => setState(() {
                                          if (isSel) {
                                            _selectedSpecChips.remove(entry.key);
                                          } else {
                                            _selectedSpecChips[entry.key] = opt;
                                          }
                                        }),
                                        child: AnimatedContainer(
                                          duration:
                                              const Duration(milliseconds: 160),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 12,
                                            vertical: 7,
                                          ),
                                          decoration: BoxDecoration(
                                            color: isSel
                                                ? WarbaColors.primary
                                                : WarbaColors.canvas,
                                            borderRadius:
                                                BorderRadius.circular(12),
                                            border: Border.all(
                                              color: isSel
                                                  ? WarbaColors.primary
                                                  : WarbaColors.border,
                                            ),
                                          ),
                                          child: Text(
                                            opt,
                                            style: TextStyle(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w800,
                                              color: isSel
                                                  ? Colors.white
                                                  : WarbaColors.inkPrimary,
                                            ),
                                          ),
                                        ),
                                      );
                                    }).toList(),
                                  ),
                                ],
                              ),
                            );
                          }

                          return Container(
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            decoration: const BoxDecoration(
                              border: Border(
                                bottom: BorderSide(
                                  color: WarbaColors.surfaceMuted,
                                ),
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  entry.key,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    color: WarbaColors.inkSecondary,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Flexible(
                                  child: Text(
                                    entry.value,
                                    textAlign: TextAlign.right,
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w800,
                                      color: WarbaColors.inkPrimary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        }),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // 5. Product Overview & Store Assurance Card
                StaggeredEntrance(
                  index: 4,
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(color: WarbaColors.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Product Overview',
                          style: TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w900,
                            color: WarbaColors.inkPrimary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          product.description,
                          style: const TextStyle(
                            fontSize: 13,
                            height: 1.55,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                        const SizedBox(height: 14),
                        const Divider(height: 1, color: WarbaColors.border),
                        const SizedBox(height: 12),
                        const Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            _AssuranceBadge(
                              icon: Icons.verified_user_outlined,
                              label: '100% Genuine',
                            ),
                            _AssuranceBadge(
                              icon: Icons.storefront_outlined,
                              label: 'Pullaloor Store',
                            ),
                            _AssuranceBadge(
                              icon: Icons.savings_outlined,
                              label: '1% Reward',
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),

                // 6. Live Related Products
                if (related.isNotEmpty) ...[
                  const SizedBox(height: 22),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Related Products',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          color: WarbaColors.inkPrimary,
                        ),
                      ),
                      TextButton(
                        onPressed: () => context.go('/products'),
                        child: const Text(
                          'View All',
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                            color: WarbaColors.primary,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: related.length,
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      childAspectRatio: 0.66,
                    ),
                    itemBuilder: (context, i) => AnimatedProductCard(
                      product: related[i],
                      onTap: () => context.push('/products/${related[i].id}'),
                    ),
                  ),
                ],
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

class _GlassCircleButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final bool loading;

  const _GlassCircleButton({
    required this.icon,
    required this.onTap,
    this.loading = false,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: WarbaColors.canvas,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: loading ? null : onTap,
        child: Container(
          height: 38,
          width: 38,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: WarbaColors.border),
          ),
          alignment: Alignment.center,
          child: loading
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(icon, size: 19, color: WarbaColors.inkPrimary),
        ),
      ),
    );
  }
}

class _HighlightMetricTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color accent;

  const _HighlightMetricTile({
    required this.icon,
    required this.label,
    required this.value,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: WarbaColors.border),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 16, color: accent),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
              color: WarbaColors.inkMuted,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              color: WarbaColors.inkPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _AssuranceBadge extends StatelessWidget {
  final IconData icon;
  final String label;

  const _AssuranceBadge({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 15, color: WarbaColors.primary),
        const SizedBox(width: 5),
        Text(
          label,
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: WarbaColors.inkPrimary,
          ),
        ),
      ],
    );
  }
}
