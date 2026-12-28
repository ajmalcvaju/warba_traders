import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../app/theme.dart';
import '../data/dev_fixtures.dart';
import '../widgets/common_widgets.dart';
import 'motion_system.dart';

/// Spring-press interactive card with subtle elevation lift & reduced-motion support.
class AnimatedPremiumCard extends ConsumerStatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry padding;
  final BorderRadius borderRadius;
  final Color color;
  final Border? border;
  final Gradient? gradient;
  final List<BoxShadow>? boxShadow;

  const AnimatedPremiumCard({
    super.key,
    required this.child,
    this.onTap,
    this.padding = const EdgeInsets.all(16),
    this.borderRadius = const BorderRadius.all(Radius.circular(20)),
    this.color = Colors.white,
    this.border,
    this.gradient,
    this.boxShadow,
  });

  @override
  ConsumerState<AnimatedPremiumCard> createState() => _AnimatedPremiumCardState();
}

class _AnimatedPremiumCardState extends ConsumerState<AnimatedPremiumCard> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));
    final scale = (_pressed && quality != MotionQuality.reduced) ? 0.975 : 1.0;

    return GestureDetector(
      onTapDown: widget.onTap != null
          ? (_) {
              setState(() => _pressed = true);
              MotionTokens.lightHaptic(quality);
            }
          : null,
      onTapUp: widget.onTap != null ? (_) => setState(() => _pressed = false) : null,
      onTapCancel:
          widget.onTap != null ? () => setState(() => _pressed = false) : null,
      onTap: widget.onTap,
      child: AnimatedScale(
        scale: scale,
        duration: MotionTokens.touch,
        curve: MotionTokens.standard,
        child: AnimatedContainer(
          duration: MotionTokens.button,
          padding: widget.padding,
          decoration: BoxDecoration(
            color: widget.gradient == null ? widget.color : null,
            gradient: widget.gradient,
            borderRadius: widget.borderRadius,
            border: widget.border ??
                Border.all(color: WarbaColors.border.withValues(alpha: 0.9)),
            boxShadow: widget.boxShadow ??
                [
                  BoxShadow(
                    color: WarbaColors.inkPrimary.withValues(
                      alpha: _pressed ? 0.02 : 0.05,
                    ),
                    blurRadius: _pressed ? 8 : 18,
                    offset: Offset(0, _pressed ? 2 : 8),
                  ),
                ],
          ),
          child: widget.child,
        ),
      ),
    );
  }
}

/// One-shot entrance wrapper that animates once on mount (never replays on rebuild).
class StaggeredEntrance extends ConsumerStatefulWidget {
  final Widget child;
  final int index;
  final Offset offset;

  const StaggeredEntrance({
    super.key,
    required this.child,
    this.index = 0,
    this.offset = const Offset(0, 14),
  });

  @override
  ConsumerState<StaggeredEntrance> createState() => _StaggeredEntranceState();
}

class _StaggeredEntranceState extends ConsumerState<StaggeredEntrance>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _opacity;
  late final Animation<Offset> _slide;
  Timer? _delayTimer;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: MotionTokens.cardEntrance);
    _opacity = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);
    _slide = Tween<Offset>(begin: widget.offset, end: Offset.zero).animate(
      CurvedAnimation(parent: _ctrl, curve: MotionTokens.emphasized),
    );

    final delayMs = (widget.index.clamp(0, 10)) * MotionTokens.stagger.inMilliseconds;
    if (delayMs == 0) {
      _ctrl.forward();
    } else {
      _delayTimer = Timer(Duration(milliseconds: delayMs), () {
        if (mounted) _ctrl.forward();
      });
    }
  }

  @override
  void dispose() {
    _delayTimer?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));
    if (quality == MotionQuality.reduced) return widget.child;

    return AnimatedBuilder(
      animation: _ctrl,
      child: widget.child,
      builder: (context, child) => Opacity(
        opacity: _opacity.value,
        child: Transform.translate(offset: _slide.value, child: child),
      ),
    );
  }
}

