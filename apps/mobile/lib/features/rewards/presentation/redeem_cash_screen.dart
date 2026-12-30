import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class RedeemCashScreen extends ConsumerStatefulWidget {
  const RedeemCashScreen({super.key});

  @override
  ConsumerState<RedeemCashScreen> createState() => _RedeemCashScreenState();
}

class _RedeemCashScreenState extends ConsumerState<RedeemCashScreen> {
  final _amountCtrl = TextEditingController(text: '500');
  String _selectedMethod = 'store'; // 'upi' | 'store'
  bool _userPickedMethod = false;
  String? _validationError;
  bool _submitting = false;

  @override
  void dispose() {
    _amountCtrl.dispose();
    super.dispose();
  }

  void _setAmount(String v) {
    setState(() {
      _amountCtrl.text = v;
      _validationError = null;
    });
  }

  void _confirmRedemption(LiveUserProfile? profile) {
    final wallet =
        ref.read(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final pendingRequestedPaise =
        ref.read(livePendingRedemptionPaiseProvider).valueOrNull ?? 0;
    final withdrawablePaise =
        (wallet.availablePaise - pendingRequestedPaise).clamp(0, wallet.availablePaise);
    final withdrawableRupees = withdrawablePaise ~/ 100;
    final pendingReqRupees = pendingRequestedPaise ~/ 100;
    final amount = int.tryParse(_amountCtrl.text.trim()) ?? 0;
    if (amount < 500) {
      setState(() => _validationError = 'Minimum cash redemption is ₹500.');
      return;
    }
    if (amount > withdrawableRupees) {
      setState(() => _validationError = pendingReqRupees > 0
          ? 'You already requested ₹$pendingReqRupees (pending). Remaining withdrawable balance is ₹$withdrawableRupees.'
          : 'Amount exceeds your available balance (₹$withdrawableRupees).');
      return;
    }
    if (amount % 100 != 0) {
      setState(() => _validationError = 'Enter an amount in multiples of ₹100.');
      return;
    }
    setState(() => _validationError = null);

    final hasSavedUpi = profile?.hasPayoutMethod ?? false;
    final effectiveMethod = hasSavedUpi
        ? (_userPickedMethod ? _selectedMethod : 'upi')
        : 'store';
    final useUpi = effectiveMethod == 'upi';
    final channelTitle = useUpi
        ? '${profile!.payoutPlatform} · ${profile.payoutMobile}'
        : 'Cash at Store (Pullaloor Counter)';
    final payoutMethodStr =
        useUpi ? profile!.payoutPlatform : 'Cash at Store';
    final payoutDetailStr =
        useUpi ? profile!.payoutMobile : 'Muttanchery Road, Pullaloor Counter';

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(22),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Confirm Redemption Request',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            const Text(
              'This creates a payout request verified manually by WARBA TRADERS within 24 hours.',
              style: TextStyle(fontSize: 12.5, color: WarbaColors.inkSecondary),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: WarbaColors.surfaceMuted,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Requested Amount',
                          style: TextStyle(fontSize: 12)),
                      Text('₹$amount.00',
                          style: const TextStyle(
                              fontWeight: FontWeight.w900, fontSize: 16)),
                    ],
                  ),
                  const Divider(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Channel', style: TextStyle(fontSize: 12)),
                      Flexible(
                        child: Text(
                          channelTitle,
                          textAlign: TextAlign.right,
                          style: const TextStyle(
                              fontWeight: FontWeight.w700, fontSize: 12.5),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            AnimatedGradientButton(
              label: 'Confirm & Submit Request',
              icon: Icons.check_rounded,
              loading: _submitting,
              onPressed: () async {
                Navigator.of(ctx).pop();
                setState(() => _submitting = true);
                final res = await WarbaLiveActions.requestCashRedemption(
                  amountPaise: amount * 100,
                  payoutMethod: payoutMethodStr,
                  payoutDetail: payoutDetailStr,
                );
                if (!mounted) return;
                setState(() => _submitting = false);
                if (!res.ok) {
                  showWarbaPopupDialog(
                    context,
                    title: 'Redemption Failed',
                    message: res.error ?? 'Could not submit payout request.',
                    icon: Icons.error_outline_rounded,
                    accentColor: WarbaColors.danger,
                    accentSoftColor: WarbaColors.dangerSoft,
                  );
                  return;
                }
                final remainingPaise =
                    (withdrawablePaise - (amount * 100)).clamp(0, withdrawablePaise);
                final refId =
                    'RED-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}';
                context.push(
                  '/rewards/redeem/success',
                  extra: <String, dynamic>{
                    'amountPaise': amount * 100,
                    'channel': channelTitle,
                    'referenceId': refId,
                    'remainingPaise': remainingPaise,
                  },
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    final wallet =
        ref.watch(liveWalletProvider).valueOrNull ?? const LiveWalletState();
    final pendingRequestedPaise =
        ref.watch(livePendingRedemptionPaiseProvider).valueOrNull ?? 0;

    final withdrawablePaise =
        (wallet.availablePaise - pendingRequestedPaise).clamp(0, wallet.availablePaise);
    final walletRupees = wallet.availablePaise ~/ 100;
    final pendingReqRupees = pendingRequestedPaise ~/ 100;
    final availableRupees = withdrawablePaise ~/ 100;
    final pendingRupees = wallet.pendingPaise ~/ 100;
    final maxMultiple100 = (availableRupees ~/ 100) * 100;

    final hasSavedUpi = profile?.hasPayoutMethod ?? false;
    final effectiveMethod = hasSavedUpi
        ? (_userPickedMethod ? _selectedMethod : 'upi')
        : 'store';

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Redeem Cash'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: Center(
              child: StatusPill(
                label: '₹$availableRupees Ready',
                fg: WarbaColors.success,
                bg: WarbaColors.successSoft,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: WarbaColors.maroonCardGradient,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: WarbaColors.gold.withValues(alpha: 0.45)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Available for Cashout',
                      style: TextStyle(color: Colors.white70, fontSize: 12),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Text(
                        'Min ₹500',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: WarbaColors.primary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                AnimatedCounter(
                  valuePaise: withdrawablePaise,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const Divider(color: Colors.white24, height: 22),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      child: Text(
                        pendingReqRupees > 0
                            ? 'Wallet: ₹$walletRupees · Pending request: ₹$pendingReqRupees'
                            : 'Pending verification: ₹$pendingRupees',
                        style: const TextStyle(
                            color: Colors.white70, fontSize: 12),
                      ),
                    ),
                    const SizedBox(width: 8),
                    const Text('1 pt = ₹1',
                        style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w800,
                            fontSize: 12)),
                  ],
                ),
              ],
            ),
          ),
          if (pendingReqRupees > 0) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: WarbaColors.warningSoft,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: WarbaColors.warning.withValues(alpha: 0.35),
                ),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.lock_clock_rounded,
                    size: 18,
                    color: WarbaColors.warning,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '₹$pendingReqRupees is reserved for your pending cashout request(s). Remaining withdrawable balance: ₹$availableRupees. If a request is rejected, its amount is automatically released back.',
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: WarbaColors.inkPrimary,
                        height: 1.4,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),

          AnimatedPremiumCard(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Enter Amount',
                        style: TextStyle(fontWeight: FontWeight.w800)),
                    Text('Multiples of ₹100',
                        style: TextStyle(
                            fontSize: 11, color: WarbaColors.inkSecondary)),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _amountCtrl,
                  keyboardType: TextInputType.number,
                  onChanged: (_) {
                    if (_validationError != null) {
                      setState(() => _validationError = null);
                    }
                  },
                  style: const TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    fontFeatures: [FontFeature.tabularFigures()],
                  ),
                  decoration: const InputDecoration(prefixText: '₹  '),
                ),
                AnimatedSize(
                  duration: const Duration(milliseconds: 180),
                  child: _validationError != null
                      ? Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Text(
                            _validationError!,
                            style: const TextStyle(
                              color: WarbaColors.danger,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        )
                      : const SizedBox.shrink(),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    ('₹500', '500'),
                    ('₹1,000', '1000'),
                    ('₹1,500', '1500'),
                    ('Max', '${maxMultiple100 >= 500 ? maxMultiple100 : 500}'),
                  ].map((pair) {
                    final active = _amountCtrl.text == pair.$2;
                    return Expanded(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        child: OutlinedButton(
                          onPressed: () => _setAmount(pair.$2),
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size.fromHeight(38),
                            padding: EdgeInsets.zero,
                            backgroundColor: active
                                ? WarbaColors.infoSoft
                                : WarbaColors.surfaceMuted,
                            side: BorderSide(
                              color: active
                                  ? WarbaColors.info
                                  : Colors.transparent,
                            ),
                          ),
                          child: Text(
                            pair.$1,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: active
                                  ? WarbaColors.info
                                  : WarbaColors.inkPrimary,
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          SectionHeader(
            title: 'Payout Method',
            actionLabel: hasSavedUpi ? 'Change' : 'Add Payment',
            onAction: () => context.push('/profile/payout-methods'),
          ),
          const SizedBox(height: 10),

          if (hasSavedUpi) ...[
            _PayoutOption(
              value: 'upi',
              groupValue: effectiveMethod,
              title: profile!.payoutPlatform,
              badge: 'Fastest',
              subtitle: profile.payoutMobile,
              icon: Icons.account_balance_wallet_rounded,
              accent: WarbaColors.info,
              onTap: () => setState(() {
                _selectedMethod = 'upi';
                _userPickedMethod = true;
              }),
            ),
            const SizedBox(height: 10),
          ],

          _PayoutOption(
            value: 'store',
            groupValue: effectiveMethod,
            title: 'Cash at Store',
            subtitle: 'Collect at Pullaloor counter',
            icon: Icons.payments_outlined,
            accent: WarbaColors.success,
            onTap: () => setState(() {
              _selectedMethod = 'store';
              _userPickedMethod = true;
            }),
          ),

          if (!hasSavedUpi) ...[
            const SizedBox(height: 12),
            AnimatedPremiumCard(
              onTap: () => context.push('/profile/payout-methods'),
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              padding: const EdgeInsets.all(14),
              border: Border.all(
                color: WarbaColors.primary.withValues(alpha: 0.35),
                width: 1.2,
              ),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: WarbaColors.primarySoft,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.add_circle_outline_rounded,
                      color: WarbaColors.primary,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Add Payment Method',
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 14,
                            color: WarbaColors.primary,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Add GPay, PhonePe, Paytm or UPI mobile number',
                          style: TextStyle(
                            fontSize: 12,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: WarbaColors.primary,
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 18),

          AnimatedGradientButton(
            label: 'Submit Redemption Request',
            icon: Icons.arrow_forward_rounded,
            loading: _submitting,
            onPressed: () => _confirmRedemption(profile),
          ),
        ],
      ),
    );
  }
}

class _PayoutOption extends StatelessWidget {
  final String value;
  final String groupValue;
  final String title;
  final String? badge;
  final String subtitle;
  final IconData icon;
  final Color accent;
  final VoidCallback onTap;

  const _PayoutOption({
    required this.value,
    required this.groupValue,
    required this.title,
    this.badge,
    required this.subtitle,
    required this.icon,
    required this.accent,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final selected = value == groupValue;
    return AnimatedPremiumCard(
      onTap: onTap,
      color: selected ? WarbaColors.infoSoft : Colors.white,
      borderRadius: BorderRadius.circular(18),
      padding: const EdgeInsets.all(14),
      border: Border.all(
        color: selected ? WarbaColors.info : WarbaColors.border,
        width: selected ? 1.5 : 1,
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: selected ? Colors.white : WarbaColors.surfaceMuted,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: accent),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(title,
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 14)),
                    if (badge != null) ...[
                      const SizedBox(width: 8),
                      StatusPill(
                        label: badge!,
                        fg: WarbaColors.success,
                        bg: WarbaColors.successSoft,
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                Text(subtitle,
                    style: const TextStyle(
                        fontSize: 12, color: WarbaColors.inkSecondary)),
              ],
            ),
          ),
          Icon(
            selected
                ? Icons.radio_button_checked_rounded
                : Icons.radio_button_off_rounded,
            color: selected ? WarbaColors.info : WarbaColors.inkMuted,
          ),
        ],
      ),
    );
  }
}
