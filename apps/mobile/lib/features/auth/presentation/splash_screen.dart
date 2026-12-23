import 'dart:async';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/motion_system.dart';
import '../../../core/widgets/warba_logo.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _logoScale;
  late final Animation<double> _logoOpacity;
  late final Animation<double> _textOpacity;
  late final Animation<Offset> _textSlide;
  Timer? _navTimer;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 850),
    )..forward();

    _logoScale = Tween<double>(begin: 0.80, end: 1.0).animate(
      CurvedAnimation(
        parent: _ctrl,
        curve: const Interval(0.0, 0.58, curve: Curves.easeOutBack),
      ),
    );
    _logoOpacity = CurvedAnimation(
      parent: _ctrl,
      curve: const Interval(0.0, 0.45, curve: Curves.easeOut),
    );
    _textOpacity = CurvedAnimation(
      parent: _ctrl,
      curve: const Interval(0.42, 0.90, curve: Curves.easeOut),
    );
    _textSlide = Tween<Offset>(
      begin: const Offset(0, 0.25),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _ctrl,
        curve: const Interval(0.42, 0.90, curve: MotionTokens.emphasized),
      ),
    );

    // Fast, non-blocking startup transition with persistent Firebase Auth session resume
    _navTimer = Timer(const Duration(milliseconds: 1150), _resolveNextRoute);
  }

  Future<void> _resolveNextRoute() async {
    if (!mounted) return;
    if (Firebase.apps.isEmpty) {
      context.go('/welcome');
      return;
    }

    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      context.go('/welcome');
      return;
    }

    try {
      final snap = await FirebaseFirestore.instance
          .collection('users')
          .doc(user.uid)
          .get();
      if (!mounted) return;
      if (!snap.exists) {
        // Account deleted by Super Admin — sign out cleanly
        await FirebaseAuth.instance.signOut();
        if (mounted) context.go('/welcome');
        return;
      }
      final status = (snap.data()?['status'] as String?) ?? 'pending';
      if (status == 'approved') {
        context.go('/home');
      } else if (status == 'rejected') {
        context.go('/account-status/rejected');
      } else if (status == 'suspended') {
        context.go('/account-status/suspended');
      } else {
        context.go('/account-status/pending');
      }
    } catch (_) {
      // Offline fallback: keep already-signed-in plumber logged in
      if (mounted) context.go('/home');
    }
  }

  @override
  void dispose() {
    _navTimer?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFFFFFFF), Color(0xFFFDF5F6), Color(0xFFF6F8FB)],
          ),
        ),
        child: SafeArea(
          child: Stack(
            children: [
              // Subtle ambient brand halo
              Positioned(
                top: -80,
                right: -60,
                child: Container(
                  width: 240,
                  height: 240,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: WarbaColors.primary.withValues(alpha: 0.05),
                  ),
                ),
              ),
              Positioned(
                bottom: -70,
                left: -50,
                child: Container(
                  width: 220,
                  height: 220,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: WarbaColors.gold.withValues(alpha: 0.08),
                  ),
                ),
              ),
              Column(
                children: [
                  const Spacer(),
                  Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        reduceMotion
                            ? const WarbaEmblem(size: 102, elevatedCard: true)
                            : FadeTransition(
                                opacity: _logoOpacity,
                                child: ScaleTransition(
                                  scale: _logoScale,
                                  child: const WarbaEmblem(
                                    size: 102,
                                    elevatedCard: true,
                                  ),
                                ),
                              ),
                        const SizedBox(height: 24),
                        reduceMotion
                            ? const _BrandTitleBlock()
                            : FadeTransition(
                                opacity: _textOpacity,
                                child: SlideTransition(
                                  position: _textSlide,
                                  child: const _BrandTitleBlock(),
                                ),
                              ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.4,
                      color: WarbaColors.primary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    WarbaBrandInfo.shortLocation,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: WarbaColors.inkSecondary,
                      letterSpacing: 0.2,
                    ),
                  ),
                  const SizedBox(height: 28),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BrandTitleBlock extends StatelessWidget {
  const _BrandTitleBlock();

  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        Text(
          WarbaBrandInfo.name,
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.8,
            color: WarbaColors.inkPrimary,
          ),
        ),
        SizedBox(height: 6),
        Text(
          WarbaBrandInfo.tagline,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w700,
            color: WarbaColors.primary,
          ),
        ),
      ],
    );
  }
}