/// Premium spring-feedback gradient CTA button with loading & success morphing.
class AnimatedGradientButton extends ConsumerStatefulWidget {
  final String label;
  final IconData? icon;
  final VoidCallback? onPressed;
  final bool loading;
  final bool success;
  final List<Color>? colors;

  const AnimatedGradientButton({
    super.key,
    required this.label,
    this.icon,
    required this.onPressed,
    this.loading = false,
    this.success = false,
    this.colors,
  });

  @override
  ConsumerState<AnimatedGradientButton> createState() =>
      _AnimatedGradientButtonState();
}

class _AnimatedGradientButtonState extends ConsumerState<AnimatedGradientButton> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));
    final disabled = widget.onPressed == null || widget.loading;
    final gradColors = widget.success
        ? const [Color(0xFF059669), Color(0xFF047857)]
        : (widget.colors ??
            const [Color(0xFF961926), Color(0xFF7B131E), Color(0xFF5D0C16)]);

    return GestureDetector(
      onTapDown: !disabled
          ? (_) {
              setState(() => _pressed = true);
              MotionTokens.lightHaptic(quality);
            }
          : null,
      onTapUp: !disabled ? (_) => setState(() => _pressed = false) : null,
      onTapCancel: !disabled ? () => setState(() => _pressed = false) : null,
      onTap: disabled ? null : widget.onPressed,
      child: AnimatedScale(
        scale: (_pressed && quality != MotionQuality.reduced) ? 0.97 : 1.0,
        duration: MotionTokens.touch,
        child: AnimatedContainer(
          duration: MotionTokens.component,
          height: 54,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: gradColors,
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: gradColors.first.withValues(alpha: _pressed ? 0.16 : 0.30),
                blurRadius: _pressed ? 8 : 18,
                offset: Offset(0, _pressed ? 3 : 8),
              ),
            ],
          ),
          alignment: Alignment.center,
          child: AnimatedSwitcher(
            duration: MotionTokens.button,
            child: widget.loading
                ? const SizedBox(
                    key: ValueKey('loading'),
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.4,
                      color: Colors.white,
                    ),
                  )
                : widget.success
                    ? const Row(
                        key: ValueKey('success'),
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.check_circle_rounded,
                              color: Colors.white, size: 20),
                          SizedBox(width: 8),
                          Text(
                            'Done',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                            ),
                          ),
                        ],
                      )
                    : Row(
                        key: ValueKey(widget.label),
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            widget.label,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                              letterSpacing: 0.1,
                            ),
                          ),
                          if (widget.icon != null) ...[
                            const SizedBox(width: 8),
                            Icon(widget.icon, color: Colors.white, size: 18),
                          ],
                        ],
                      ),
          ),
        ),
      ),
    );
  }
}

/// Smooth tabular-numeral counter for confirmed INR balances & KPIs.
class AnimatedCounter extends ConsumerWidget {
  final int valuePaise;
  final TextStyle style;
  final bool decimals;
  final String prefix;

  const AnimatedCounter({
    super.key,
    required this.valuePaise,
    required this.style,
    this.decimals = true,
    this.prefix = '',
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));
    final effectiveStyle = style.copyWith(
      fontFeatures: const [FontFeature.tabularFigures()],
    );

    if (quality == MotionQuality.reduced) {
      return Text(
        '$prefix${formatInrFromPaise(valuePaise, decimals: decimals)}',
        style: effectiveStyle,
      );
    }

    return TweenAnimationBuilder<double>(
      tween: Tween<double>(begin: 0, end: valuePaise.toDouble()),
      duration: const Duration(milliseconds: 700),
      curve: MotionTokens.emphasized,
      builder: (context, val, _) => Text(
        '$prefix${formatInrFromPaise(val.round(), decimals: decimals)}',
        style: effectiveStyle,
      ),
    );
  }
}

