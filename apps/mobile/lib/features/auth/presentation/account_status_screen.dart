import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';
import '../../../core/widgets/warba_logo.dart';

class AccountStatusScreen extends StatefulWidget {
  final String status; // pending | rejected | suspended

  const AccountStatusScreen({super.key, required this.status});

  @override
  State<AccountStatusScreen> createState() => _AccountStatusScreenState();
}

class _AccountStatusScreenState extends State<AccountStatusScreen> {
  bool _checking = false;

  Future<void> _checkLiveStatus() async {
    HapticFeedback.lightImpact();
    if (Firebase.apps.isEmpty || FirebaseAuth.instance.currentUser == null) {
      showWarbaPopupDialog(
        context,
        title: 'Still Under Review',
        message:
            'Your account is awaiting WARBA TRADERS administrator approval. Please check back soon or contact support.',
        icon: Icons.hourglass_top_rounded,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
      );
      return;
    }

    setState(() => _checking = true);
    try {
      final uid = FirebaseAuth.instance.currentUser!.uid;
      DocumentSnapshot<Map<String, dynamic>> snap;
      try {
        snap = await FirebaseFirestore.instance
            .collection('users')
            .doc(uid)
            .get(const GetOptions(source: Source.server));
      } catch (_) {
        snap = await FirebaseFirestore.instance
            .collection('users')
            .doc(uid)
            .get();
      }

      if (!mounted) return;
      setState(() => _checking = false);

      final liveStatus = (snap.data()?['status'] as String?) ?? 'pending';

      if (liveStatus == 'approved') {
        context.go('/home');
        return;
      }

      if (liveStatus == 'rejected') {
        if (widget.status != 'rejected') {
          context.go('/account-status/rejected');
        }
        showWarbaPopupDialog(
          context,
          title: 'Registration Not Approved',
          message:
              'Your registration was declined by WARBA TRADERS. Please contact our Pullaloor support desk for help.',
          icon: Icons.gpp_bad_outlined,
          accentColor: WarbaColors.danger,
          accentSoftColor: WarbaColors.dangerSoft,
          primaryLabel: 'Contact Support',
          onPrimary: _showSupportSheet,
          secondaryLabel: 'Close',
        );
        return;
      }

      if (liveStatus == 'suspended') {
        if (widget.status != 'suspended') {
          context.go('/account-status/suspended');
        }
        showWarbaPopupDialog(
          context,
          title: 'Account Suspended',
          message:
              'Your account is currently suspended. Please contact WARBA TRADERS support to restore access.',
          icon: Icons.pause_circle_outline_rounded,
          accentColor: WarbaColors.danger,
          accentSoftColor: WarbaColors.dangerSoft,
          primaryLabel: 'Contact Support',
          onPrimary: _showSupportSheet,
          secondaryLabel: 'Close',
        );
        return;
      }

      // Still pending — stay strictly on this screen!
      showWarbaPopupDialog(
        context,
        title: 'Still Under Review',
        message:
            'Your plumber account has not been approved yet. You will unlock full access as soon as WARBA TRADERS approves your registration.',
        icon: Icons.hourglass_top_rounded,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
        primaryLabel: 'Okay',
        secondaryLabel: 'Contact Support',
        onSecondary: _showSupportSheet,
      );
    } catch (_) {
      if (!mounted) return;
      setState(() => _checking = false);
      showWarbaPopupDialog(
        context,
        title: 'Unable to Check Status',
        message:
            'Please check your internet connection and tap Check Status again.',
        icon: Icons.wifi_off_rounded,
      );
    }
  }

