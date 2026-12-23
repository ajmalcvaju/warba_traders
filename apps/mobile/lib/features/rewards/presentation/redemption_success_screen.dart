import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/motion/flagship_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_logo.dart';

class RedemptionSuccessScreen extends ConsumerWidget {
  final int amountPaise;
  final String channel;
  final String referenceId;
  final int? remainingPaise;

  const RedemptionSuccessScreen({
    super.key,
    this.amountPaise = 0,
    this.channel = 'Cash at Store',
    this.referenceId = 'RED-LIVE',
    this.remainingPaise,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final wallet =
        ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final effectiveRemaining = remainingPaise ?? wallet.availablePaise;
    final amountRupees = amountPaise ~/ 100;
    final remRupees = (effectiveRemaining / 100).toStringAsFixed(2);

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      body: WarbaLatticeBackground(
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      WarbaEmblem(size: 36, elevatedCard: true),
                      SizedBox(width: 10),
                      Text(
                        WarbaBrandInfo.name,
                        style: TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15),
                      ),
                    ],
                  ),
                  StatusPill(
                    label: 'Request Submitted',
                    fg: WarbaColors.warning,
                    bg: WarbaColors.warningSoft,
                  ),
                ],
              ),
              const SizedBox(height: 28),
              Center(
                child: TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0.72, end: 1.0),
                  duration: const Duration(milliseconds: 520),
                  curve: Curves.easeOutBack,
                  builder: (_, scale, child) =>
                      Transform.scale(scale: scale, child: child),
                  child: Container(
                    width: 86,
                    height: 86,
                    decoration: BoxDecoration(
                      color: WarbaColors.successSoft,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: WarbaColors.success.withValues(alpha: 0.35),
                        width: 2,
                      ),
                    ),
                    child: const Icon(Icons.check_circle_rounded,
                        size: 48, color: WarbaColors.success),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'Cash Redemption Requested',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: WarbaColors.success,
                  fontWeight: FontWeight.w800,
                  fontSize: 13.5,
                ),
              ),
              const SizedBox(height: 6),
              Center(
                child: AnimatedCounter(
                  valuePaise: amountPaise,
                  style: const TextStyle(
                    fontSize: 36,
                    fontWeight: FontWeight.w900,
                    color: WarbaColors.inkPrimary,
                  ),
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Your payout request is queued for manual verification by WARBA TRADERS and settled within 24 hours.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13,
                  height: 1.45,
                  color: WarbaColors.inkSecondary,
                ),
              ),
              const SizedBox(height: 20),

              StaggeredEntrance(
                index: 1,
                child: AnimatedPremiumCard(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      _ReceiptRow(label: 'Reference ID', value: referenceId),
                      const Divider(height: 20),
                      _ReceiptRow(label: 'Payout Method', value: channel),
                      const Divider(height: 20),
                      const Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Status',
                              style: TextStyle(
                                  fontSize: 12,
                                  color: WarbaColors.inkSecondary)),
                          StatusPill(
                            label: 'Processing',
                            fg: WarbaColors.warning,
                            bg: WarbaColors.warningSoft,
                          ),
                        ],
                      ),
                      const Divider(height: 20),
                      _ReceiptRow(
                        label: 'Remaining Balance',
                        value: '₹$remRupees',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),

              StaggeredEntrance(
                index: 2,
                child: AnimatedPremiumCard(
                  padding: const EdgeInsets.all(16),
                  child: AnimatedInvoiceTimeline(
                    steps: [
                      InvoiceTimelineStep(
                        title: 'Redemption request submitted',
                        subtitle: '₹$amountRupees requested via $channel',
                        completed: true,
                      ),
                      const InvoiceTimelineStep(
                        title: 'Admin review & manual transfer',
                        subtitle: 'Verified by Pullaloor Accounts Desk',
                        active: true,
                      ),
                      const InvoiceTimelineStep(
                        title: 'Payment completed',
                        subtitle: 'UTR reference logged in Reward History',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 22),

              AnimatedGradientButton(
                label: 'Back to Rewards',
                icon: Icons.arrow_forward_rounded,
                onPressed: () => context.go('/rewards'),
              ),
              const SizedBox(height: 10),
              OutlinedButton(
                onPressed: () => context.push('/rewards/history'),
                style: OutlinedButton.styleFrom(
                  backgroundColor: Colors.white,
                  minimumSize: const Size.fromHeight(50),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: const Text('View Redemption History'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ReceiptRow extends StatelessWidget {
  final String label;
  final String value;
  const _ReceiptRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label,
            style:
                const TextStyle(fontSize: 12, color: WarbaColors.inkSecondary)),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: WarbaColors.inkPrimary,
            ),
          ),
        ),
      ],
    );
  }
}
