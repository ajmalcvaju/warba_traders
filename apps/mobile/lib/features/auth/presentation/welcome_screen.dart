import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/motion/flagship_components.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_logo.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      body: WarbaLatticeBackground(
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            child: Column(
              children: [
                StaggeredEntrance(
                  index: 0,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Row(
                        children: [
                          WarbaEmblem(size: 40, elevatedCard: true),
                          SizedBox(width: 10),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                WarbaBrandInfo.name,
                                style: TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 15,
                                  letterSpacing: 0.3,
                                  color: WarbaColors.inkPrimary,
                                ),
                              ),
                              Text(
                                WarbaBrandInfo.shortLocation,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const StatusPill(
                        label: 'Kerala',
                        fg: Color(0xFF9A6B19),
                        bg: WarbaColors.goldSoft,
                      ),
                    ],
                  ),
                ),
                const Spacer(),

                // Flagship Dark-Obsidian + Maroon Architectural Showcase
                StaggeredEntrance(
                  index: 1,
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Color(0xFF1A0A0E),
                          Color(0xFF3A0E16),
                          Color(0xFF1E293B),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(28),
                      border: Border.all(
                        color: WarbaColors.gold.withValues(alpha: 0.38),
                        width: 1.2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: WarbaColors.primaryDeep.withValues(alpha: 0.25),
                          blurRadius: 28,
                          offset: const Offset(0, 14),
                        ),
                      ],
                    ),
                    child: Column(
                      children: [
                        Wrap(
                          spacing: 12,
                          runSpacing: 12,
                          alignment: WrapAlignment.center,
                          children: warbaDepartments.take(6).map((dept) {
                            return Container(
                              width: 72,
                              height: 66,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.10),
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(
                                  color: dept.accent.withValues(alpha: 0.45),
                                ),
                              ),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(dept.icon, color: Colors.white, size: 24),
                                  const SizedBox(height: 4),
                                  Text(
                                    dept.name.split(' ').first,
                                    style: TextStyle(
                                      color: Colors.white.withValues(alpha: 0.85),
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }).toList(),
                        ),
                        const SizedBox(height: 20),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                children: [
                                  CircleAvatar(
                                    radius: 4,
                                    backgroundColor: WarbaColors.success,
                                  ),
                                  SizedBox(width: 8),
                                  Text(
                                    '₹100 purchase = ₹1 reward',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: WarbaColors.inkPrimary,
                                    ),
                                  ),
                                ],
                              ),
                              Text(
                                '7 Categories',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w900,
                                  color: WarbaColors.primary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 28),

                const AnimatedTypographyReveal(
                  text: 'Build Better.\nEarn More.',
                  textAlign: TextAlign.center,
                  delayMs: 120,
                  style: TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                    height: 1.1,
                    letterSpacing: -0.8,
                    color: WarbaColors.inkPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                const StaggeredEntrance(
                  index: 2,
                  child: Text(
                    'Discover quality products, upload your purchase bills and enjoy exclusive cash rewards.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.5,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                ),
                const Spacer(),

                StaggeredEntrance(
                  index: 3,
                  child: Column(
                    children: [
                      AnimatedGradientButton(
                        label: 'Get Started',
                        icon: Icons.arrow_forward_rounded,
                        onPressed: () => context.push('/register'),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: () => context.push('/login'),
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(52),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                        ),
                        child: const Text('Login'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
