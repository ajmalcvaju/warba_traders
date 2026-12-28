import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/motion/motion_system.dart';
import '../core/services/live_firestore_providers.dart';
import '../features/auth/presentation/account_status_screen.dart';
import '../features/auth/presentation/forgot_password_screen.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/auth/presentation/register_screen.dart';
import '../features/auth/presentation/splash_screen.dart';
import '../features/auth/presentation/welcome_screen.dart';
import '../features/bills/presentation/bill_history_screen.dart';
import '../features/bills/presentation/upload_bill_screen.dart';
import '../features/catalogue/presentation/product_detail_screen.dart';
import '../features/catalogue/presentation/product_listing_screen.dart';
import '../features/home/presentation/home_screen.dart';
import '../features/notifications/presentation/notifications_screen.dart';
import '../features/privilege_card/presentation/privilege_card_screen.dart';
import '../features/profile/presentation/edit_profile_screen.dart';
import '../features/profile/presentation/my_works_screen.dart';
import '../features/profile/presentation/payout_methods_screen.dart';
import '../features/profile/presentation/profile_screen.dart';
import '../features/rewards/presentation/redeem_cash_screen.dart';
import '../features/rewards/presentation/redemption_success_screen.dart';
import '../features/rewards/presentation/reward_history_screen.dart';
import '../features/rewards/presentation/rewards_screen.dart';
import 'theme.dart';

final GoRouter warbaRouter = GoRouter(
  initialLocation: '/splash',
  routes: [
    GoRoute(
      path: '/splash',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: const SplashScreen(),
      ),
    ),
    GoRoute(
      path: '/welcome',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: const WelcomeScreen(),
      ),
    ),
    GoRoute(
      path: '/login',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: const LoginScreen(),
      ),
    ),
    GoRoute(
      path: '/register',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: const RegisterScreen(),
      ),
    ),
    GoRoute(
      path: '/forgot-password',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.slideUp,
        child: const ForgotPasswordScreen(),
      ),
    ),
    GoRoute(
      path: '/account-status/:status',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: AccountStatusScreen(
          status: state.pathParameters['status'] ?? 'pending',
        ),
      ),
    ),

    // Preserved 5-tab StatefulShellRoute with Floating Premium Navigation Bar
    StatefulShellRoute.indexedStack(
      builder: (context, state, navigationShell) {
        return _FloatingWarbaBottomNavShell(navigationShell: navigationShell);
      },
      branches: [
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/home',
              builder: (_, __) => const HomeScreen(),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/products',
              builder: (_, __) => const ProductListingScreen(
                categorySlug: 'all',
                isRootTab: true,
              ),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/bills',
              builder: (_, __) => const UploadBillScreen(),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/rewards',
              builder: (_, __) => const RewardsScreen(),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/profile',
              builder: (_, __) => const ProfileScreen(),
            ),
          ],
        ),
      ],
    ),

    // Secondary detail & flow routes with calibrated transitions
    GoRoute(
      path: '/products/category/:slug',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: ProductListingScreen(
          categorySlug: state.pathParameters['slug'] ?? 'plumbing',
        ),
      ),
    ),
    GoRoute(
      path: '/products/:id',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: ProductDetailScreen(
          productId: state.pathParameters['id'] ?? 'wt-zol-bv25',
        ),
      ),
    ),
    GoRoute(
      path: '/rewards/redeem',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.slideUp,
        child: const RedeemCashScreen(),
      ),
    ),
    GoRoute(
      path: '/rewards/redeem/success',
      pageBuilder: (_, state) {
        final extra = state.extra as Map<String, dynamic>?;
        return buildWarbaTransitionPage(
          state: state,
          style: WarbaTransitionStyle.fadeThrough,
          child: RedemptionSuccessScreen(
            amountPaise: (extra?['amountPaise'] as int?) ?? 0,
            channel: (extra?['channel'] as String?) ?? 'Cash at Store',
            referenceId: (extra?['referenceId'] as String?) ?? 'RED-LIVE',
            remainingPaise: extra?['remainingPaise'] as int?,
          ),
        );
      },
    ),
    GoRoute(
      path: '/bills/history',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: const BillHistoryScreen(),
      ),
    ),
    GoRoute(
      path: '/rewards/history',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: const RewardHistoryScreen(),
      ),
    ),
    GoRoute(
      path: '/profile/edit',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: const EditProfileScreen(),
      ),
    ),
    GoRoute(
      path: '/profile/payout-methods',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: const PayoutMethodsScreen(),
      ),
    ),
    GoRoute(
      path: '/profile/works',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.sharedAxisHorizontal,
        child: const MyWorksScreen(),
      ),
    ),
    GoRoute(
      path: '/notifications',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.slideUp,
        child: const NotificationsScreen(),
      ),
    ),
    GoRoute(
      path: '/privilege-card',
      pageBuilder: (_, state) => buildWarbaTransitionPage(
        state: state,
        style: WarbaTransitionStyle.fadeThrough,
        child: const PrivilegeCardScreen(),
      ),
    ),
  ],
);