  Future<void> _directCallWarba() async {
    HapticFeedback.mediumImpact();
    final uri = Uri(scheme: 'tel', path: '+919746223311');
    final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!opened && mounted) {
      showWarbaPopupDialog(
        context,
        title: 'Call WARBA TRADERS',
        message: 'Please dial +91 97462 23311 from your phone dialer.',
        icon: Icons.call_rounded,
      );
    }
  }

  void _showSupportSheet() {
    HapticFeedback.selectionClick();
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        padding: EdgeInsets.fromLTRB(
          20,
          12,
          20,
          MediaQuery.of(ctx).padding.bottom + 22,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: WarbaColors.border,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
            ),
            const SizedBox(height: 18),
            const Row(
              children: [
                WarbaEmblem(size: 40, elevatedCard: true),
                SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Contact WARBA TRADERS',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: WarbaColors.inkPrimary,
                        ),
                      ),
                      Text(
                        'Muttanchery Road, Pullaloor, Calicut',
                        style: TextStyle(
                          fontSize: 12,
                          color: WarbaColors.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // Option 1: WhatsApp
            InkWell(
              onTap: () {
                Navigator.of(ctx).pop();
                launchWhatsAppEnquiry(
                  message:
                      'Hello WARBA TRADERS, please review and approve my Plumber App account.',
                );
              },
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: const Color(0xFFA7F3D0),
                    width: 1.2,
                  ),
                ),
                child: const Row(
                  children: [
                    CircleAvatar(
                      radius: 23,
                      backgroundColor: Color(0xFF059669),
                      child: Icon(
                        Icons.chat_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                    SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Connect through WhatsApp',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF065F46),
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Chat with desk · +91 97462 23311',
                            style: TextStyle(
                              fontSize: 12,
                              color: Color(0xFF047857),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.arrow_forward_ios_rounded,
                      size: 16,
                      color: Color(0xFF059669),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),

            // Option 2: Direct Call
            InkWell(
              onTap: () {
                Navigator.of(ctx).pop();
                _directCallWarba();
              },
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: WarbaColors.primarySoft,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: WarbaColors.primary.withValues(alpha: 0.22),
                    width: 1.2,
                  ),
                ),
                child: const Row(
                  children: [
                    CircleAvatar(
                      radius: 23,
                      backgroundColor: WarbaColors.primary,
                      child: Icon(
                        Icons.call_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                    SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Direct Call',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: WarbaColors.primary,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Speak directly · +91 97462 23311',
                            style: TextStyle(
                              fontSize: 12,
                              color: WarbaColors.inkSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.arrow_forward_ios_rounded,
                      size: 16,
                      color: WarbaColors.primary,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _logout() async {
    if (Firebase.apps.isNotEmpty) {
      await FirebaseAuth.instance.signOut();
    }
    if (mounted) context.go('/login');
  }

  @override
  Widget build(BuildContext context) {
    final isRejected = widget.status == 'rejected';
    final isSuspended = widget.status == 'suspended';

    final title = isRejected
        ? 'Registration Not Approved'
        : isSuspended
            ? 'Account Temporarily Suspended'
            : 'Your account\nis under review';

    final description = isRejected
        ? 'We could not verify your registration details. Contact WARBA TRADERS Pullaloor support for assistance.'
        : isSuspended
            ? 'Your account access has been paused by an administrator. Please contact our store desk to resolve.'
            : 'Our team is reviewing your registration. You will unlock the app once your account is approved.';

    final iconBg = isRejected || isSuspended
        ? WarbaColors.dangerSoft
        : WarbaColors.warningSoft;
    final iconColor = isRejected || isSuspended
        ? WarbaColors.danger
        : WarbaColors.warning;

    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: WarbaColors.canvas,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        WarbaEmblem(size: 36, elevatedCard: true),
                        SizedBox(width: 10),
                        Text(
                          WarbaBrandInfo.name,
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                    TextButton(
                      onPressed: _logout,
                      child: const Text(
                        'Logout',
                        style: TextStyle(
                          color: WarbaColors.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                StaggeredEntrance(
                  index: 0,
                  child: Container(
                    width: 88,
                    height: 88,
                    decoration: BoxDecoration(
                      color: iconBg,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: iconColor.withValues(alpha: 0.25),
                        width: 2,
                      ),
                    ),
                    child: Icon(
                      isRejected || isSuspended
                          ? Icons.gpp_bad_outlined
                          : Icons.verified_user_outlined,
                      size: 42,
                      color: iconColor,
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                StaggeredEntrance(
                  index: 1,
                  child: Column(
                    children: [
                      Text(
                        title,
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.headlineMedium,
                      ),
                      const SizedBox(height: 10),
                      Text(
                        description,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 14,
                          height: 1.5,
                          color: WarbaColors.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                StaggeredEntrance(
                  index: 2,
                  child: AnimatedPremiumCard(
                    padding: const EdgeInsets.all(18),
                    child: AnimatedInvoiceTimeline(
                      steps: [
                        const InvoiceTimelineStep(
                          title: 'Registration submitted',
                          subtitle: 'Account registered with WARBA TRADERS',
                          completed: true,
                        ),
                        InvoiceTimelineStep(
                          title: isRejected
                              ? 'Verification declined'
                              : isSuspended
                                  ? 'Account paused'
                                  : 'Verification pending',
                          subtitle: 'Administrator review at Pullaloor desk',
                          active: !isRejected && !isSuspended,
                          error: isRejected || isSuspended,
                        ),
                        const InvoiceTimelineStep(
                          title: 'Loyalty wallet & bill upload enabled',
                          subtitle: 'Unlock ₹100 = ₹1 instant cash rewards',
                        ),
                      ],
                    ),
                  ),
                ),
                const Spacer(),
                AnimatedGradientButton(
                  label: 'Check Status',
                  icon: Icons.refresh_rounded,
                  loading: _checking,
                  onPressed: _checkLiveStatus,
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: _showSupportSheet,
                  style: OutlinedButton.styleFrom(backgroundColor: Colors.white),
                  icon: const Icon(
                    Icons.support_agent_rounded,
                    size: 18,
                    color: WarbaColors.info,
                  ),
                  label: const Text('Contact Support'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