/// Signature fintech-inspired WARBA Loyalty Wallet card with subtle diagonal
/// gold sheen sweep, expandable financial breakdown, and smooth counter.
class AnimatedWalletCard extends ConsumerStatefulWidget {
  final String headerLabel;
  final int availablePaise;
  final int pendingPaise;
  final int reservedPaise;
  final String subtitleText;
  final String progressLabel;
  final double progress;
  final String primaryLabel;
  final String secondaryLabel;
  final bool showPrimaryButton;
  final bool showSecondaryButton;
  final String rewardRateBadge;
  final VoidCallback onPrimaryTap;
  final VoidCallback onSecondaryTap;

  const AnimatedWalletCard({
    super.key,
    required this.headerLabel,
    required this.availablePaise,
    this.pendingPaise = 35000,
    this.reservedPaise = 0,
    required this.subtitleText,
    required this.progressLabel,
    required this.progress,
    this.primaryLabel = 'Upload Bill',
    this.secondaryLabel = 'Redeem Cash',
    this.showPrimaryButton = true,
    this.showSecondaryButton = true,
    this.rewardRateBadge = '1% Reward',
    required this.onPrimaryTap,
    required this.onSecondaryTap,
  });

  @override
  ConsumerState<AnimatedWalletCard> createState() => _AnimatedWalletCardState();
}