class _NavItemSpec {
  final int branchIndex;
  final String label;
  final IconData icon;
  final IconData activeIcon;
  const _NavItemSpec(this.branchIndex, this.label, this.icon, this.activeIcon);
}

const _allNavItems = [
  _NavItemSpec(0, 'Home', Icons.home_outlined, Icons.home_rounded),
  _NavItemSpec(1, 'Products', Icons.category_outlined, Icons.category_rounded),
  _NavItemSpec(2, 'My Bills', Icons.receipt_long_outlined, Icons.receipt_long_rounded),
  _NavItemSpec(3, 'Rewards', Icons.stars_outlined, Icons.stars_rounded),
  _NavItemSpec(4, 'Profile', Icons.person_outline_rounded, Icons.person_rounded),
];

class _FloatingWarbaBottomNavShell extends ConsumerWidget {
  final StatefulNavigationShell navigationShell;
  const _FloatingWarbaBottomNavShell({required this.navigationShell});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final quality =
        resolveMotionQuality(context, ref.watch(motionQualityProvider));
    final isEmployee =
        ref.watch(liveUserProfileProvider).valueOrNull?.isMarketingStaff ??
            false;
    final visibleItems = isEmployee
        ? _allNavItems.where((item) => item.branchIndex != 2).toList()
        : _allNavItems;
    final currentBranch = navigationShell.currentIndex;
    final activeVisualIndex = visibleItems
        .indexWhere((item) => item.branchIndex == currentBranch)
        .clamp(0, visibleItems.length - 1);
    final alignX = visibleItems.length <= 1
        ? 0.0
        : -1.0 + (activeVisualIndex * (2.0 / (visibleItems.length - 1)));

    return Scaffold(
      extendBody: true,
      body: navigationShell,
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.fromLTRB(14, 0, 14, 12),
        child: RepaintBoundary(
          child: Container(
            height: 70,
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.97),
              borderRadius: BorderRadius.circular(26),
              border:
                  Border.all(color: WarbaColors.border.withValues(alpha: 0.9)),
              boxShadow: [
                BoxShadow(
                  color: WarbaColors.inkPrimary.withValues(alpha: 0.12),
                  blurRadius: 26,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: Stack(
              children: [
                // Smooth sliding maroon selection capsule
                AnimatedAlign(
                  alignment: Alignment(alignX, 0),
                  duration: quality == MotionQuality.reduced
                      ? Duration.zero
                      : const Duration(milliseconds: 240),
                  curve: MotionTokens.emphasized,
                  child: FractionallySizedBox(
                    widthFactor: 1 / visibleItems.length,
                    heightFactor: 1.0,
                    child: Container(
                      decoration: BoxDecoration(
                        gradient: WarbaColors.maroonCardGradient,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: WarbaColors.primary.withValues(alpha: 0.30),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                Row(
                  children: List.generate(visibleItems.length, (i) {
                    final item = visibleItems[i];
                    final selected = i == activeVisualIndex;
                    return Expanded(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () {
                          MotionTokens.selectionHaptic(quality);
                          navigationShell.goBranch(
                            item.branchIndex,
                            initialLocation: item.branchIndex == currentBranch,
                          );
                        },
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            AnimatedScale(
                              scale: (selected &&
                                      quality != MotionQuality.reduced)
                                  ? 1.12
                                  : 1.0,
                              duration: MotionTokens.button,
                              curve: MotionTokens.snappy,
                              child: Icon(
                                selected ? item.activeIcon : item.icon,
                                size: 21,
                                color: selected
                                    ? Colors.white
                                    : WarbaColors.inkMuted,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              item.label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: selected
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                                color: selected
                                    ? Colors.white
                                    : WarbaColors.inkSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
