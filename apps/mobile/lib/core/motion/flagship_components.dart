import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../app/theme.dart';
import 'motion_system.dart';

/// Subtle architectural geometric lattice inspired by the official WARBA TRADERS
/// visiting card. Wrapped in RepaintBoundary so it is rasterized once into a GPU
/// layer with zero per-frame CPU overhead.
class WarbaLatticeBackground extends StatelessWidget {
  final Widget child;
  final Color? tint;

  const WarbaLatticeBackground({
    super.key,
    required this.child,
    this.tint,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned.fill(
          child: RepaintBoundary(
            child: IgnorePointer(
              child: CustomPaint(
                painter: _LatticePainter(
                  color: (tint ?? WarbaColors.primary).withValues(alpha: 0.04),
                ),
              ),
            ),
          ),
        ),
        child,
      ],
    );
  }
}

class _LatticePainter extends CustomPainter {
  final Color color;
  _LatticePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.0
      ..style = PaintingStyle.stroke;

    const step = 36.0;
    for (double y = 0; y < size.height + step; y += step) {
      for (double x = 0; x < size.width + step; x += step) {
        final offsetX = ((y ~/ step).isOdd) ? step / 2 : 0.0;
        final cx = x + offsetX;
        final path = Path()
          ..moveTo(cx, y - 10)
          ..lineTo(cx + 10, y)
          ..lineTo(cx, y + 10)
          ..lineTo(cx - 10, y)
          ..close();
        canvas.drawPath(path, paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _LatticePainter oldDelegate) =>
      oldDelegate.color != color;
}

/// Masked editorial headline reveal using GPU-composited SlideTransition + FadeTransition.
class AnimatedTypographyReveal extends ConsumerStatefulWidget {
  final String text;
  final TextStyle style;
  final TextAlign textAlign;
  final int delayMs;

  const AnimatedTypographyReveal({
    super.key,
    required this.text,
    required this.style,
    this.textAlign = TextAlign.start,
    this.delayMs = 0,
  });

  @override
  ConsumerState<AnimatedTypographyReveal> createState() =>
      _AnimatedTypographyRevealState();
}

class _AnimatedTypographyRevealState
    extends ConsumerState<AnimatedTypographyReveal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<Offset> _slide;
  late final Animation<double> _fade;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 420),
    );
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.35),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _ctrl, curve: MotionTokens.emphasized));
    _fade = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);

    if (widget.delayMs == 0) {
      _ctrl.forward();
    } else {
      _timer = Timer(Duration(milliseconds: widget.delayMs), () {
        if (mounted) _ctrl.forward();
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));
    if (quality == MotionQuality.reduced) {
      return Text(widget.text, textAlign: widget.textAlign, style: widget.style);
    }

    return ClipRect(
      child: FadeTransition(
        opacity: _fade,
        child: SlideTransition(
          position: _slide,
          child: Text(
            widget.text,
            textAlign: widget.textAlign,
            style: widget.style,
          ),
        ),
      ),
    );
  }
}

/// Data model for the scroll-linked parallax promotional banner carousel.
class ParallaxBannerData {
  final String badge;
  final String title;
  final String subtitle;
  final String cta;
  final String route;
  final IconData watermarkIcon;
  final List<Color> gradient;
  final String? imageUrl;

  const ParallaxBannerData({
    required this.badge,
    required this.title,
    required this.subtitle,
    required this.cta,
    required this.route,
    required this.watermarkIcon,
    required this.gradient,
    this.imageUrl,
  });
}

/// True scroll-linked parallax carousel: as the user swipes, the background
/// architectural watermark and foreground text glide at different depth speeds.
/// Automatically pauses when dragged or when the app enters background.
class ParallaxPromoCarousel extends ConsumerStatefulWidget {
  final List<ParallaxBannerData> slides;
  final ValueChanged<String> onNavigate;

  const ParallaxPromoCarousel({
    super.key,
    required this.slides,
    required this.onNavigate,
  });

  @override
  ConsumerState<ParallaxPromoCarousel> createState() =>
      _ParallaxPromoCarouselState();
}

