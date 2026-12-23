import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class _PaymentPlatformOption {
  final String name;
  final String subtitle;
  final IconData icon;
  final Color color;
  final Color softBg;

  const _PaymentPlatformOption({
    required this.name,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.softBg,
  });
}

const _platforms = <_PaymentPlatformOption>[
  _PaymentPlatformOption(
    name: 'GPay',
    subtitle: 'Google Pay',
    icon: Icons.account_balance_wallet_rounded,
    color: Color(0xFF1A73E8),
    softBg: Color(0xFFE8F0FE),
  ),
  _PaymentPlatformOption(
    name: 'PhonePe',
    subtitle: 'Instant UPI',
    icon: Icons.phone_android_rounded,
    color: Color(0xFF5F259F),
    softBg: Color(0xFFF3E8FF),
  ),
  _PaymentPlatformOption(
    name: 'Paytm',
    subtitle: 'UPI / Wallet',
    icon: Icons.payments_rounded,
    color: Color(0xFF00BAF2),
    softBg: Color(0xFFE0F7FE),
  ),
  _PaymentPlatformOption(
    name: 'BHIM UPI',
    subtitle: 'Direct UPI',
    icon: Icons.qr_code_2_rounded,
    color: Color(0xFF00796B),
    softBg: Color(0xFFE0F2F1),
  ),
  _PaymentPlatformOption(
    name: 'Amazon Pay',
    subtitle: 'UPI Payout',
    icon: Icons.shopping_bag_outlined,
    color: Color(0xFFD97706),
    softBg: Color(0xFFFEF3C7),
  ),
];

class PayoutMethodsScreen extends ConsumerStatefulWidget {
  const PayoutMethodsScreen({super.key});

  @override
  ConsumerState<PayoutMethodsScreen> createState() =>
      _PayoutMethodsScreenState();
}

class _PayoutMethodsScreenState extends ConsumerState<PayoutMethodsScreen> {
  final _mobileCtrl = TextEditingController();
  String _selectedPlatform = 'GPay';
  bool _initialized = false;
  bool _saving = false;
  bool _saved = false;

  @override
  void dispose() {
    _mobileCtrl.dispose();
    super.dispose();
  }

