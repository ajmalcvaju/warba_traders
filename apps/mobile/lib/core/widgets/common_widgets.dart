import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../app/theme.dart';
import '../data/dev_fixtures.dart';

Future<void> launchWhatsAppEnquiry({
  required String message,
  String phone = '919746223311',
}) async {
  final encoded = Uri.encodeComponent(message);
  final nativeUri = Uri.parse('whatsapp://send?phone=$phone&text=$encoded');
  final webUri = Uri.parse('https://wa.me/$phone?text=$encoded');
  try {
    final openedNative = await launchUrl(
      nativeUri,
      mode: LaunchMode.externalApplication,
    );
    if (!openedNative) {
      await launchUrl(webUri, mode: LaunchMode.externalApplication);
    }
  } catch (_) {
    await launchUrl(webUri, mode: LaunchMode.externalApplication);
  }
}

class StatusPill extends StatelessWidget {
  final String label;
  final Color fg;
  final Color bg;
  final IconData? icon;

  const StatusPill({
    super.key,
    required this.label,
    required this.fg,
    required this.bg,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              color: fg,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class SectionHeader extends StatelessWidget {
  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  const SectionHeader({
    super.key,
    required this.title,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        if (actionLabel != null)
          GestureDetector(
            onTap: onAction,
            child: Text(
              actionLabel!,
              style: const TextStyle(
                color: WarbaColors.info,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
      ],
    );
  }
}

class WarbaLoyaltyWalletCard extends StatelessWidget {
  final String headerLabel;
  final String balanceText;
  final String subtitleText;
  final String progressLabel;
  final double progress;
  final VoidCallback onPrimaryTap;
  final VoidCallback onSecondaryTap;
  final String primaryLabel;
  final String secondaryLabel;

  const WarbaLoyaltyWalletCard({
    super.key,
    required this.headerLabel,
    required this.balanceText,
    required this.subtitleText,
    required this.progressLabel,
    required this.progress,
    required this.onPrimaryTap,
    required this.onSecondaryTap,
    this.primaryLabel = 'Upload Bill',
    this.secondaryLabel = 'Redeem Cash',
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: WarbaColors.maroonCardGradient,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: WarbaColors.gold.withValues(alpha: 0.45),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: WarbaColors.primaryDeep.withValues(alpha: 0.25),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                headerLabel,
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.8),
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.8,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: WarbaColors.gold.withValues(alpha: 0.92),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.workspace_premium_rounded,
                        size: 13, color: Color(0xFF3E2600)),
                    SizedBox(width: 4),
                    Text(
                      '1% Reward',
                      style: TextStyle(
                        color: Color(0xFF3E2600),
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            balanceText,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 30,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.6,
              fontFeatures: [FontFeature.tabularFigures()],
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitleText,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.78),
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 14),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                progressLabel,
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.85),
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                '${(progress * 100).round()}%',
                style: const TextStyle(
                  color: WarbaColors.gold,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 6,
              backgroundColor: Colors.white.withValues(alpha: 0.18),
              valueColor: const AlwaysStoppedAnimation(WarbaColors.gold),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: onPrimaryTap,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: WarbaColors.primary,
                    minimumSize: const Size.fromHeight(44),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.receipt_long_rounded, size: 17),
                  label: Text(
                    primaryLabel,
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onSecondaryTap,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(44),
                    side: BorderSide(color: WarbaColors.gold.withValues(alpha: 0.8)),
                    backgroundColor: Colors.white.withValues(alpha: 0.08),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.account_balance_wallet_outlined,
                      size: 17, color: WarbaColors.gold),
                  label: Text(
                    secondaryLabel,
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class ProductGridCard extends StatelessWidget {
  final SampleProduct product;
  final VoidCallback onTap;

  const ProductGridCard({
    super.key,
    required this.product,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: WarbaColors.border.withValues(alpha: 0.85)),
          boxShadow: [
            BoxShadow(
              color: WarbaColors.inkPrimary.withValues(alpha: 0.04),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        padding: const EdgeInsets.all(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: product.accent.withValues(alpha: 0.09),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Stack(
                  children: [
                    Center(
                      child: Icon(product.icon, size: 46, color: product.accent),
                    ),
                    if (product.badgeText != null)
                      Positioned(
                        top: 8,
                        left: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: product.inStock
                                ? (product.badgeText == 'New'
                                    ? WarbaColors.successSoft
                                    : const Color(0xFFEA580C))
                                : Colors.white,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            product.badgeText!,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: product.inStock
                                  ? (product.badgeText == 'New'
                                      ? WarbaColors.success
                                      : Colors.white)
                                  : WarbaColors.inkPrimary,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              product.brand,
              style: TextStyle(
                color: product.accent,
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              product.name,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: WarbaColors.inkPrimary,
                fontSize: 13,
                fontWeight: FontWeight.w700,
                height: 1.25,
              ),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  product.priceOnEnquiry
                      ? 'Price on enquiry'
                      : formatInrFromPaise(product.pricePaise),
                  style: TextStyle(
                    color: product.priceOnEnquiry
                        ? WarbaColors.inkSecondary
                        : WarbaColors.inkPrimary,
                    fontSize: product.priceOnEnquiry ? 11 : 13,
                    fontWeight: FontWeight.w800,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
                if (!product.priceOnEnquiry && product.inStock)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: WarbaColors.goldSoft,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      '+${formatInrFromPaise(product.rewardPaise)}',
                      style: const TextStyle(
                        color: Color(0xFF9A6B19),
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              height: 34,
              child: TextButton.icon(
                onPressed: product.inStock
                    ? () => launchWhatsAppEnquiry(
                          message:
                              'Hello WARBA TRADERS, I would like to enquire about ${product.name} (SKU: ${product.sku}).',
                        )
                    : null,
                style: TextButton.styleFrom(
                  backgroundColor: product.inStock
                      ? WarbaColors.successSoft
                      : WarbaColors.surfaceMuted,
                  foregroundColor: product.inStock
                      ? WarbaColors.success
                      : WarbaColors.inkSecondary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                icon: Icon(
                  product.inStock
                      ? Icons.chat_bubble_outline_rounded
                      : Icons.notifications_none_rounded,
                  size: 14,
                ),
                label: Text(
                  product.inStock ? 'Enquire' : 'Notify Me',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