class _ParallaxPromoCarouselState extends ConsumerState<ParallaxPromoCarousel>
    with WidgetsBindingObserver {
  final _pageCtrl = PageController(viewportFraction: 0.92);
  int _activeIndex = 0;
  Timer? _autoTimer;
  bool _isDragging = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _startTimer();
  }

  void _startTimer() {
    _autoTimer?.cancel();
    if (widget.slides.length <= 1) return;
    _autoTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!mounted ||
          _isDragging ||
          !_pageCtrl.hasClients ||
          widget.slides.length <= 1) {
        return;
      }
      final quality =
          resolveMotionQuality(context, ref.read(motionQualityProvider));
      if (quality == MotionQuality.reduced) return;

      final next = (_activeIndex + 1) % widget.slides.length;
      _pageCtrl.animateToPage(
        next,
        duration: const Duration(milliseconds: 520),
        curve: MotionTokens.emphasized,
      );
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _startTimer();
    } else {
      _autoTimer?.cancel();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _autoTimer?.cancel();
    _pageCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));

    return Column(
      children: [
        SizedBox(
          height: 206,
          child: NotificationListener<ScrollNotification>(
            onNotification: (n) {
              if (n is ScrollStartNotification && n.dragDetails != null) {
                _isDragging = true;
              } else if (n is ScrollEndNotification) {
                _isDragging = false;
              }
              return false;
            },
            child: PageView.builder(
              controller: _pageCtrl,
              itemCount: widget.slides.length,
              onPageChanged: (i) => setState(() => _activeIndex = i),
              itemBuilder: (context, index) {
                final slide = widget.slides[index];
                return AnimatedBuilder(
                  animation: _pageCtrl,
                  builder: (context, _) {
                    double pageOffset = 0.0;
                    if (_pageCtrl.position.haveDimensions) {
                      pageOffset = (_pageCtrl.page ?? _activeIndex.toDouble()) - index;
                    }
                    final clamped = pageOffset.clamp(-1.0, 1.0);
                    final scale = quality == MotionQuality.reduced
                        ? 1.0
                        : 1.0 - (clamped.abs() * 0.045);
                    final parallaxX =
                        quality == MotionQuality.premium ? clamped * 44.0 : 0.0;

                    return Transform.scale(
                      scale: scale,
                      child: RepaintBoundary(
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () {
                            MotionTokens.lightHaptic(quality);
                            widget.onNavigate(slide.route);
                          },
                          child: Container(
                            margin: const EdgeInsets.symmetric(horizontal: 5),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                              colors: slide.gradient,
                            ),
                            borderRadius: BorderRadius.circular(26),
                            boxShadow: [
                              BoxShadow(
                                color: slide.gradient.first.withValues(alpha: 0.28),
                                blurRadius: 20,
                                offset: const Offset(0, 10),
                              ),
                            ],
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(26),
                            child: Stack(
                              children: [
                                if (slide.imageUrl != null &&
                                    slide.imageUrl!.startsWith('http')) ...[
                                  Positioned.fill(
                                    child: Image.network(
                                      slide.imageUrl!,
                                      fit: BoxFit.cover,
                                      errorBuilder: (_, __, ___) =>
                                          const SizedBox.shrink(),
                                    ),
                                  ),
                                  Positioned.fill(
                                    child: DecoratedBox(
                                      decoration: BoxDecoration(
                                        gradient: LinearGradient(
                                          begin: Alignment.centerLeft,
                                          end: Alignment.centerRight,
                                          colors: [
                                            Colors.black.withValues(alpha: 0.78),
                                            Colors.black.withValues(alpha: 0.35),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                                // Parallax background emblem
                                Positioned(
                                  right: -18 + parallaxX,
                                  bottom: -18,
                                  child: Icon(
                                    slide.watermarkIcon,
                                    size: 148,
                                    color: Colors.white.withValues(alpha: 0.11),
                                  ),
                                ),
                                // Subtle top gloss highlight
                                Positioned(
                                  top: -50,
                                  left: -30 - (parallaxX * 0.4),
                                  child: Container(
                                    width: 170,
                                    height: 170,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: Colors.white.withValues(alpha: 0.08),
                                    ),
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(20),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 11, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFFACC15),
                                          borderRadius: BorderRadius.circular(999),
                                        ),
                                        child: Text(
                                          slide.badge,
                                          style: const TextStyle(
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w900,
                                            color: Color(0xFF1E293B),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 10),
                                      Transform.translate(
                                        offset: Offset(parallaxX * 0.22, 0),
                                        child: Text(
                                          slide.title,
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 19.5,
                                            fontWeight: FontWeight.w900,
                                            height: 1.15,
                                            letterSpacing: -0.3,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        slide.subtitle,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          color: Colors.white.withValues(alpha: 0.86),
                                          fontSize: 11.5,
                                          height: 1.35,
                                        ),
                                      ),
                                      const Spacer(),
                                      Material(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(999),
                                        child: InkWell(
                                          borderRadius: BorderRadius.circular(999),
                                          onTap: () {
                                            MotionTokens.lightHaptic(quality);
                                            widget.onNavigate(slide.route);
                                          },
                                          child: Padding(
                                            padding: const EdgeInsets.symmetric(
                                                horizontal: 14, vertical: 8),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Text(
                                                  slide.cta,
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w800,
                                                    color: WarbaColors.inkPrimary,
                                                  ),
                                                ),
                                                const SizedBox(width: 6),
                                                const Icon(
                                                  Icons.arrow_forward_rounded,
                                                  size: 14,
                                                  color: WarbaColors.inkPrimary,
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                  },
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(widget.slides.length, (i) {
            final active = i == _activeIndex;
            return AnimatedContainer(
              duration: MotionTokens.button,
              curve: MotionTokens.standard,
              margin: const EdgeInsets.symmetric(horizontal: 3),
              height: 6,
              width: active ? 24 : 6,
              decoration: BoxDecoration(
                color: active ? WarbaColors.primary : WarbaColors.border,
                borderRadius: BorderRadius.circular(999),
              ),
            );
          }),
        ),
      ],
    );
  }
}

/// Guided document scanner viewfinder with animated laser sweep ONLY while
/// `isScanning` is true (zero idle battery drain when inactive).
class AnimatedInvoiceScannerFrame extends ConsumerStatefulWidget {
  final bool isScanning;
  final String? attachedFileName;
  final VoidCallback onScanTap;

  const AnimatedInvoiceScannerFrame({
    super.key,
    required this.isScanning,
    this.attachedFileName,
    required this.onScanTap,
  });

  @override
  ConsumerState<AnimatedInvoiceScannerFrame> createState() =>
      _AnimatedInvoiceScannerFrameState();
}

class _AnimatedInvoiceScannerFrameState
    extends ConsumerState<AnimatedInvoiceScannerFrame>
    with SingleTickerProviderStateMixin {
  late final AnimationController _laserCtrl;

  @override
  void initState() {
    super.initState();
    _laserCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    );
    if (widget.isScanning) {
      _laserCtrl.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant AnimatedInvoiceScannerFrame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isScanning && !_laserCtrl.isAnimating) {
      _laserCtrl.repeat(reverse: true);
    } else if (!widget.isScanning && _laserCtrl.isAnimating) {
      _laserCtrl.stop();
    }
  }

  @override
  void dispose() {
    _laserCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final quality = resolveMotionQuality(context, ref.watch(motionQualityProvider));

    return RepaintBoundary(
      child: GestureDetector(
        onTap: widget.onScanTap,
        child: Container(
          height: 156,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
            ),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: widget.isScanning
                  ? WarbaColors.gold
                  : WarbaColors.info.withValues(alpha: 0.4),
              width: 1.5,
            ),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Stack(
              children: [
                // Viewfinder corner brackets
                Positioned.fill(
                  child: CustomPaint(
                    painter: _ScannerBracketPainter(
                      color: widget.isScanning
                          ? WarbaColors.gold
                          : Colors.white.withValues(alpha: 0.55),
                    ),
                  ),
                ),
                // Animated scanning laser line (active ONLY while scanning)
                if (widget.isScanning && quality != MotionQuality.reduced)
                  AnimatedBuilder(
                    animation: _laserCtrl,
                    builder: (context, _) {
                      return Positioned(
                        top: 18 + (_laserCtrl.value * 116),
                        left: 18,
                        right: 18,
                        child: Container(
                          height: 2.5,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [
                                Colors.transparent,
                                WarbaColors.gold,
                                Colors.white,
                                WarbaColors.gold,
                                Colors.transparent,
                              ],
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: WarbaColors.gold.withValues(alpha: 0.7),
                                blurRadius: 10,
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Icon(
                          widget.isScanning
                              ? Icons.document_scanner_rounded
                              : widget.attachedFileName != null
                                  ? Icons.check_circle_rounded
                                  : Icons.camera_enhance_rounded,
                          color: widget.isScanning
                              ? WarbaColors.gold
                              : widget.attachedFileName != null
                                  ? WarbaColors.success
                                  : Colors.white,
                          size: 26,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        widget.isScanning
                            ? 'Reading invoice with ML Kit OCR...'
                            : widget.attachedFileName != null
                                ? 'Attached: ${widget.attachedFileName}'
                                : 'Tap to Scan WARBA TRADERS Invoice',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        widget.isScanning
                            ? 'Aligning invoice number, GSTIN & total amount'
                            : 'Auto-edge guidance · Instant 1% reward eligibility',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.72),
                          fontSize: 11,
                        ),
                      ),
                    ],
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

class _ScannerBracketPainter extends CustomPainter {
  final Color color;
  _ScannerBracketPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = color
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    const pad = 16.0;
    const len = 20.0;

    // Top-left
    canvas.drawPath(
      Path()
        ..moveTo(pad, pad + len)
        ..lineTo(pad, pad)
        ..lineTo(pad + len, pad),
      p,
    );
    // Top-right
    canvas.drawPath(
      Path()
        ..moveTo(size.width - pad - len, pad)
        ..lineTo(size.width - pad, pad)
        ..lineTo(size.width - pad, pad + len),
      p,
    );
    // Bottom-left
    canvas.drawPath(
      Path()
        ..moveTo(pad, size.height - pad - len)
        ..lineTo(pad, size.height - pad)
        ..lineTo(pad + len, size.height - pad),
      p,
    );
    // Bottom-right
    canvas.drawPath(
      Path()
        ..moveTo(size.width - pad - len, size.height - pad)
        ..lineTo(size.width - pad, size.height - pad)
        ..lineTo(size.width - pad, size.height - pad - len),
      p,
    );
  }

  @override
  bool shouldRepaint(covariant _ScannerBracketPainter oldDelegate) =>
      oldDelegate.color != color;
}