  String _stripCountryCode(String raw) {
    final digits = raw.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 10 && digits.startsWith('91')) {
      return digits.substring(digits.length - 10);
    }
    return digits;
  }

  Future<void> _save() async {
    final digits = _stripCountryCode(_mobileCtrl.text);
    if (digits.length != 10) {
      await showWarbaPopupDialog(
        context,
        title: 'Enter Valid Mobile Number',
        message:
            'Please enter a valid 10-digit mobile number linked to $_selectedPlatform.',
        icon: Icons.phone_android_rounded,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
      );
      return;
    }

    setState(() {
      _saving = true;
      _saved = false;
    });
    final formatted = '+91 $digits';
    final res = await WarbaLiveActions.savePayoutMethod(
      platform: _selectedPlatform,
      mobile: formatted,
    );
    if (!mounted) return;
    setState(() {
      _saving = false;
      _saved = res.ok;
    });
    if (!res.ok) {
      await showWarbaPopupDialog(
        context,
        title: 'Could Not Save',
        message: res.error ?? 'Failed to save payment method. Please try again.',
        icon: Icons.error_outline_rounded,
        accentColor: WarbaColors.danger,
        accentSoftColor: WarbaColors.dangerSoft,
      );
      return;
    }

    await showWarbaPopupDialog(
      context,
      title: 'Payment Method Saved',
      message:
          '$_selectedPlatform ($formatted) is now saved for your cash redemptions.',
      icon: Icons.check_circle_outline_rounded,
      accentColor: WarbaColors.success,
      accentSoftColor: WarbaColors.successSoft,
    );
  }

  Future<void> _removeSaved() async {
    final res = await WarbaLiveActions.clearPayoutMethod();
    if (!mounted) return;
    if (res.ok) {
      setState(() {
        _mobileCtrl.clear();
        _saved = false;
      });
      await showWarbaPopupDialog(
        context,
        title: 'Payment Method Removed',
        message:
            'You can still redeem rewards via Cash at Store or add a payment app anytime.',
        icon: Icons.info_outline_rounded,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;

    if (!_initialized && profile != null) {
      _initialized = true;
      if (profile.payoutPlatform.isNotEmpty) {
        _selectedPlatform = profile.payoutPlatform;
      }
      if (profile.payoutMobile.isNotEmpty) {
        _mobileCtrl.text = _stripCountryCode(profile.payoutMobile);
      }
    }

    final registeredDigits =
        profile != null ? _stripCountryCode(profile.mobile) : '';

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Payment Method'),
        actions: [
          if (profile?.hasPayoutMethod ?? false)
            const Padding(
              padding: EdgeInsets.only(right: 14),
              child: Center(
                child: StatusPill(
                  label: 'Saved',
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
          if (profile?.hasPayoutMethod ?? false) ...[
            Text('Current Saved Payment Method',
                style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 10),
            StaggeredEntrance(
              index: 0,
              child: AnimatedPremiumCard(
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    const CircleAvatar(
                      backgroundColor: WarbaColors.successSoft,
                      child: Icon(Icons.verified_rounded,
                          color: WarbaColors.success),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                profile!.payoutPlatform,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w900, fontSize: 15),
                              ),
                              const SizedBox(width: 8),
                              const StatusPill(
                                label: 'Active',
                                fg: WarbaColors.success,
                                bg: WarbaColors.successSoft,
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            profile.payoutMobile,
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: WarbaColors.inkSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: _removeSaved,
                      child: const Text(
                        'Remove',
                        style: TextStyle(
                          color: WarbaColors.danger,
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
          ],

          // Step 1: Select Payment Platform
          StaggeredEntrance(
            index: 1,
            child: AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '1. Select Payment Platform',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Choose the UPI app where you want to receive reward payouts.',
                    style: TextStyle(
                      fontSize: 12,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: _platforms.map((p) {
                      final active = _selectedPlatform == p.name;
                      return GestureDetector(
                        onTap: () => setState(() {
                          _selectedPlatform = p.name;
                          _saved = false;
                        }),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          width: (MediaQuery.of(context).size.width - 74) / 2,
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 12),
                          decoration: BoxDecoration(
                            color: active ? p.softBg : WarbaColors.surfaceMuted,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: active ? p.color : WarbaColors.border,
                              width: active ? 1.8 : 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              Container(
                                width: 34,
                                height: 34,
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Icon(p.icon, color: p.color, size: 19),
                              ),
                              const SizedBox(width: 9),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      p.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w900,
                                        color: active
                                            ? p.color
                                            : WarbaColors.inkPrimary,
                                      ),
                                    ),
                                    Text(
                                      p.subtitle,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 10.5,
                                        color: WarbaColors.inkSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),

          // Step 2: Choose Mobile Number
          StaggeredEntrance(
            index: 2,
            child: AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '2. Choose Mobile Number',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Enter the 10-digit mobile number registered with $_selectedPlatform.',
                    style: const TextStyle(
                      fontSize: 12,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _mobileCtrl,
                    keyboardType: TextInputType.phone,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    onChanged: (_) {
                      if (_saved) setState(() => _saved = false);
                    },
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.6,
                    ),
                    decoration: const InputDecoration(
                      labelText: 'Mobile Number',
                      prefixText: '+91  ',
                      hintText: '10-digit mobile number',
                      prefixIcon: Icon(Icons.phone_iphone_rounded),
                    ),
                  ),
                  if (registeredDigits.length == 10) ...[
                    const SizedBox(height: 10),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: ActionChip(
                        avatar: const Icon(
                          Icons.person_pin_circle_outlined,
                          size: 16,
                          color: WarbaColors.primary,
                        ),
                        label: Text(
                          'Use my registered number (+91 $registeredDigits)',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: WarbaColors.primary,
                          ),
                        ),
                        backgroundColor: WarbaColors.primarySoft,
                        side: BorderSide.none,
                        onPressed: () {
                          setState(() {
                            _mobileCtrl.text = registeredDigits;
                            _saved = false;
                          });
                        },
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  AnimatedGradientButton(
                    label: 'Save Payment Method',
                    icon: Icons.check_rounded,
                    loading: _saving,
                    success: _saved,
                    onPressed: _save,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