class _AnimatedWalletCardState extends ConsumerState<AnimatedWalletCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _sheenCtrl;
  bool _expanded = false;

  @override
  void initState() {
    super.initState();
    _sheenCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..forward();
  }

  @override
  void dispose() {
    _sheenCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));

    return RepaintBoundary(
      child: Container(
        decoration: BoxDecoration(
          gradient: WarbaColors.maroonCardGradient,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: WarbaColors.gold.withValues(alpha: 0.55),
            width: 1.2,
          ),
          boxShadow: [
            BoxShadow(
              color: WarbaColors.primaryDeep.withValues(alpha: 0.28),
              blurRadius: 24,
              offset: const Offset(0, 12),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(23),
          child: Stack(
            children: [
              // Subtle one-shot gold light sweep on entrance (zero idle battery drain)
              if (quality == MotionQuality.premium)
                AnimatedBuilder(
                  animation: _sheenCtrl,
                  builder: (context, _) {
                    final dx = -1.2 + (_sheenCtrl.value * 2.6);
                    return Positioned.fill(
                      child: IgnorePointer(
                        child: Opacity(
                          opacity: (1 - _sheenCtrl.value).clamp(0.0, 0.28),
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment(dx - 0.5, -1),
                                end: Alignment(dx + 0.5, 1),
                                colors: const [
                                  Colors.transparent,
                                  Color(0x66FDE68A),
                                  Colors.transparent,
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),

              // Decorative ambient radial glow
              Positioned(
                top: -45,
                right: -35,
                child: Container(
                  width: 140,
                  height: 140,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: WarbaColors.gold.withValues(alpha: 0.14),
                  ),
                ),
              ),

              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          widget.headerLabel,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.8),
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                          ),
                        ),
                        GestureDetector(
                          onTap: () {
                            MotionTokens.selectionHaptic(quality);
                            setState(() => _expanded = !_expanded);
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFFF3C669), Color(0xFFD4A351)],
                              ),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.workspace_premium_rounded,
                                    size: 13, color: Color(0xFF3E2600)),
                                const SizedBox(width: 4),
                                Text(
                                  widget.rewardRateBadge,
                                  style: const TextStyle(
                                    color: Color(0xFF3E2600),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(width: 2),
                                AnimatedRotation(
                                  turns: _expanded ? 0.5 : 0,
                                  duration: MotionTokens.button,
                                  child: const Icon(
                                    Icons.keyboard_arrow_down_rounded,
                                    size: 14,
                                    color: Color(0xFF3E2600),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    AnimatedCounter(
                      valuePaise: widget.availablePaise,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 32,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.8,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      widget.subtitleText,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.78),
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),

                    // Expandable wallet breakdown
                    AnimatedCrossFade(
                      firstChild: const SizedBox.shrink(),
                      secondChild: Container(
                        margin: const EdgeInsets.only(top: 12),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.12),
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            _WalletMiniStat(
                              label: 'Pending Bills',
                              value: formatInrFromPaise(widget.pendingPaise,
                                  decimals: false),
                            ),
                            _WalletMiniStat(
                              label: 'Reserved Payout',
                              value: formatInrFromPaise(widget.reservedPaise,
                                  decimals: false),
                            ),
                            const _WalletMiniStat(
                              label: 'Earn Rate',
                              value: '1% Cash',
                            ),
                          ],
                        ),
                      ),
                      crossFadeState: _expanded
                          ? CrossFadeState.showSecond
                          : CrossFadeState.showFirst,
                      duration: MotionTokens.component,
                    ),

                    const SizedBox(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          widget.progressLabel,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        Text(
                          '${(widget.progress * 100).round()}%',
                          style: const TextStyle(
                            color: WarbaColors.gold,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    TweenAnimationBuilder<double>(
                      tween: Tween<double>(begin: 0, end: widget.progress),
                      duration: const Duration(milliseconds: 700),
                      curve: MotionTokens.emphasized,
                      builder: (context, val, _) => ClipRRect(
                        borderRadius: BorderRadius.circular(999),
                        child: LinearProgressIndicator(
                          value: val,
                          minHeight: 7,
                          backgroundColor: Colors.white.withValues(alpha: 0.16),
                          valueColor: const AlwaysStoppedAnimation(WarbaColors.gold),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        if (widget.showPrimaryButton)
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: () {
                                MotionTokens.lightHaptic(quality);
                                widget.onPrimaryTap();
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.white,
                                foregroundColor: WarbaColors.primary,
                                minimumSize: const Size.fromHeight(44),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(13),
                                ),
                              ),
                              icon: const Icon(Icons.receipt_long_rounded, size: 17),
                              label: Text(
                                widget.primaryLabel,
                                style: const TextStyle(
                                    fontSize: 13, fontWeight: FontWeight.w800),
                              ),
                            ),
                          ),
                        if (widget.showPrimaryButton && widget.showSecondaryButton)
                          const SizedBox(width: 10),
                        if (widget.showSecondaryButton)
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () {
                                MotionTokens.lightHaptic(quality);
                                widget.onSecondaryTap();
                              },
                              style: OutlinedButton.styleFrom(
                                foregroundColor: Colors.white,
                                minimumSize: const Size.fromHeight(44),
                                side: BorderSide(
                                    color: WarbaColors.gold.withValues(alpha: 0.85)),
                                backgroundColor: Colors.white.withValues(alpha: 0.09),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(13),
                                ),
                              ),
                              icon: const Icon(Icons.account_balance_wallet_outlined,
                                  size: 17, color: WarbaColors.gold),
                              label: Text(
                                widget.secondaryLabel,
                                style: const TextStyle(
                                    fontSize: 13, fontWeight: FontWeight.w800),
                              ),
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
  }
}

class _WalletMiniStat extends StatelessWidget {
  final String label;
  final String value;
  const _WalletMiniStat({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(color: Colors.white.withValues(alpha: 0.68), fontSize: 10),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w800,
            fontFeatures: [FontFeature.tabularFigures()],
          ),
        ),
      ],
    );
  }
}

/// Interactive Hero-enabled Product Card with spring touch feedback.
class AnimatedProductCard extends StatelessWidget {
  final SampleProduct product;
  final VoidCallback onTap;

  const AnimatedProductCard({
    super.key,
    required this.product,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedPremiumCard(
      onTap: onTap,
      padding: const EdgeInsets.all(10),
      borderRadius: BorderRadius.circular(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Hero(
              tag: 'product-hero-${product.id}',
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: product.imageUrl != null &&
                          product.imageUrl!.startsWith('http')
                      ? Colors.white
                      : null,
                  gradient: product.imageUrl != null &&
                          product.imageUrl!.startsWith('http')
                      ? null
                      : LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            product.accent.withValues(alpha: 0.14),
                            product.accent.withValues(alpha: 0.05),
                          ],
                        ),
                  border: product.imageUrl != null &&
                          product.imageUrl!.startsWith('http')
                      ? Border.all(color: WarbaColors.border.withValues(alpha: 0.7))
                      : null,
                  borderRadius: BorderRadius.circular(15),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: Stack(
                    children: [
                      if (product.imageUrl != null &&
                          product.imageUrl!.startsWith('http'))
                        Positioned.fill(
                          child: Padding(
                            padding: const EdgeInsets.all(6),
                            child: Image.network(
                              product.imageUrl!,
                              fit: BoxFit.contain,
                              errorBuilder: (_, __, ___) => Center(
                                child: Icon(product.icon,
                                    size: 46, color: product.accent),
                              ),
                            ),
                          ),
                        )
                      else
                        Center(
                          child: Icon(product.icon,
                              size: 46, color: product.accent),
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
            ),
          ),
          const SizedBox(height: 8),
          Text(
            product.brand,
            style: TextStyle(
              color: product.accent,
              fontSize: 11,
              fontWeight: FontWeight.w800,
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
              fontWeight: FontWeight.w800,
              height: 1.22,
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
                  fontWeight: FontWeight.w900,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              if (!product.priceOnEnquiry && product.inStock)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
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
                  borderRadius: BorderRadius.circular(11),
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
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Debounced animated search bar with focus glow & clear transition.
class AnimatedSearchBar extends StatefulWidget {
  final String hintText;
  final ValueChanged<String> onChanged;
  final VoidCallback? onFilterTap;

  const AnimatedSearchBar({
    super.key,
    required this.hintText,
    required this.onChanged,
    this.onFilterTap,
  });

  @override
  State<AnimatedSearchBar> createState() => _AnimatedSearchBarState();
}

class _AnimatedSearchBarState extends State<AnimatedSearchBar> {
  final _ctrl = TextEditingController();
  final _focusNode = FocusNode();
  Timer? _debounce;
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(() {
      if (mounted) setState(() => _focused = _focusNode.hasFocus);
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _ctrl.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _onTextChanged(String v) {
    setState(() {});
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 220), () {
      widget.onChanged(v);
    });
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: MotionTokens.button,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: _focused ? WarbaColors.primary : WarbaColors.border,
          width: _focused ? 1.5 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: (_focused ? WarbaColors.primary : WarbaColors.inkPrimary)
                .withValues(alpha: _focused ? 0.10 : 0.04),
            blurRadius: _focused ? 16 : 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          const SizedBox(width: 14),
          Icon(
            Icons.search_rounded,
            color: _focused ? WarbaColors.primary : WarbaColors.info,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: TextField(
              controller: _ctrl,
              focusNode: _focusNode,
              onChanged: _onTextChanged,
              decoration: InputDecoration(
                hintText: widget.hintText,
                filled: false,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(vertical: 13),
              ),
            ),
          ),
          AnimatedSwitcher(
            duration: MotionTokens.touch,
            child: _ctrl.text.isNotEmpty
                ? IconButton(
                    key: const ValueKey('clear'),
                    onPressed: () {
                      _ctrl.clear();
                      _onTextChanged('');
                    },
                    icon: const Icon(Icons.close_rounded,
                        size: 18, color: WarbaColors.inkMuted),
                  )
                : widget.onFilterTap != null
                    ? Padding(
                        key: const ValueKey('filter'),
                        padding: const EdgeInsets.only(right: 8),
                        child: GestureDetector(
                          onTap: widget.onFilterTap,
                          child: const CircleAvatar(
                            radius: 16,
                            backgroundColor: WarbaColors.infoSoft,
                            child: Icon(Icons.tune_rounded,
                                size: 16, color: WarbaColors.info),
                          ),
                        ),
                      )
                    : const SizedBox(width: 10),
          ),
        ],
      ),
    );
  }
}

/// Smooth expandable tile for specs, account details, and notifications.
class AnimatedExpandableTile extends StatefulWidget {
  final String title;
  final String? subtitle;
  final Widget child;
  final bool initiallyExpanded;

  const AnimatedExpandableTile({
    super.key,
    required this.title,
    this.subtitle,
    required this.child,
    this.initiallyExpanded = true,
  });

  @override
  State<AnimatedExpandableTile> createState() => _AnimatedExpandableTileState();
}

class _AnimatedExpandableTileState extends State<AnimatedExpandableTile> {
  late bool _open;

  @override
  void initState() {
    super.initState();
    _open = widget.initiallyExpanded;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: WarbaColors.border),
      ),
      child: Column(
        children: [
          InkWell(
            onTap: () => setState(() => _open = !_open),
            borderRadius: BorderRadius.circular(18),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(widget.title,
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 14)),
                        if (widget.subtitle != null)
                          Text(widget.subtitle!,
                              style: const TextStyle(
                                  fontSize: 11, color: WarbaColors.inkSecondary)),
                      ],
                    ),
                  ),
                  AnimatedRotation(
                    turns: _open ? 0.5 : 0,
                    duration: MotionTokens.button,
                    child: const Icon(Icons.keyboard_arrow_down_rounded,
                        color: WarbaColors.inkSecondary),
                  ),
                ],
              ),
            ),
          ),
          AnimatedCrossFade(
            firstChild: const SizedBox.shrink(),
            secondChild: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
              child: widget.child,
            ),
            crossFadeState:
                _open ? CrossFadeState.showSecond : CrossFadeState.showFirst,
            duration: MotionTokens.component,
          ),
        ],
      ),
    );
  }
}

