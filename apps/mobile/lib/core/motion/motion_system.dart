import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

/// Adaptive motion quality tiers so mid-range and low-end Android devices
/// stay fast and responsive while flagship devices enjoy full visual polish.
enum MotionQuality {
  premium('Premium', 'Full transitions, subtle parallax & celebrations'),
  balanced('Balanced', 'Lightweight transitions & simplified effects'),
  reduced('Reduced Motion', 'Minimal opacity transitions for accessibility');

  final String label;
  final String description;
  const MotionQuality(this.label, this.description);
}

final motionQualityProvider =
    StateProvider<MotionQuality>((ref) => MotionQuality.premium);

/// Effective motion quality honoring both user preference and OS accessibility.
MotionQuality resolveMotionQuality(BuildContext context, MotionQuality pref) {
  if (MediaQuery.maybeOf(context)?.disableAnimations ?? false) {
    return MotionQuality.reduced;
  }
  return pref;
}

class MotionTokens {
  MotionTokens._();

  // Calibrated timing scale (ms)
  static const Duration touch = Duration(milliseconds: 100);
  static const Duration button = Duration(milliseconds: 150);
  static const Duration component = Duration(milliseconds: 220);
  static const Duration cardEntrance = Duration(milliseconds: 300);
  static const Duration page = Duration(milliseconds: 280);
  static const Duration stagger = Duration(milliseconds: 45);
  static const Duration success = Duration(milliseconds: 520);
  static const Duration celebration = Duration(milliseconds: 1000);

  // Curves
  static const Curve standard = Curves.easeOutCubic;
  static const Curve emphasized = Curves.easeOutQuart;
  static const Curve snappy = Curves.easeOutBack;

  // Spring physics
  static const SpringDescription gentleSpring = SpringDescription(
    mass: 1.0,
    stiffness: 280.0,
    damping: 22.0,
  );

  static void lightHaptic(MotionQuality quality) {
    if (quality != MotionQuality.reduced) {
      HapticFeedback.lightImpact();
    }
  }

  static void selectionHaptic(MotionQuality quality) {
    if (quality != MotionQuality.reduced) {
      HapticFeedback.selectionClick();
    }
  }

  static void mediumHaptic(MotionQuality quality) {
    if (quality != MotionQuality.reduced) {
      HapticFeedback.mediumImpact();
    }
  }
}

/// Consistent GoRouter page transitions (shared-axis / fade-through / slide-up).
enum WarbaTransitionStyle { fadeThrough, sharedAxisHorizontal, slideUp }

CustomTransitionPage<T> buildWarbaTransitionPage<T>({
  required GoRouterState state,
  required Widget child,
  WarbaTransitionStyle style = WarbaTransitionStyle.sharedAxisHorizontal,
}) {
  return CustomTransitionPage<T>(
    key: state.pageKey,
    child: child,
    transitionDuration: MotionTokens.page,
    reverseTransitionDuration: const Duration(milliseconds: 220),
    transitionsBuilder: (context, animation, secondaryAnimation, child) {
      final reduceMotion = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
      if (reduceMotion) {
        return FadeTransition(opacity: animation, child: child);
      }

      final curved = CurvedAnimation(
        parent: animation,
        curve: MotionTokens.standard,
      );

      switch (style) {
        case WarbaTransitionStyle.fadeThrough:
          return FadeTransition(
            opacity: curved,
            child: ScaleTransition(
              scale: Tween<double>(begin: 0.96, end: 1.0).animate(curved),
              child: child,
            ),
          );
        case WarbaTransitionStyle.slideUp:
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, 0.08),
                end: Offset.zero,
              ).animate(curved),
              child: child,
            ),
          );
        case WarbaTransitionStyle.sharedAxisHorizontal:
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0.06, 0),
                end: Offset.zero,
              ).animate(curved),
              child: child,
            ),
          );
      }
    },
  );
}
