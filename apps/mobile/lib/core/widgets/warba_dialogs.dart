import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../app/theme.dart';

/// Converts any raw backend / Firebase / platform exception text into a clean,
/// user-friendly message so technical stack/SDK errors never appear in popups.
String sanitizeWarbaMessage(
  String raw, {
  String fallback = 'Something went wrong. Please try again.',
}) {
  final text = raw.trim();
  if (text.isEmpty) return fallback;
  final lower = text.toLowerCase();
  final looksTechnical = text.contains('[cloud_firestore/') ||
      text.contains('[firebase_') ||
      lower.contains('firebaseexception') ||
      lower.contains('platformexception') ||
      lower.contains('socketexception') ||
      lower.contains('clientexception') ||
      lower.contains('handshakeexception') ||
      lower.contains('formatexception') ||
      lower.contains('invalid-argument') ||
      lower.contains('failed-precondition') ||
      lower.contains('permission-denied') ||
      lower.contains('unauthenticated') ||
      lower.contains('deadline-exceeded') ||
      lower.startsWith('exception:');

  if (!looksTechnical) return text;

  if (lower.contains('invalid-argument') ||
      lower.contains('exceeds') ||
      lower.contains('maximum size')) {
    return 'The selected photos are too large to save together. Please select fewer photos or remove an older item and try again.';
  }
  if (lower.contains('permission-denied') || lower.contains('unauthenticated')) {
    return 'Please sign in again or contact WARBA TRADERS support to complete this action.';
  }
  if (lower.contains('unavailable') ||
      lower.contains('network') ||
      lower.contains('socketexception') ||
      lower.contains('clientexception') ||
      lower.contains('deadline-exceeded')) {
    return 'Unable to connect right now. Please check your internet connection and try again.';
  }
  return fallback;
}

/// Shows an attractive, smoothly animated WARBA TRADERS alert popup dialog.
Future<void> showWarbaPopupDialog(
  BuildContext context, {
  required String title,
  required String message,
  IconData icon = Icons.info_outline_rounded,
  Color accentColor = WarbaColors.primary,
  Color accentSoftColor = WarbaColors.primarySoft,
  String primaryLabel = 'Okay',
  VoidCallback? onPrimary,
  String? secondaryLabel,
  VoidCallback? onSecondary,
}) {
  final cleanMessage = sanitizeWarbaMessage(message);
  HapticFeedback.mediumImpact();
  return showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Dismiss',
    barrierColor: Colors.black.withValues(alpha: 0.48),
    transitionDuration: const Duration(milliseconds: 240),
    pageBuilder: (ctx, _, __) => const SizedBox.shrink(),
    transitionBuilder: (ctx, anim, _, __) {
      final curved = CurvedAnimation(parent: anim, curve: Curves.easeOutBack);
      return FadeTransition(
        opacity: anim,
        child: ScaleTransition(
          scale: Tween<double>(begin: 0.88, end: 1.0).animate(curved),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 26),
              child: Material(
                color: Colors.transparent,
                child: Container(
                  width: double.infinity,
                  constraints: const BoxConstraints(maxWidth: 360),
                  padding: const EdgeInsets.fromLTRB(22, 24, 22, 20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(26),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.18),
                        blurRadius: 30,
                        offset: const Offset(0, 14),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 60,
                        height: 60,
                        decoration: BoxDecoration(
                          color: accentSoftColor,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(icon, color: accentColor, size: 30),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        title,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          color: WarbaColors.inkPrimary,
                          letterSpacing: -0.2,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        cleanMessage,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13.5,
                          height: 1.45,
                          color: WarbaColors.inkSecondary,
                        ),
                      ),
                      const SizedBox(height: 22),
                      Row(
                        children: [
                          if (secondaryLabel != null) ...[
                            Expanded(
                              child: OutlinedButton(
                                onPressed: () {
                                  Navigator.of(ctx).pop();
                                  onSecondary?.call();
                                },
                                style: OutlinedButton.styleFrom(
                                  minimumSize: const Size.fromHeight(46),
                                  side: const BorderSide(
                                    color: WarbaColors.border,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                ),
                                child: Text(
                                  secondaryLabel,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    color: WarbaColors.inkPrimary,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                          ],
                          Expanded(
                            child: ElevatedButton(
                              onPressed: () {
                                Navigator.of(ctx).pop();
                                onPrimary?.call();
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: accentColor,
                                foregroundColor: Colors.white,
                                minimumSize: const Size.fromHeight(46),
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(14),
                                ),
                              ),
                              child: Text(
                                primaryLabel,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}

/// Full-screen pinch-to-zoom image preview lightbox supporting single or multi-page images.
Future<void> showWarbaImagePreviewDialog(
  BuildContext context, {
  required List<ImageProvider> images,
  int initialIndex = 0,
  String title = 'Image Preview',
}) {
  if (images.isEmpty) return Future.value();
  final safeIndex = initialIndex.clamp(0, images.length - 1);
  return showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Close Preview',
    barrierColor: Colors.black.withValues(alpha: 0.9),
    transitionDuration: const Duration(milliseconds: 220),
    pageBuilder: (ctx, _, __) {
      return _WarbaImagePreviewModal(
        images: images,
        initialIndex: safeIndex,
        title: title,
      );
    },
  );
}

class _WarbaImagePreviewModal extends StatefulWidget {
  final List<ImageProvider> images;
  final int initialIndex;
  final String title;

  const _WarbaImagePreviewModal({
    required this.images,
    required this.initialIndex,
    required this.title,
  });

  @override
  State<_WarbaImagePreviewModal> createState() =>
      _WarbaImagePreviewModalState();
}

class _WarbaImagePreviewModalState extends State<_WarbaImagePreviewModal> {
  late final PageController _pageCtrl;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _pageCtrl = PageController(initialPage: widget.initialIndex);
  }

  @override
  void dispose() {
    _pageCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final total = widget.images.length;
    return Material(
      color: Colors.transparent,
      child: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 12, 8),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        if (total > 1)
                          Text(
                            'Page ${_currentIndex + 1} of $total · Swipe or pinch to zoom',
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 11.5,
                            ),
                          )
                        else
                          const Text(
                            'Pinch to zoom',
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 11.5,
                            ),
                          ),
                      ],
                    ),
                  ),
                  IconButton.filled(
                    onPressed: () => Navigator.of(context).pop(),
                    style: IconButton.styleFrom(
                      backgroundColor: Colors.white.withValues(alpha: 0.16),
                      foregroundColor: Colors.white,
                    ),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _pageCtrl,
                itemCount: total,
                onPageChanged: (i) => setState(() => _currentIndex = i),
                itemBuilder: (_, idx) {
                  return InteractiveViewer(
                    minScale: 0.8,
                    maxScale: 4.0,
                    child: Center(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: Image(
                            image: widget.images[idx],
                            fit: BoxFit.contain,
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            if (total > 1)
              Padding(
                padding: const EdgeInsets.only(bottom: 16, top: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(total, (i) {
                    final active = i == _currentIndex;
                    return AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      margin: const EdgeInsets.symmetric(horizontal: 4),
                      width: active ? 22 : 7,
                      height: 7,
                      decoration: BoxDecoration(
                        color: active ? Colors.white : Colors.white38,
                        borderRadius: BorderRadius.circular(99),
                      ),
                    );
                  }),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
