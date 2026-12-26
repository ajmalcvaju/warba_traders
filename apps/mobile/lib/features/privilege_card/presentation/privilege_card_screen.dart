import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/motion/flagship_components.dart';
import '../../../core/motion/motion_system.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';
import '../../../core/widgets/warba_logo.dart';
import '../domain/privilege_card_pdf_generator.dart';

class PrivilegeCardScreen extends ConsumerStatefulWidget {
  const PrivilegeCardScreen({super.key});

  @override
  ConsumerState<PrivilegeCardScreen> createState() =>
      _PrivilegeCardScreenState();
}

class _PrivilegeCardScreenState extends ConsumerState<PrivilegeCardScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _flipCtrl;
  final GlobalKey _frontCaptureKey = GlobalKey();
  final GlobalKey _backCaptureKey = GlobalKey();
  bool _showBack = false;
  bool _exportingPdf = false;

  static const _memberName = 'Mohammed Rasheed';
  static const _memberId = 'WT-PLB-10234';
  static const _designation = 'Registered Plumber';
  static const _dob = '15 May 1996';
  static const _bloodGroup = 'O+';
  static const _issuedOn = '01 Jan 2025';
  static const _validTill = '31 Dec 2026';
  static const _branchAddress = 'Muttanchery Road, Pullaloor, Calicut';
  static const _contactPhones = '8089983111  |  8714053111';

  @override
  void initState() {
    super.initState();
    _flipCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 520),
    );
  }

  @override
  void dispose() {
    _flipCtrl.dispose();
    super.dispose();
  }

  void _toggleFlip() {
    final quality =
        resolveMotionQuality(context, ref.read(motionQualityProvider));
    MotionTokens.lightHaptic(quality);
    setState(() => _showBack = !_showBack);
    if (_showBack) {
      _flipCtrl.forward();
    } else {
      _flipCtrl.reverse();
    }
  }

  ({
    String name,
    String memberId,
    String designation,
    bool isMarketingStaff,
    String dob,
    String bloodGroup,
    String issuedOn,
    String validTill,
    String verifyUrl,
    String photoUrl,
  }) _liveCardMeta() {
    final profile = ref.read(liveUserProfileProvider).valueOrNull;
    final baseUrl = ref.read(liveVerifyBaseUrlProvider).valueOrNull ??
        'https://verify.warbatraders.in';
    if (profile == null) {
      return (
        name: _memberName,
        memberId: _memberId,
        designation: _designation,
        isMarketingStaff: false,
        dob: _dob,
        bloodGroup: _bloodGroup,
        issuedOn: _issuedOn,
        validTill: _validTill,
        verifyUrl: '$baseUrl/verify/$_memberId',
        photoUrl: '',
      );
    }
    final isMarketing = profile.isMarketingStaff;
    final shortCode = profile.uid.length >= 6
        ? profile.uid.substring(0, 6).toUpperCase()
        : profile.uid.toUpperCase();
    final memberId = '${isMarketing ? 'WT-EMP' : 'WT-PLB'}-$shortCode';
    String issuedOn = 'Pending';
    String validTill = '10 yrs from approval';
    if (profile.approvedAt != null) {
      final a = profile.approvedAt!;
      issuedOn = DateFormat('dd MMM yyyy').format(a);
      validTill = DateFormat('dd MMM yyyy')
          .format(DateTime(a.year + 10, a.month, a.day));
    }
    return (
      name: profile.fullName,
      memberId: memberId,
      designation: isMarketing ? 'Employee' : _designation,
      isMarketingStaff: isMarketing,
      dob: profile.dateOfBirth.trim().isNotEmpty
          ? profile.dateOfBirth.trim()
          : 'Not provided',
      bloodGroup: profile.bloodGroup.trim().isNotEmpty
          ? profile.bloodGroup.trim()
          : 'N/A',
      issuedOn: issuedOn,
      validTill: validTill,
      verifyUrl: '$baseUrl/verify/$memberId',
      photoUrl: profile.photoUrl,
    );
  }

  Future<Uint8List?> _captureBoundaryPng(GlobalKey key) async {
    final boundary =
        key.currentContext?.findRenderObject() as RenderRepaintBoundary?;
    if (boundary == null) return null;
    final image = await boundary.toImage(pixelRatio: 4.0);
    final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
    return byteData?.buffer.asUint8List();
  }

  ImageProvider? _resolvePhotoProvider(String photoUrl) {
    final trimmed = photoUrl.trim();
    if (trimmed.isEmpty) return null;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return NetworkImage(trimmed);
    }
    if (trimmed.startsWith('data:image') && trimmed.contains(',')) {
      try {
        return MemoryImage(base64Decode(trimmed.split(',').last));
      } catch (_) {}
    }
    return null;
  }

  Future<void> _downloadCardPdf() async {
    if (_exportingPdf) return;
    setState(() => _exportingPdf = true);
    try {
      final meta = _liveCardMeta();
      final photoProvider = _resolvePhotoProvider(meta.photoUrl);
      if (photoProvider != null) {
        try {
          await precacheImage(photoProvider, context);
        } catch (_) {}
      }
      // Wait for off-screen RepaintBoundary & decoded image texture to paint
      await WidgetsBinding.instance.endOfFrame;
      await Future<void>.delayed(const Duration(milliseconds: 120));
      await WidgetsBinding.instance.endOfFrame;

      final frontPng = await _captureBoundaryPng(_frontCaptureKey);
      final backPng = await _captureBoundaryPng(_backCaptureKey);

      final pdfFile = (frontPng != null && backPng != null)
          ? await PrivilegeCardPdfGenerator.generateCr80PdfFromImages(
              frontPng: frontPng,
              backPng: backPng,
              memberId: meta.memberId,
            )
          : await PrivilegeCardPdfGenerator.generateCr80Pdf(
              PrivilegeCardPdfData(
                fullName: meta.name,
                designation: meta.designation,
                memberId: meta.memberId,
                dateOfBirth: meta.dob,
                bloodGroup: meta.bloodGroup,
                issuedOn: meta.issuedOn,
                validTill: meta.validTill,
                branchAddress: _branchAddress,
                contactPhones: _contactPhones,
                verifyUrl: meta.verifyUrl,
                photoUrl: meta.photoUrl,
              ),
            );
      if (!mounted) return;
      final cardTitle =
          meta.isMarketingStaff ? 'Employee ID Card' : 'Privilege Card';
      await Share.shareXFiles(
        [XFile(pdfFile.path, mimeType: 'application/pdf')],
        subject: 'WARBA TRADERS $cardTitle (${meta.memberId})',
        text: 'WARBA TRADERS $cardTitle PDF — ${meta.name} (${meta.memberId})',
      );
    } catch (e) {
      if (!mounted) return;
      await showWarbaPopupDialog(
        context,
        title: 'PDF Export Failed',
        message: 'Could not generate your Privilege Card PDF. Please try again.\n$e',
        icon: Icons.error_outline_rounded,
        accentColor: WarbaColors.danger,
        accentSoftColor: WarbaColors.dangerSoft,
      );
    } finally {
      if (mounted) setState(() => _exportingPdf = false);
    }
  }

  void _openExpandedQr() {
    final meta = _liveCardMeta();
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              StatusPill(
                label: meta.isMarketingStaff
                    ? 'Verified Employee ID QR'
                    : 'Verified Plumber Privilege QR',
                fg: WarbaColors.success,
                bg: WarbaColors.successSoft,
                icon: Icons.verified_rounded,
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: const Color(0xFFCC0012),
                    width: 2,
                  ),
                ),
                child: QrImageView(
                  data: meta.verifyUrl,
                  version: QrVersions.auto,
                  size: 210,
                  eyeStyle: const QrEyeStyle(
                    eyeShape: QrEyeShape.square,
                    color: Color(0xFF111111),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                meta.name,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
              ),
              Text(
                '${meta.memberId} · Valid till ${meta.validTill}',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: WarbaColors.inkSecondary,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'QR encodes only your secure verification link. DOB & blood group are never exposed publicly.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11, color: WarbaColors.inkMuted),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Close'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _shareWithPrivacyWarning() {
    final meta = _liveCardMeta();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Row(
          children: [
            Icon(Icons.privacy_tip_outlined, color: WarbaColors.warning),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Privacy Reminder',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
              ),
            ),
          ],
        ),
        content: const Text(
          'Your Privilege Card contains personal details such as your Member ID, Date of Birth, and Blood Group. Share only your public verification link with trusted contacts.',
          style: TextStyle(fontSize: 13, height: 1.45),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.of(ctx).pop();
              Share.share(
                meta.isMarketingStaff
                    ? 'WARBA TRADERS Employee ID Verification\nEmployee: ${meta.name} (${meta.memberId})\nVerify online: ${meta.verifyUrl}'
                    : 'WARBA TRADERS Registered Plumber Privilege Verification\nMember: ${meta.name} (${meta.memberId})\nVerify online: ${meta.verifyUrl}',
              );
            },
            style: ElevatedButton.styleFrom(
              minimumSize: const Size(120, 42),
            ),
            child: const Text('Share Link'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(liveUserProfileProvider);
    ref.watch(liveVerifyBaseUrlProvider);
    final meta = _liveCardMeta();
    final liveName = meta.name;
    final liveDob = meta.dob;
    final liveBloodGroup = meta.bloodGroup;
    final liveIssued = meta.issuedOn;
    final liveValid = meta.validTill;
    final livePhotoUrl = meta.photoUrl;
    final isMarketing = meta.isMarketingStaff;
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: Text(isMarketing ? 'My ID Card' : 'My Privilege Card'),
        actions: [
          IconButton(
            onPressed: _openExpandedQr,
            tooltip: 'Expand QR',
            icon: const Icon(Icons.qr_code_2_rounded),
          ),
          IconButton(
            onPressed: _shareWithPrivacyWarning,
            tooltip: 'Share',
            icon: const Icon(Icons.share_outlined),
          ),
        ],
      ),
      body: Stack(
        children: [
          // Mounted only during PDF export to capture 4x pixel-exact Front & Back cards
          if (_exportingPdf)
            Positioned(
              left: -2000,
              top: 0,
              child: IgnorePointer(
              child: ExcludeSemantics(
                child: Column(
                  children: [
                    RepaintBoundary(
                      key: _frontCaptureKey,
                      child: _PrivilegeCardFront(
                        name: liveName,
                        designation: meta.designation,
                        memberId: meta.memberId,
                        isStaffCard: isMarketing,
                        dob: liveDob,
                        bloodGroup: liveBloodGroup,
                        issuedOn: liveIssued,
                        validTill: liveValid,
                        address: _branchAddress,
                        verifyUrl: meta.verifyUrl,
                        photoUrl: livePhotoUrl,
                        onQrTap: () {},
                      ),
                    ),
                    RepaintBoundary(
                      key: _backCaptureKey,
                      child: const _PrivilegeCardBack(
                        address: _branchAddress,
                        phones: _contactPhones,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          WarbaLatticeBackground(
            child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 36),
          children: [
            Center(
              child: StatusPill(
                label: isMarketing
                    ? 'Active · Verified Employee'
                    : 'Active · Verified Registered Plumber',
                fg: WarbaColors.success,
                bg: WarbaColors.successSoft,
                icon: Icons.verified_rounded,
              ),
            ),
            const SizedBox(height: 16),

            // 3D Interactive Vertical CR80 Privilege Card
            Center(
              child: GestureDetector(
                onTap: _toggleFlip,
                child: AnimatedBuilder(
                  animation: _flipCtrl,
                  builder: (context, _) {
                    final angle = _flipCtrl.value * math.pi;
                    final isUnder = angle > math.pi / 2;
                    return Transform(
                      alignment: Alignment.center,
                      transform: Matrix4.identity()
                        ..setEntry(3, 2, 0.0012)
                        ..rotateY(angle),
                      child: isUnder
                          ? Transform(
                              alignment: Alignment.center,
                              transform: Matrix4.rotationY(math.pi),
                              child: const _PrivilegeCardBack(
                                address: _branchAddress,
                                phones: _contactPhones,
                              ),
                            )
                          : _PrivilegeCardFront(
                              name: liveName,
                              designation: meta.designation,
                              memberId: meta.memberId,
                              isStaffCard: isMarketing,
                              dob: liveDob,
                              bloodGroup: liveBloodGroup,
                              issuedOn: liveIssued,
                              validTill: liveValid,
                              address: _branchAddress,
                              verifyUrl: meta.verifyUrl,
                              photoUrl: livePhotoUrl,
                              onQrTap: _openExpandedQr,
                            ),
                    );
                  },
                ),
              ),
            ),
            const SizedBox(height: 14),

            Center(
              child: TextButton.icon(
                onPressed: _toggleFlip,
                icon: const Icon(Icons.flip_rounded, size: 18),
                label: Text(
                  _showBack ? 'Tap card to view Front' : 'Tap card to flip to Back',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
            ),
            const SizedBox(height: 12),

            AnimatedGradientButton(
              label: _exportingPdf
                  ? 'Generating CR80 PDF...'
                  : (isMarketing
                      ? 'Download ID Card PDF'
                      : 'Download Privilege Card PDF'),
              icon: Icons.picture_as_pdf_rounded,
              loading: _exportingPdf,
              onPressed: _downloadCardPdf,
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _openExpandedQr,
                    style: OutlinedButton.styleFrom(
                      backgroundColor: Colors.white,
                      minimumSize: const Size.fromHeight(50),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
                    label: const Text('Show QR'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _shareWithPrivacyWarning,
                    style: OutlinedButton.styleFrom(
                      backgroundColor: Colors.white,
                      minimumSize: const Size.fromHeight(50),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    icon: const Icon(Icons.share_outlined, size: 18),
                    label: const Text('Share Link'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
        ],
      ),
    );
  }
}

class _PrivilegeCardFront extends StatelessWidget {
  final String name;
  final String designation;
  final String memberId;
  final bool isStaffCard;
  final String dob;
  final String bloodGroup;
  final String issuedOn;
  final String validTill;
  final String address;
  final String verifyUrl;
  final String photoUrl;
  final VoidCallback onQrTap;

  const _PrivilegeCardFront({
    required this.name,
    required this.designation,
    required this.memberId,
    this.isStaffCard = false,
    required this.dob,
    required this.bloodGroup,
    required this.issuedOn,
    required this.validTill,
    required this.address,
    required this.verifyUrl,
    this.photoUrl = '',
    required this.onQrTap,
  });

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: Container(
        width: 300,
        height: 476,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: WarbaColors.border),
          boxShadow: [
            BoxShadow(
              color: WarbaColors.inkPrimary.withValues(alpha: 0.14),
              blurRadius: 28,
              offset: const Offset(0, 14),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(23),
          child: Column(
            children: [
              // Obsidian-Crimson Curved Header
              Container(
                width: double.infinity,
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 18),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF5A050C), Color(0xFF14090B), Color(0xFF2B070B)],
                  ),
                  border: Border(
                    bottom: BorderSide(color: Color(0xFFE10615), width: 4),
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const WarbaEmblem(size: 38),
                    const SizedBox(width: 10),
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'WARBA',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                              height: 1.0,
                            ),
                          ),
                          const Text(
                            'TRADERS',
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 13.5,
                              letterSpacing: 1.4,
                              height: 1.05,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            address,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 9.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 12),

              // Portrait Ring + Plumber Tap Badge
              Builder(
                builder: (context) {
                  final initials = name
                      .trim()
                      .split(RegExp(r'\s+'))
                      .where((s) => s.isNotEmpty)
                      .take(2)
                      .map((s) => s[0].toUpperCase())
                      .join();
                  ImageProvider? avatar;
                  if (photoUrl.startsWith('http')) {
                    avatar = NetworkImage(photoUrl);
                  } else if (photoUrl.startsWith('data:image') &&
                      photoUrl.contains(',')) {
                    try {
                      avatar = MemoryImage(
                        base64Decode(photoUrl.split(',').last),
                      );
                    } catch (_) {}
                  }
                  return Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Container(
                        width: 104,
                        height: 104,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: WarbaColors.primarySoft,
                          image: avatar != null
                              ? DecorationImage(
                                  image: avatar,
                                  fit: BoxFit.cover,
                                )
                              : null,
                          border: Border.all(
                            color: const Color(0xFFCC0012),
                            width: 3.5,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: avatar == null
                            ? Text(
                                initials.isEmpty ? 'WT' : initials,
                                style: const TextStyle(
                                  fontSize: 32,
                                  fontWeight: FontWeight.w900,
                                  color: WarbaColors.primary,
                                ),
                              )
                            : null,
                      ),
                      Positioned(
                        right: -2,
                        bottom: 0,
                        child: Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: const Color(0xFFCC0012),
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 2.5),
                          ),
                          child: const Icon(Icons.plumbing_rounded,
                              color: Colors.white, size: 17),
                        ),
                      ),
                    ],
                  );
                },
              ),

              const SizedBox(height: 10),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                    color: WarbaColors.inkPrimary,
                  ),
                ),
              ),
              Text(
                designation,
                style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: WarbaColors.inkSecondary,
                ),
              ),
              const SizedBox(height: 8),

              // Card Type Pill
              Container(
                width: 224,
                padding: const EdgeInsets.symmetric(vertical: 6),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: isStaffCard
                        ? const [Color(0xFF1E293B), Color(0xFF0F172A)]
                        : const [Color(0xFFE10615), Color(0xFFA8000C)],
                  ),
                  borderRadius: BorderRadius.circular(999),
                ),
                alignment: Alignment.center,
                child: Text(
                  isStaffCard ? 'Employee ID Card' : 'Privilege Card',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),

              const Spacer(),

              // Member Details + Real Functional QR Code
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _CardField(
                            icon: Icons.person_rounded,
                            label: isStaffCard ? 'Employee ID' : 'Member ID',
                            value: memberId,
                          ),
                          const SizedBox(height: 8),
                          _CardField(
                            icon: Icons.calendar_today_rounded,
                            label: 'Date of Birth',
                            value: dob,
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              const Icon(Icons.bloodtype_rounded,
                                  size: 16, color: Color(0xFFCC0012)),
                              const SizedBox(width: 8),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('Blood Group',
                                      style: TextStyle(
                                          fontSize: 9.5,
                                          color: WarbaColors.inkMuted)),
                                  Container(
                                    margin: const EdgeInsets.only(top: 2),
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 8, vertical: 1),
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                          color: const Color(0xFFCC0012)),
                                    ),
                                    child: Text(
                                      bloodGroup,
                                      style: const TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFFCC0012),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    GestureDetector(
                      onTap: onQrTap,
                      child: Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: const Color(0xFFCC0012).withValues(alpha: 0.7),
                            width: 1.8,
                          ),
                        ),
                        child: QrImageView(
                          data: verifyUrl,
                          version: QrVersions.auto,
                          size: 82,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const Spacer(),

              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: const BoxDecoration(
                  border: Border(top: BorderSide(color: WarbaColors.border)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      child: Text(
                        'Issued: $issuedOn',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            fontSize: 9.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        'Valid: $validTill',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            fontSize: 9.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                height: 8,
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Color(0xFF14090B), Color(0xFFE10615)],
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

class _CardField extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _CardField({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 16, color: const Color(0xFFCC0012)),
        const SizedBox(width: 8),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label,
                style:
                    const TextStyle(fontSize: 9.5, color: WarbaColors.inkMuted)),
            Text(
              value,
              style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w900,
                color: WarbaColors.inkPrimary,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _PrivilegeCardBack extends StatelessWidget {
  final String address;
  final String phones;

  const _PrivilegeCardBack({
    required this.address,
    required this.phones,
  });

  static const _items = [
    ('Electrical', Icons.bolt_rounded, true),
    ('Lighting', Icons.light_rounded, true),
    ('Paint, Putty,\nTile gum', Icons.format_paint_rounded, true),
    ('Plumbing', Icons.plumbing_rounded, false),
    ('Water tank', Icons.water_damage_rounded, false),
    ('Sanitary', Icons.bathtub_outlined, false),
    ('CP fittings', Icons.settings_input_component_rounded, false),
    ('Hardware', Icons.handyman_rounded, false),
    ('Locks', Icons.lock_rounded, false),
    ('Tools', Icons.work_outline_rounded, false),
    ('Hand tools', Icons.build_rounded, false),
  ];

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: Container(
        width: 300,
        height: 476,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: WarbaColors.border),
          boxShadow: [
            BoxShadow(
              color: WarbaColors.inkPrimary.withValues(alpha: 0.14),
              blurRadius: 28,
              offset: const Offset(0, 14),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(23),
          child: Column(
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Color(0xFF5A050C), Color(0xFF14090B)],
                  ),
                  border: Border(
                    bottom: BorderSide(color: Color(0xFFE10615), width: 4),
                  ),
                ),
                child: Column(
                  children: [
                    const Text(
                      'WARBA TRADERS',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    Text(
                      address,
                      style:
                          const TextStyle(color: Colors.white70, fontSize: 10),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 24, vertical: 6),
                decoration: BoxDecoration(
                  color: const Color(0xFFCC0012),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: const Text(
                  'Our Product Range',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    alignment: WrapAlignment.center,
                    children: _items.map((item) {
                      return Container(
                        width: 84,
                        height: 64,
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: WarbaColors.canvas,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: WarbaColors.border),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              item.$2,
                              size: 20,
                              color: item.$3
                                  ? const Color(0xFFCC0012)
                                  : WarbaColors.inkPrimary,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              item.$1,
                              textAlign: TextAlign.center,
                              maxLines: 2,
                              style: const TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w800,
                                height: 1.1,
                                color: WarbaColors.inkPrimary,
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 14),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Color(0xFF14090B), Color(0xFF4A070E), Color(0xFF14090B)],
                  ),
                  border: Border(
                    top: BorderSide(color: Color(0xFFE10615), width: 3.5),
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const CircleAvatar(
                      radius: 11,
                      backgroundColor: Color(0xFFE10615),
                      child: Icon(Icons.phone_rounded,
                          size: 13, color: Colors.white),
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        phones,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
