import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';

class RewardHistoryScreen extends ConsumerStatefulWidget {
  const RewardHistoryScreen({super.key});

  @override
  ConsumerState<RewardHistoryScreen> createState() =>
      _RewardHistoryScreenState();
}

class _RewardHistoryScreenState extends ConsumerState<RewardHistoryScreen> {
  String _filter = 'All';

  @override
  Widget build(BuildContext context) {
    final wallet =
        ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final txs = ref.watch(liveTransactionsProvider).valueOrNull ?? const [];

    final filtered = txs.where((t) {
      if (_filter == 'All') return true;
      if (_filter == 'Credits') return t.type == 'credit';
      return t.type == 'debit';
    }).toList();

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Reward History'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: Center(
              child: GestureDetector(
                onTap: () => context.push('/rewards/redeem'),
                child: const StatusPill(
                  label: 'Redeem',
                  fg: WarbaColors.primary,
                  bg: WarbaColors.primarySoft,
                ),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(
                child: _SummaryMini(
                  label: 'Earned',
                  valuePaise: wallet.lifetimePaise,
                  bg: WarbaColors.successSoft,
                  fg: WarbaColors.success,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _SummaryMini(
                  label: 'Redeemed',
                  valuePaise: wallet.redeemedPaise,
                  bg: WarbaColors.infoSoft,
                  fg: WarbaColors.info,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            children: ['All', 'Credits', 'Payouts']
                .map(
                  (f) => ChoiceChip(
                    label: Text(f),
                    selected: _filter == f,
                    selectedColor: WarbaColors.primarySoft,
                    onSelected: (_) => setState(() => _filter = f),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 14),
          if (filtered.isEmpty)
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(24),
              borderRadius: BorderRadius.circular(20),
              child: const Column(
                children: [
                  Icon(Icons.receipt_long_outlined,
                      size: 36, color: WarbaColors.inkSecondary),
                  SizedBox(height: 8),
                  Text(
                    'No reward transactions yet',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Approved ESTIMATE bills and cash payouts will appear here automatically.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 12.5,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                ],
              ),
            )
          else
            ...filtered.asMap().entries.map((entry) {
              final tx = entry.value;
              final isCredit = tx.type == 'credit';
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: AnimatedPremiumCard(
                  padding: const EdgeInsets.all(14),
                  borderRadius: BorderRadius.circular(18),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: isCredit
                            ? WarbaColors.successSoft
                            : WarbaColors.infoSoft,
                        child: Icon(
                          isCredit
                              ? Icons.arrow_downward_rounded
                              : Icons.arrow_upward_rounded,
                          color: isCredit
                              ? WarbaColors.success
                              : WarbaColors.info,
                          size: 18,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              tx.description,
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 13.5,
                              ),
                            ),
                            if (tx.billNumber.isNotEmpty)
                              Text(
                                'ESTIMATE #${tx.billNumber}',
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                          ],
                        ),
                      ),
                      Text(
                        '${isCredit ? '+' : '-'}₹${(tx.amountPaise / 100).toStringAsFixed(2)}',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          fontSize: 14,
                          color: isCredit
                              ? WarbaColors.success
                              : WarbaColors.primary,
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

class _SummaryMini extends StatelessWidget {
  final String label;
  final int valuePaise;
  final Color bg;
  final Color fg;

  const _SummaryMini({
    required this.label,
    required this.valuePaise,
    required this.bg,
    required this.fg,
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
        children: [
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg),
          ),
          const SizedBox(height: 4),
          AnimatedCounter(
            valuePaise: valuePaise,
            decimals: false,
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: fg),
          ),
        ],
      ),
    );
  }
}