/// Lightweight shimmer skeleton block (stops cleanly when unmounted).
class AnimatedSkeleton extends StatefulWidget {
  final double height;
  final double width;
  final double radius;

  const AnimatedSkeleton({
    super.key,
    required this.height,
    this.width = double.infinity,
    this.radius = 14,
  });

  @override
  State<AnimatedSkeleton> createState() => _AnimatedSkeletonState();
}

class _AnimatedSkeletonState extends State<AnimatedSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _ctrl,
      builder: (context, _) => Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(widget.radius),
          color: Color.lerp(
            const Color(0xFFE2E8F0),
            const Color(0xFFF1F5F9),
            _ctrl.value,
          ),
        ),
      ),
    );
  }
}

/// Meaningful animated empty state with clear next action.
class AnimatedEmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  const AnimatedEmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: const BoxDecoration(
                color: WarbaColors.primarySoft,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 34, color: WarbaColors.primary),
            ),
            const SizedBox(height: 16),
            Text(title,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: WarbaColors.inkSecondary),
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 18),
              SizedBox(
                width: 180,
                child: ElevatedButton(
                  onPressed: onAction,
                  child: Text(actionLabel!),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Invoice verification timeline widget supporting all real backend states.
class InvoiceTimelineStep {
  final String title;
  final String subtitle;
  final bool completed;
  final bool active;
  final bool error;

  const InvoiceTimelineStep({
    required this.title,
    required this.subtitle,
    this.completed = false,
    this.active = false,
    this.error = false,
  });
}

class AnimatedInvoiceTimeline extends StatelessWidget {
  final List<InvoiceTimelineStep> steps;
  const AnimatedInvoiceTimeline({super.key, required this.steps});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: List.generate(steps.length, (i) {
        final s = steps[i];
        final isLast = i == steps.length - 1;
        final color = s.error
            ? WarbaColors.danger
            : s.completed
                ? WarbaColors.success
                : s.active
                    ? WarbaColors.warning
                    : WarbaColors.border;

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Column(
              children: [
                AnimatedContainer(
                  duration: MotionTokens.component,
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: s.completed || s.active || s.error
                        ? color.withValues(alpha: 0.14)
                        : WarbaColors.surfaceMuted,
                    shape: BoxShape.circle,
                    border: Border.all(color: color, width: 1.8),
                  ),
                  child: Icon(
                    s.error
                        ? Icons.close_rounded
                        : s.completed
                            ? Icons.check_rounded
                            : Icons.schedule_rounded,
                    size: 14,
                    color: color,
                  ),
                ),
                if (!isLast)
                  Container(
                    width: 2,
                    height: 30,
                    margin: const EdgeInsets.symmetric(vertical: 3),
                    color: s.completed ? WarbaColors.success : WarbaColors.border,
                  ),
              ],
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.only(top: 2, bottom: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      s.title,
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 13,
                        color: s.completed || s.active || s.error
                            ? WarbaColors.inkPrimary
                            : WarbaColors.inkMuted,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      s.subtitle,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: WarbaColors.inkSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      }),
    );
  }
}

/// One-shot lightweight CustomPainter confetti burst + checkmark celebration dialog.
Future<void> showRewardCelebrationDialog(
  BuildContext context, {
  required String amountLabel,
  required String invoiceRef,
}) {
  return showDialog<void>(
    context: context,
    barrierDismissible: true,
    builder: (_) => _RewardCelebrationDialog(
      amountLabel: amountLabel,
      invoiceRef: invoiceRef,
    ),
  );
}

class _RewardCelebrationDialog extends StatefulWidget {
  final String amountLabel;
  final String invoiceRef;
  const _RewardCelebrationDialog({
    required this.amountLabel,
    required this.invoiceRef,
  });

  @override
  State<_RewardCelebrationDialog> createState() =>
      _RewardCelebrationDialogState();
}

class _RewardCelebrationDialogState extends State<_RewardCelebrationDialog>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: MotionTokens.celebration,
    )..forward();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26)),
      child: Stack(
        alignment: Alignment.topCenter,
        children: [
          Positioned.fill(
            child: IgnorePointer(
              child: AnimatedBuilder(
                animation: _ctrl,
                builder: (_, __) => CustomPaint(
                  painter: _SparkleBurstPainter(progress: _ctrl.value),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ScaleTransition(
                  scale: CurvedAnimation(
                    parent: _ctrl,
                    curve: const Interval(0.0, 0.55, curve: Curves.easeOutBack),
                  ),
                  child: Container(
                    width: 74,
                    height: 74,
                    decoration: const BoxDecoration(
                      color: WarbaColors.successSoft,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.verified_rounded,
                        size: 42, color: WarbaColors.success),
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  'Reward Credited!',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: WarbaColors.success,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  widget.amountLabel,
                  style: const TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                    color: WarbaColors.inkPrimary,
                    fontFeatures: [FontFeature.tabularFigures()],
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Verified Invoice ${widget.invoiceRef}\nAdded to your WARBA Rewards wallet.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 12.5,
                    color: WarbaColors.inkSecondary,
                  ),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Awesome!'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SparkleBurstPainter extends CustomPainter {
  final double progress;
  _SparkleBurstPainter({required this.progress});

  static const _colors = [
    WarbaColors.primary,
    WarbaColors.gold,
    WarbaColors.success,
    WarbaColors.info,
    WarbaColors.electrical,
  ];

  @override
  void paint(Canvas canvas, Size size) {
    if (progress >= 0.98) return;
    final origin = Offset(size.width / 2, 60);
    final opacity = (1.0 - progress).clamp(0.0, 1.0);
    final paint = Paint();

    for (var i = 0; i < 16; i++) {
      final angle = (i / 16) * math.pi * 2;
      final dist = 24 + (progress * 110);
      final dx = origin.dx + math.cos(angle) * dist;
      final dy = origin.dy + math.sin(angle) * dist + (progress * progress * 35);
      paint.color = _colors[i % _colors.length].withValues(alpha: opacity);
      canvas.drawCircle(Offset(dx, dy), 4.0 * (1 - progress * 0.4), paint);
    }
  }

  @override
  bool shouldRepaint(covariant _SparkleBurstPainter oldDelegate) =>
      oldDelegate.progress != progress;
}
