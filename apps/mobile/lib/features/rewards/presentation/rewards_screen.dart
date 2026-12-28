import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';

class RewardsScreen extends ConsumerWidget {
  const RewardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final wallet =
        ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    final isEmployee = profile?.isMarketingStaff ?? false;
    final liveTxs =
        ref.watch(liveTransactionsProvider).valueOrNull ?? const [];
    final liveActivities = isEmployee
        ? (ref.watch(liveEmployeeActivitiesProvider).valueOrNull ?? const [])
        : const <LiveEmployeeActivityItem>[];
    final pts = wallet.availablePaise ~/ 100;
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Row(
          children: [
            Text('My Rewards'),
            SizedBox(width: 8),
            StatusPill(
              label: 'Gold',
              fg: Color(0xFF9A6B19),
              bg: WarbaColors.goldSoft,
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => context.push('/rewards/history'),
            icon: const Icon(Icons.history_rounded),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 110),
        children: [
          StaggeredEntrance(
            index: 0,
            child: AnimatedWalletCard(
              headerLabel: 'AVAILABLE CASH BALANCE',
              availablePaise: wallet.availablePaise,
              pendingPaise: wallet.pendingPaise,
              reservedPaise: wallet.reservedPaise,
              subtitleText: (profile?.isMarketingStaff ?? false)
                  ? '${profile?.fullName ?? 'WARBA Employee'} · $pts pts (0.25% rate)'
                  : '${profile?.fullName ?? 'WARBA Plumber'} · $pts pts (1% rate)',
              progressLabel: wallet.availablePaise >= 50000
                  ? 'Cashout ready (₹500+ unlocked)'
                  : 'Min. cashout target: ₹500',
              progress: (wallet.availablePaise / 50000).clamp(0.0, 1.0),
              primaryLabel: 'Redeem Cash',
              secondaryLabel: 'Upload Bill',
              showSecondaryButton: !(profile?.isMarketingStaff ?? false),
              rewardRateBadge: (profile?.isMarketingStaff ?? false)
                  ? '0.25% Reward'
                  : '1% Reward',
              onPrimaryTap: () => context.push('/rewards/redeem'),
              onSecondaryTap: () => context.go('/bills'),
            ),
          ),
          const SizedBox(height: 16),

          // 2x2 Stats Grid
          StaggeredEntrance(
            index: 1,
            child: GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 1.65,
              children: [
                _RewardStatTile(
                  label: 'Lifetime Earned',
                  valuePaise: wallet.lifetimePaise,
                  bg: WarbaColors.plumbingSoft,
                  fg: WarbaColors.success,
                  icon: Icons.trending_up_rounded,
                ),
                _RewardStatTile(
                  label: 'Total Redeemed',
                  valuePaise: wallet.redeemedPaise,
                  bg: WarbaColors.infoSoft,
                  fg: WarbaColors.info,
                  icon: Icons.account_balance_rounded,
                ),
                _RewardStatTile(
                  label: 'Pending Review',
                  valuePaise: wallet.pendingPaise,
                  bg: WarbaColors.electricalSoft,
                  fg: WarbaColors.warning,
                  icon: Icons.schedule_rounded,
                ),
                _RewardStatTile(
                  label: 'Earn Rate',
                  customValue: isEmployee ? '₹0.25 / ₹100' : '₹1 / ₹100',
                  bg: WarbaColors.toolsSoft,
                  fg: const Color(0xFF9A6B19),
                  icon: Icons.percent_rounded,
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          if (isEmployee) ...[
            SectionHeader(
              title: 'My Activities & Incentives',
              actionLabel: '${liveActivities.length} Logged',
              onAction: () {},
            ),
            const SizedBox(height: 10),
            if (liveActivities.isEmpty)
              AnimatedPremiumCard(
                padding: const EdgeInsets.all(18),
                borderRadius: BorderRadius.circular(18),
                child: const Text(
                  'No activities logged yet. Sales, unloading, and work incentives added by WARBA TRADERS Admin will appear here automatically.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12.5, color: WarbaColors.inkSecondary),
                ),
              )
            else
              ...liveActivities.take(15).map((act) {
                final hasReward = act.rewardPaise > 0;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: AnimatedPremiumCard(
                    padding: const EdgeInsets.all(14),
                    borderRadius: BorderRadius.circular(18),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: hasReward
                                ? WarbaColors.successSoft
                                : WarbaColors.primarySoft,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(
                            act.activityType.toLowerCase().contains('sales')
                                ? Icons.trending_up_rounded
                                : Icons.local_shipping_outlined,
                            size: 20,
                            color: hasReward
                                ? WarbaColors.success
                                : WarbaColors.primary,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  StatusPill(
                                    label: act.activityType,
                                    fg: WarbaColors.primary,
                                    bg: WarbaColors.primarySoft,
                                  ),
                                  if (act.activityDate.isNotEmpty) ...[
                                    const SizedBox(width: 8),
                                    Text(
                                      act.activityDate,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: WarbaColors.inkMuted,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                              if (act.narration.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  act.narration,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: WarbaColors.inkPrimary,
                                  ),
                                ),
                              ],
                              if (act.salesValuePaise > 0) ...[
                                const SizedBox(height: 3),
                                Text(
                                  'Sales Value: ${formatInrFromPaise(act.salesValuePaise)}',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: WarbaColors.inkSecondary,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              hasReward
                                  ? '+${formatInrFromPaise(act.rewardPaise, decimals: false)}'
                                  : 'Logged',
                              style: TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: hasReward ? 14 : 11.5,
                                color: hasReward
                                    ? WarbaColors.success
                                    : WarbaColors.inkMuted,
                                fontFeatures: const [
                                  FontFeature.tabularFigures()
                                ],
                              ),
                            ),
                            if (hasReward && act.walletCredited)
                              const Text(
                                'Credited',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: WarbaColors.success,
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ] else
            StaggeredEntrance(
              index: 2,
              child: AnimatedPremiumCard(
                padding: const EdgeInsets.all(16),
                child: const Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('How it works',
                            style: TextStyle(fontWeight: FontWeight.w800)),
                        Text('3 Simple Steps',
                            style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: WarbaColors.info)),
                      ],
                    ),
                    SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: _StepMini(
                            icon: Icons.storefront_rounded,
                            label: 'Purchase from\nstore',
                            bg: WarbaColors.primarySoft,
                            fg: WarbaColors.primary,
                          ),
                        ),
                        Expanded(
                          child: _StepMini(
                            icon: Icons.description_outlined,
                            label: 'Upload your\nbill',
                            bg: WarbaColors.infoSoft,
                            fg: WarbaColors.info,
                          ),
                        ),
                        Expanded(
                          child: _StepMini(
                            icon: Icons.account_balance_wallet_outlined,
                            label: 'Redeem as\ncash',
                            bg: WarbaColors.successSoft,
                            fg: WarbaColors.success,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          const SizedBox(height: 20),

          SectionHeader(
            title: 'Recent Transactions',
            actionLabel: 'View All',
            onAction: () => context.push('/rewards/history'),
          ),
          const SizedBox(height: 10),

          if (liveTxs.isEmpty)
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(18),
              borderRadius: BorderRadius.circular(18),
              child: Text(
                isEmployee
                    ? 'No reward credits yet. Incentives credited by WARBA TRADERS Admin will appear here automatically.'
                    : 'No reward transactions yet. Upload a WARBA TRADERS ESTIMATE bill to earn 1% cash rewards.',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 12.5, color: WarbaColors.inkSecondary),
              ),
            )
          else
            ...liveTxs.take(5).map((tx) {
              final isCredit = tx.type == 'credit';
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: AnimatedPremiumCard(
                  onTap: isCredit
                      ? () => showRewardCelebrationDialog(
                            context,
                            amountLabel:
                                '+${formatInrFromPaise(tx.amountPaise, decimals: false)}',
                            invoiceRef: tx.billNumber.isNotEmpty
                                ? 'ESTIMATE #${tx.billNumber}'
                                : (tx.subtitle.isNotEmpty
                                    ? tx.subtitle
                                    : tx.description),
                          )
                      : null,
                  padding: const EdgeInsets.all(14),
                  borderRadius: BorderRadius.circular(18),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: isCredit
                            ? WarbaColors.successSoft
                            : WarbaColors.dangerSoft,
                        child: Icon(
                          isCredit
                              ? Icons.south_west_rounded
                              : Icons.north_east_rounded,
                          size: 18,
                          color: isCredit
                              ? WarbaColors.success
                              : WarbaColors.danger,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(tx.description,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800, fontSize: 13)),
                            if (tx.billNumber.isNotEmpty)
                              Text('ESTIMATE #${tx.billNumber}',
                                  style: const TextStyle(
                                      fontSize: 11, color: WarbaColors.inkMuted))
                            else if (tx.subtitle.isNotEmpty)
                              Text(tx.subtitle,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 11, color: WarbaColors.inkMuted)),
                          ],
                        ),
                      ),
                      Text(
                        '${isCredit ? '+' : '-'}${formatInrFromPaise(tx.amountPaise, decimals: false)}',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          fontSize: 14,
                          color: isCredit
                              ? WarbaColors.success
                              : WarbaColors.danger,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}

class _RewardStatTile extends StatelessWidget {
  final String label;
  final int? valuePaise;
  final String? customValue;
  final Color bg;
  final Color fg;
  final IconData icon;

  const _RewardStatTile({
    required this.label,
    this.valuePaise,
    this.customValue,
    required this.bg,
    required this.fg,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label,
                  style: TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w700, color: fg)),
              CircleAvatar(
                radius: 13,
                backgroundColor: Colors.white,
                child: Icon(icon, size: 14, color: fg),
              ),
            ],
          ),
          if (valuePaise != null)
            AnimatedCounter(
              valuePaise: valuePaise!,
              decimals: false,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: fg,
              ),
            )
          else
            Text(
              customValue ?? '',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: fg,
              ),
            ),
        ],
      ),
    );
  }
}

class _StepMini extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color bg;
  final Color fg;
  const _StepMini({
    required this.icon,
    required this.label,
    required this.bg,
    required this.fg,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        CircleAvatar(backgroundColor: bg, child: Icon(icon, color: fg, size: 20)),
        const SizedBox(height: 6),
        Text(
          label,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 11, color: WarbaColors.inkSecondary),
        ),
      ],
    );
  }
}
