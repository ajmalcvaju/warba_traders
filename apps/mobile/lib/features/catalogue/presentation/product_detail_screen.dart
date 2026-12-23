import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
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
  int _activePhotoIndex = 0;
  bool _sharing = false;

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
      ..writeln('SKU: ${product.sku}')
      ..writeln('Price: $priceLine')
      ..writeln(product.inStock ? 'Availability: In Stock' : 'Availability: On Request');
    if (specLines.isNotEmpty) {
      caption
        ..writeln()
        ..writeln('*Specifications:*')
        ..writeln(specLines);
    }
    caption
      ..writeln()
      ..write('WARBA TRADERS · Muttanchery Road, Pullaloor, Calicut\nWhatsApp / Call: +91 9746 22 33 11');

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
              final ext = targetUrl.toLowerCase().contains('.png')
                  ? 'png'
                  : 'jpg';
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

  @override
  Widget build(BuildContext context) {
    final liveProducts =
        ref.watch(liveProductsProvider).valueOrNull ?? const [];
    final liveMatch =
        liveProducts.where((p) => p.id == widget.productId).firstOrNull;

    final product = liveMatch != null
        ? SampleProduct(
            id: liveMatch.id,
            sku: liveMatch.sku,
            name: liveMatch.name,
            brand: liveMatch.brand,
            departmentSlug: liveMatch.category.toLowerCase(),
            departmentName: liveMatch.category,
            pricePaise: (liveMatch.price * 100).round(),
            inStock: true,
            icon: Icons.inventory_2_outlined,
            accent: WarbaColors.primary,
            description: '${liveMatch.brand} · ${liveMatch.category}',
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
    final related = otherLiveProducts
        .take(4)
        .map(
          (lp) => SampleProduct(
            id: lp.id,
            sku: lp.sku,
            name: lp.name,
            brand: lp.brand,
            departmentSlug: lp.category.toLowerCase(),
            departmentName: lp.category,
            pricePaise: (lp.price * 100).round(),
            inStock: true,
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

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: WarbaColors.border)),
          ),
          child: AnimatedGradientButton(
            label: 'Enquire on WhatsApp',
            icon: Icons.chat_rounded,
            colors: const [Color(0xFF059669), Color(0xFF047857)],
            onPressed: () => launchWhatsAppEnquiry(
              message:
                  'Hello WARBA TRADERS, I would like to enquire about ${product.name} (SKU: ${product.sku}).',
            ),
          ),
        ),
      ),
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 270,
            pinned: true,
            backgroundColor: Colors.white,
            title: Text(product.brand),
            actions: [
              IconButton(
                onPressed: _sharing
                    ? null
                    : () => _shareProductWithImage(product, galleryUrls),
                icon: _sharing
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.share_outlined),
              ),
            ],
            flexibleSpace: FlexibleSpaceBar(
              background: Padding(
                padding: const EdgeInsets.fromLTRB(16, 86, 16, 14),
                child: Hero(
                  tag: 'product-hero-${product.id}',
                  child: InteractiveViewer(
                    minScale: 1.0,
                    maxScale: 2.5,
                    child: Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            product.accent.withValues(alpha: 0.16),
                            product.accent.withValues(alpha: 0.05),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(24),
                      ),
                      child: Stack(
                        children: [
                          if (galleryUrls.isNotEmpty)
                            ClipRRect(
                              borderRadius: BorderRadius.circular(24),
                              child: PageView.builder(
                                itemCount: galleryUrls.length,
                                onPageChanged: (i) =>
                                    setState(() => _activePhotoIndex = i),
                                itemBuilder: (_, idx) {
                                  return GestureDetector(
                                    onTap: () => showWarbaImagePreviewDialog(
                                      context,
                                      images: galleryUrls
                                          .map((u) => NetworkImage(u))
                                          .toList(),
                                      initialIndex: idx,
                                      title: product.name,
                                    ),
                                    child: Image.network(
                                      galleryUrls[idx],
                                      fit: BoxFit.contain,
                                      errorBuilder: (_, __, ___) => Center(
                                        child: Icon(product.icon,
                                            size: 96, color: product.accent),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            )
                          else
                            Center(
                              child: Icon(product.icon,
                                  size: 96, color: product.accent),
                            ),
                          if (galleryUrls.length > 1)
                            Positioned(
                              bottom: 12,
                              left: 14,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 9, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.black.withValues(alpha: 0.65),
                                  borderRadius: BorderRadius.circular(99),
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
                          if (product.badgeText != null)
                            Positioned(
                              top: 14,
                              left: 14,
                              child: StatusPill(
                                label: product.badgeText!,
                                fg: Colors.white,
                                bg: const Color(0xFFEA580C),
                              ),
                            ),
                          const Positioned(
                            bottom: 12,
                            right: 12,
                            child: StatusPill(
                              label: 'Pinch to zoom',
                              fg: WarbaColors.inkSecondary,
                              bg: Colors.white,
                              icon: Icons.zoom_in_rounded,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    StatusPill(
                      label: '${product.brand} · ${product.departmentName}',
                      fg: WarbaColors.info,
                      bg: WarbaColors.infoSoft,
                    ),
                    StatusPill(
                      label: product.inStock ? 'In Stock' : 'Out of Stock',
                      fg: product.inStock
                          ? WarbaColors.success
                          : WarbaColors.danger,
                      bg: product.inStock
                          ? WarbaColors.successSoft
                          : WarbaColors.dangerSoft,
                      icon: product.inStock
                          ? Icons.check_circle_outline
                          : Icons.cancel_outlined,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(product.name,
                    style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: 4),
                Text(
                  'SKU: ${product.sku}',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: WarbaColors.inkMuted,
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    Text(
                      product.priceOnEnquiry
                          ? 'Price on enquiry'
                          : formatInrFromPaise(product.pricePaise),
                      style: const TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w900,
                        color: WarbaColors.inkPrimary,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                    if (product.mrpPaise != null) ...[
                      const SizedBox(width: 10),
                      Text(
                        formatInrFromPaise(product.mrpPaise!),
                        style: const TextStyle(
                          fontSize: 14,
                          color: WarbaColors.inkMuted,
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 14),
                if (!product.priceOnEnquiry)
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: WarbaColors.goldSoft,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                          color: WarbaColors.gold.withValues(alpha: 0.45)),
                    ),
                    child: Row(
                      children: [
                        const CircleAvatar(
                          backgroundColor: Colors.white,
                          child: Icon(Icons.stars_rounded,
                              color: WarbaColors.gold),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Earn ${formatInrFromPaise(product.rewardPaise)} loyalty reward',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13,
                                  color: Color(0xFF78350F),
                                ),
                              ),
                              const Text(
                                'Upload your WARBA TRADERS bill after purchase',
                                style: TextStyle(
                                    fontSize: 11, color: Color(0xFF92400E)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 14),
                Row(
                  children: product.highlights.entries.map((e) {
                    return Expanded(
                      child: Container(
                        margin: const EdgeInsets.only(right: 8),
                        padding: const EdgeInsets.symmetric(
                            vertical: 12, horizontal: 8),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: WarbaColors.border),
                        ),
                        child: Column(
                          children: [
                            Text(e.key,
                                style: const TextStyle(
                                    fontSize: 10, color: WarbaColors.inkMuted)),
                            const SizedBox(height: 3),
                            Text(
                              e.value,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: WarbaColors.inkPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),
                AnimatedExpandableTile(
                  title: 'Description',
                  subtitle: 'Product overview & application',
                  child: Text(
                    product.description,
                    style: const TextStyle(
                      fontSize: 13,
                      height: 1.55,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                AnimatedExpandableTile(
                  title: 'Technical Specifications',
                  subtitle: '${product.specs.length} verified attributes',
                  child: Column(
                    children: product.specs.entries
                        .map((entry) => Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(entry.key,
                                      style: const TextStyle(
                                          fontSize: 12,
                                          color: WarbaColors.inkSecondary)),
                                  Text(entry.value,
                                      style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w800,
                                          color: WarbaColors.inkPrimary)),
                                ],
                              ),
                            ))
                        .toList(),
                  ),
                ),
                if (related.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  Text('Related Products',
                      style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 10),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: related.length,
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      childAspectRatio: 0.68,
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
