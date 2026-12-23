import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/widgets/warba_dialogs.dart';
import '../../../core/widgets/warba_logo.dart';

class ForgotPasswordScreen extends StatelessWidget {
  const ForgotPasswordScreen({super.key});

  static const String _supportPhoneRaw = '9746223311';
  static const String _supportPhoneFormatted = '+91 97462 23311';

  Future<void> _callWarba(BuildContext context) async {
    HapticFeedback.mediumImpact();
    final uri = Uri(scheme: 'tel', path: '+91$_supportPhoneRaw');
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && context.mounted) {
      showWarbaPopupDialog(
        context,
        title: 'Call WARBA TRADERS',
        message: 'Please dial +91 97462 23311 directly from your phone to reach our support desk.',
        icon: Icons.call_rounded,
      );
    }
  }

  Future<void> _whatsappWarba(BuildContext context) async {
    HapticFeedback.lightImpact();
    final encoded = Uri.encodeComponent(
      'Hello WARBA TRADERS, I forgot my Plumber App password and need help resetting it.',
    );
    final nativeUri = Uri.parse('whatsapp://send?phone=91$_supportPhoneRaw&text=$encoded');
    final webUri = Uri.parse('https://wa.me/91$_supportPhoneRaw?text=$encoded');
    bool launched = false;
    try {
      launched = await launchUrl(nativeUri, mode: LaunchMode.externalApplication);
    } catch (_) {}
    if (!launched) {
      launched = await launchUrl(webUri, mode: LaunchMode.externalApplication);
    }
    if (!launched && context.mounted) {
      showWarbaPopupDialog(
        context,
        title: 'WhatsApp Unavailable',
        message: 'WhatsApp could not be opened on this device. Please call +91 97462 23311 instead.',
        icon: Icons.chat_outlined,
      );
    }
  }

  Future<void> _copyNumber(BuildContext context) async {
    HapticFeedback.selectionClick();
    await Clipboard.setData(const ClipboardData(text: _supportPhoneRaw));
    if (context.mounted) {
      showWarbaPopupDialog(
        context,
        title: 'Number Copied',
        message: '9746223311 has been copied to your clipboard.',
        icon: Icons.check_circle_outline_rounded,
        accentColor: WarbaColors.success,
        accentSoftColor: WarbaColors.successSoft,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Password Help'),
        centerTitle: true,
      ),
      body: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Premium Brand Support Hero Card
              StaggeredEntrance(
                index: 0,
                child: Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [
                        Color(0xFF9C1624),
                        Color(0xFF6B0F1A),
                        Color(0xFF3A080E),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(28),
                    boxShadow: [
                      BoxShadow(
                        color: WarbaColors.primary.withValues(alpha: 0.28),
                        blurRadius: 24,
                        offset: const Offset(0, 12),
                      ),
                    ],
                  ),
                  child: Column(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.14),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.22),
                          ),
                        ),
                        child: const Icon(
                          Icons.support_agent_rounded,
                          size: 40,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Forgot Your Password?',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                          letterSpacing: -0.3,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Call our WARBA TRADERS support desk directly and we will reset your account password right away.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 13.5,
                          height: 1.45,
                          color: Colors.white.withValues(alpha: 0.88),
                        ),
                      ),
                      const SizedBox(height: 20),
                      // Highlighted Phone Number Pill
                      InkWell(
                        onTap: () => _copyNumber(context),
                        borderRadius: BorderRadius.circular(18),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 18,
                            vertical: 14,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(
                              color: Colors.white.withValues(alpha: 0.22),
                            ),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.phone_in_talk_rounded,
                                color: Color(0xFFFCD34D),
                                size: 22,
                              ),
                              const SizedBox(width: 10),
                              const Text(
                                _supportPhoneFormatted,
                                style: TextStyle(
                                  fontSize: 21,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                  letterSpacing: 0.6,
                                  fontFeatures: [FontFeature.tabularFigures()],
                                ),
                              ),
                              const SizedBox(width: 10),
                              Icon(
                                Icons.copy_rounded,
                                size: 16,
                                color: Colors.white.withValues(alpha: 0.78),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Tap number to copy · WARBA TRADERS Helpdesk',
                        style: TextStyle(
                          fontSize: 11,
                          color: Colors.white.withValues(alpha: 0.72),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),

              // Primary 1-Tap Call Action
              StaggeredEntrance(
                index: 1,
                child: AnimatedGradientButton(
                  label: 'Call WARBA TRADERS · 9746223311',
                  icon: Icons.call_rounded,
                  onPressed: () => _callWarba(context),
                ),
              ),
              const SizedBox(height: 12),

              // Secondary WhatsApp Action
              StaggeredEntrance(
                index: 2,
                child: SizedBox(
                  height: 52,
                  child: OutlinedButton.icon(
                    onPressed: () => _whatsappWarba(context),
                    style: OutlinedButton.styleFrom(
                      backgroundColor: const Color(0xFFECFDF5),
                      foregroundColor: const Color(0xFF047857),
                      side: const BorderSide(
                        color: Color(0xFFA7F3D0),
                        width: 1.2,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    icon: const Icon(Icons.chat_rounded, size: 20),
                    label: const Text(
                      'WhatsApp Support (9746223311)',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 20),

              // Quick 3-Step Assistance Card
              StaggeredEntrance(
                index: 3,
                child: AnimatedPremiumCard(
                  padding: const EdgeInsets.all(18),
                  borderRadius: BorderRadius.circular(22),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          WarbaEmblem(size: 32),
                          SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Quick Reset Steps',
                                  style: TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: WarbaColors.inkPrimary,
                                  ),
                                ),
                                Text(
                                  'Muttanchery Road, Pullaloor, Calicut',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    color: WarbaColors.inkSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: 14),
                      _StepRow(
                        number: '1',
                        title: 'Call or WhatsApp 9746223311',
                        subtitle: 'Connect directly with the WARBA TRADERS desk.',
                      ),
                      SizedBox(height: 10),
                      _StepRow(
                        number: '2',
                        title: 'Share your registered mobile number',
                        subtitle: 'Our team verifies your plumber account quickly.',
                      ),
                      SizedBox(height: 10),
                      _StepRow(
                        number: '3',
                        title: 'Get back in immediately',
                        subtitle: 'Sign in with your new password and continue earning.',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 18),

              // Back to Sign In
              Center(
                child: TextButton.icon(
                  onPressed: () => context.pop(),
                  icon: const Icon(Icons.arrow_back_rounded, size: 18),
                  label: const Text(
                    'Back to Sign In',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 14,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StepRow extends StatelessWidget {
  final String number;
  final String title;
  final String subtitle;

  const _StepRow({
    required this.number,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 24,
          height: 24,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: WarbaColors.primarySoft,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            number,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: WarbaColors.primary,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: WarbaColors.inkPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: const TextStyle(
                  fontSize: 12,
                  color: WarbaColors.inkSecondary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
