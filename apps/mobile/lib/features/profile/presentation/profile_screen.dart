import 'dart:convert';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/motion/motion_system.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final motionQuality = ref.watch(motionQualityProvider);
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    final wallet = ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final bills = ref.watch(liveBillsProvider).valueOrNull ?? const [];
    final notifications = ref.watch(liveNotificationsProvider).valueOrNull ?? const [];
    final unreadNotifications = notifications.where((n) => !n.read).length;
    final verifiedBillsCount = bills.where((b) => b.status == 'approved').length;
    final isMarketingStaff = profile?.isMarketingStaff ?? false;
    final shortCode = profile != null
        ? (profile.uid.length >= 6 ? profile.uid.substring(0, 6) : profile.uid)
            .toUpperCase()
        : 'PENDING';
    final memberId =
        '${isMarketingStaff ? 'WT-EMP' : 'WT-PLB'}-$shortCode';
    final displayName = profile?.fullName ??
        (isMarketingStaff ? 'WARBA Employee' : 'WARBA Plumber');
    final displayMobile = profile?.mobile ?? 'Signed-in account';
    final initials = displayName
        .trim()
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s[0].toUpperCase())
        .join();
    final photoUrl = profile?.photoUrl ?? '';
    ImageProvider? avatarProvider;
    if (photoUrl.startsWith('http')) {
      avatarProvider = NetworkImage(photoUrl);
    } else if (photoUrl.startsWith('data:image') && photoUrl.contains(',')) {
      try {
        avatarProvider = MemoryImage(base64Decode(photoUrl.split(',').last));
      } catch (_) {}
    }

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('My Profile'),
        actions: [
          IconButton(
            onPressed: () => context.push('/notifications'),
            icon: Badge(
              isLabelVisible: unreadNotifications > 0,
              label: Text('$unreadNotifications'),
              backgroundColor: WarbaColors.primary,
              child: const Icon(Icons.notifications_none_rounded),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 110),
        children: [
          StaggeredEntrance(
            index: 0,
            child: AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              borderRadius: BorderRadius.circular(22),
              child: Column(
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 30,
                        backgroundColor: WarbaColors.primary,
                        backgroundImage: avatarProvider,
                        child: avatarProvider == null
                            ? Text(
                                initials.isEmpty ? 'WT' : initials,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                ),
                              )
                            : null,
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    displayName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                OutlinedButton.icon(
                                  onPressed: () =>
                                      context.push('/profile/edit'),
                                  style: OutlinedButton.styleFrom(
                                    minimumSize: const Size(0, 32),
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 10, vertical: 4),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  icon: const Icon(Icons.edit_outlined,
                                      size: 14),
                                  label: const Text(
                                    'Edit',
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              displayMobile,
                              style: const TextStyle(
                                fontSize: 12,
                                color: WarbaColors.inkSecondary,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Row(
                              children: [
                                StatusPill(
                                  label: isMarketingStaff
                                      ? 'Employee'
                                      : 'Registered Plumber',
                                  fg: WarbaColors.info,
                                  bg: WarbaColors.infoSoft,
                                ),
                                const SizedBox(width: 6),
                                StatusPill(
                                  label: (profile?.status ?? 'active').toUpperCase(),
                                  fg: WarbaColors.success,
                                  bg: WarbaColors.successSoft,
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const Divider(height: 24),
                  Row(
                    children: [
                      if (!isMarketingStaff) ...[
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: WarbaColors.surfaceMuted,
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Bills Verified',
                                    style: TextStyle(
                                        fontSize: 11,
                                        color: WarbaColors.inkSecondary)),
                                const SizedBox(height: 4),
                                Text('$verifiedBillsCount',
                                    style: const TextStyle(
                                        fontSize: 20, fontWeight: FontWeight.w900)),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                      ],
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: WarbaColors.successSoft,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Total Earned',
                                  style: TextStyle(
                                      fontSize: 11, color: WarbaColors.success)),
                              const SizedBox(height: 4),
                              AnimatedCounter(
                                valuePaise: wallet.lifetimePaise,
                                decimals: false,
                                style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w900,
                                  color: WarbaColors.success,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Adaptive Animation Quality Control
          StaggeredEntrance(
            index: 1,
            child: AnimatedExpandableTile(
              title: 'Animation & Performance Mode',
              subtitle: 'Current: ${motionQuality.label}',
              initiallyExpanded: false,
              child: Column(
                children: MotionQuality.values.map((q) {
                  final active = motionQuality == q;
                  return ListTile(
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                    onTap: () {
                      MotionTokens.selectionHaptic(q);
                      ref.read(motionQualityProvider.notifier).state = q;
                    },
                    leading: Icon(
                      active
                          ? Icons.radio_button_checked_rounded
                          : Icons.radio_button_off_rounded,
                      color: active ? WarbaColors.primary : WarbaColors.inkMuted,
                    ),
                    title: Text(q.label,
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 13)),
                    subtitle: Text(q.description,
                        style: const TextStyle(
                            fontSize: 11, color: WarbaColors.inkSecondary)),
                  );
                }).toList(),
              ),
            ),
          ),
          const SizedBox(height: 14),

          StaggeredEntrance(
            index: 2,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: WarbaColors.border),
              ),
              child: Column(
                children: [
                  _ProfileMenuRow(
                    icon: Icons.person_outline_rounded,
                    accent: WarbaColors.inkPrimary,
                    softBg: WarbaColors.surfaceMuted,
                    title: 'View & Edit Profile',
                    subtitle: 'Photo, DOB, blood group & address',
                    onTap: () => context.push('/profile/edit'),
                  ),
                  if (!isMarketingStaff) ...[
                    const Divider(height: 1, indent: 68),
                    _ProfileMenuRow(
                      icon: Icons.handyman_rounded,
                      accent: const Color(0xFFD97706),
                      softBg: const Color(0xFFFEF3C7),
                      title: 'My Works & Portfolio',
                      subtitle: 'Add & share your completed plumbing jobs',
                      trailing: StatusPill(
                        label:
                            '${profile?.works.length ?? 0} ${(profile?.works.length ?? 0) == 1 ? 'Work' : 'Works'}',
                        fg: const Color(0xFFB45309),
                        bg: const Color(0xFFFEF3C7),
                      ),
                      onTap: () => context.push('/profile/works'),
                    ),
                  ],
                  const Divider(height: 1, indent: 68),
                  _ProfileMenuRow(
                    icon: Icons.badge_rounded,
                    accent: WarbaColors.primary,
                    softBg: WarbaColors.primarySoft,
                    title: isMarketingStaff ? 'My ID Card' : 'My Privilege Card',
                    subtitle: 'Digital QR Card · $memberId',
                    trailing: const StatusPill(
                      label: 'Active',
                      fg: WarbaColors.success,
                      bg: WarbaColors.successSoft,
                    ),
                    onTap: () => context.push('/privilege-card'),
                  ),
                  const Divider(height: 1, indent: 68),
                  _ProfileMenuRow(
                    icon: Icons.account_balance_wallet_rounded,
                    accent: WarbaColors.info,
                    softBg: WarbaColors.infoSoft,
                    title: 'Payment Method',
                    subtitle: (profile?.hasPayoutMethod ?? false)
                        ? '${profile!.payoutPlatform} · ${profile.payoutMobile}'
                        : 'Add GPay, PhonePe, Paytm',
                    onTap: () => context.push('/profile/payout-methods'),
                  ),
                  const Divider(height: 1, indent: 68),
                  _ProfileMenuRow(
                    icon: Icons.history_rounded,
                    accent: WarbaColors.success,
                    softBg: WarbaColors.successSoft,
                    title: 'Reward & Cashout History',
                    subtitle: 'Points earned & payouts',
                    onTap: () => context.push('/rewards/history'),
                  ),
                  if (!isMarketingStaff) ...[
                    const Divider(height: 1, indent: 68),
                    _ProfileMenuRow(
                      icon: Icons.receipt_long_rounded,
                      accent: WarbaColors.warning,
                      softBg: WarbaColors.warningSoft,
                      title: 'Upload Purchase Bill',
                      subtitle: 'Submit invoice for verification',
                      onTap: () => context.go('/bills'),
                    ),
                    const Divider(height: 1, indent: 68),
                    _ProfileMenuRow(
                      icon: Icons.fact_check_outlined,
                      accent: WarbaColors.plumbing,
                      softBg: WarbaColors.plumbingSoft,
                      title: 'Uploaded Bill History',
                      subtitle: 'Approved, pending & rejected bills',
                      trailing: StatusPill(
                        label: '${bills.length} ${bills.length == 1 ? 'Bill' : 'Bills'}',
                        fg: WarbaColors.info,
                        bg: WarbaColors.infoSoft,
                      ),
                      onTap: () => context.push('/bills/history'),
                    ),
                  ],
                  const Divider(height: 1, indent: 68),
                  _ProfileMenuRow(
                    icon: Icons.notifications_active_outlined,
                    accent: WarbaColors.lighting,
                    softBg: WarbaColors.lightingSoft,
                    title: 'Notifications',
                    subtitle: 'Bill approvals & offers',
                    trailing: unreadNotifications > 0
                        ? StatusPill(
                            label: '$unreadNotifications New',
                            fg: WarbaColors.primary,
                            bg: WarbaColors.primarySoft,
                          )
                        : const StatusPill(
                            label: '0 New',
                            fg: WarbaColors.inkMuted,
                            bg: WarbaColors.surfaceMuted,
                          ),
                    onTap: () => context.push('/notifications'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),

          AnimatedPremiumCard(
            onTap: () => launchWhatsAppEnquiry(
              message: 'Hello WARBA TRADERS Pullaloor desk!',
            ),
            padding: const EdgeInsets.all(14),
            child: const Row(
              children: [
                CircleAvatar(
                  backgroundColor: WarbaColors.success,
                  child: Icon(Icons.chat_rounded, color: Colors.white, size: 18),
                ),
                SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'WARBA TRADERS · Pullaloor',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                      Text(
                        '${WarbaBrandInfo.address} · ${WarbaBrandInfo.storeHours}',
                        style: TextStyle(
                            fontSize: 11, color: WarbaColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          OutlinedButton.icon(
            onPressed: () async {
              if (Firebase.apps.isNotEmpty) {
                await FirebaseAuth.instance.signOut();
              }
              if (context.mounted) context.go('/login');
            },
            style: OutlinedButton.styleFrom(backgroundColor: Colors.white),
            icon: const Icon(Icons.logout_rounded,
                size: 18, color: WarbaColors.primary),
            label: const Text('Sign Out'),
          ),
        ],
      ),
    );
  }
}

class _ProfileMenuRow extends StatelessWidget {
  final IconData icon;
  final Color accent;
  final Color softBg;
  final String title;
  final String subtitle;
  final Widget? trailing;
  final VoidCallback onTap;

  const _ProfileMenuRow({
    required this.icon,
    required this.accent,
    required this.softBg,
    required this.title,
    required this.subtitle,
    this.trailing,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      leading: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: softBg,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, color: accent, size: 20),
      ),
      title: Text(title,
          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
      subtitle: Text(subtitle,
          style: const TextStyle(fontSize: 12, color: WarbaColors.inkSecondary)),
      trailing: trailing ??
          const Icon(Icons.chevron_right_rounded, color: WarbaColors.inkMuted),
    );
  }
}
