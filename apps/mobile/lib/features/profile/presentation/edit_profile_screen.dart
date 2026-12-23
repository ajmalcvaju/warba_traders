import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _dobCtrl = TextEditingController();
  final _streetCtrl = TextEditingController();
  final _cityCtrl = TextEditingController();
  final _pinCtrl = TextEditingController();
  final _expCtrl = TextEditingController();
  final _picker = ImagePicker();

  String _bloodGroup = '';
  String _district = 'Kozhikode';
  String _photoUrl = '';
  Uint8List? _localPhotoBytes;
  bool _initialized = false;
  bool _saving = false;

  static const _districts = ['Kozhikode', 'Malappuram', 'Wayanad', 'Kannur'];
  static const _bloodGroups = ['', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _dobCtrl.dispose();
    _streetCtrl.dispose();
    _cityCtrl.dispose();
    _pinCtrl.dispose();
    _expCtrl.dispose();
    super.dispose();
  }

  void _populate(LiveUserProfile p) {
    _nameCtrl.text = p.fullName;
    _dobCtrl.text = p.dateOfBirth;
    _streetCtrl.text = p.street;
    _cityCtrl.text = p.city;
    _pinCtrl.text = p.pincode;
    _expCtrl.text = p.experience;
    _bloodGroup = _bloodGroups.contains(p.bloodGroup) ? p.bloodGroup : '';
    _district = _districts.contains(p.district) ? p.district : 'Kozhikode';
    _photoUrl = p.photoUrl;
  }

  ImageProvider? _resolveAvatar() {
    if (_localPhotoBytes != null) return MemoryImage(_localPhotoBytes!);
    if (_photoUrl.startsWith('http://') || _photoUrl.startsWith('https://')) {
      return NetworkImage(_photoUrl);
    }
    if (_photoUrl.startsWith('data:image') && _photoUrl.contains(',')) {
      try {
        return MemoryImage(base64Decode(_photoUrl.split(',').last));
      } catch (_) {}
    }
    return null;
  }

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 480,
        maxHeight: 480,
        imageQuality: 72,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      setState(() {
        _localPhotoBytes = bytes;
        _photoUrl = 'data:image/jpeg;base64,${base64Encode(bytes)}';
      });
    } catch (_) {
      if (!mounted) return;
      await showWarbaPopupDialog(
        context,
        title: 'Photo Error',
        message: 'Could not select image. Please check camera/gallery permissions.',
        icon: Icons.photo_camera_outlined,
      );
    }
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime(now.year - 28, 1, 1),
      firstDate: DateTime(1950),
      lastDate: DateTime(now.year - 16, 12, 31),
    );
    if (picked != null) {
      setState(() {
        _dobCtrl.text = DateFormat('dd MMM yyyy').format(picked);
      });
    }
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _saving = true);
    final res = await WarbaLiveActions.updateMyProfile(
      fullName: _nameCtrl.text,
      dateOfBirth: _dobCtrl.text,
      bloodGroup: _bloodGroup,
      street: _streetCtrl.text,
      city: _cityCtrl.text,
      district: _district,
      pincode: _pinCtrl.text,
      experience: _expCtrl.text,
      photoUrl: _photoUrl,
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (!res.ok) {
      await showWarbaPopupDialog(
        context,
        title: 'Update Failed',
        message: res.error ?? 'Could not update your profile. Please try again.',
        icon: Icons.error_outline_rounded,
        accentColor: WarbaColors.danger,
        accentSoftColor: WarbaColors.dangerSoft,
      );
      return;
    }
    await showWarbaPopupDialog(
      context,
      title: 'Profile Updated',
      message: 'Your profile and Privilege Card details have been saved live.',
      icon: Icons.check_circle_outline_rounded,
      accentColor: WarbaColors.success,
      accentSoftColor: WarbaColors.successSoft,
    );
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    if (!_initialized && profile != null) {
      _initialized = true;
      _populate(profile);
    }

    final avatar = _resolveAvatar();
    final memberId = profile != null
        ? 'WT-PLB-${(profile.uid.length >= 6 ? profile.uid.substring(0, 6) : profile.uid).toUpperCase()}'
        : '—';

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(title: const Text('View & Edit Profile')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 36),
          children: [
            // Read-Only Account Summary
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(14),
              borderRadius: BorderRadius.circular(20),
              child: Row(
                children: [
                  GestureDetector(
                    onTap: avatar == null
                        ? null
                        : () => showWarbaImagePreviewDialog(
                              context,
                              images: [avatar],
                              title: 'Profile Photo Preview',
                            ),
                    child: CircleAvatar(
                      radius: 34,
                      backgroundColor: WarbaColors.primarySoft,
                      backgroundImage: avatar,
                      child: avatar == null
                          ? const Icon(
                              Icons.person_rounded,
                              size: 32,
                              color: WarbaColors.primary,
                            )
                          : null,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              memberId,
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w900,
                                color: WarbaColors.primary,
                              ),
                            ),
                            StatusPill(
                              label: (profile?.status ?? 'active').toUpperCase(),
                              fg: WarbaColors.success,
                              bg: WarbaColors.successSoft,
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          profile?.mobile ?? '',
                          style: const TextStyle(
                            fontSize: 12,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: [
                            OutlinedButton.icon(
                              onPressed: () => _pickPhoto(ImageSource.camera),
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size(0, 32),
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 10, vertical: 4),
                              ),
                              icon: const Icon(Icons.camera_alt_outlined,
                                  size: 14),
                              label: const Text('Camera',
                                  style: TextStyle(fontSize: 11.5)),
                            ),
                            OutlinedButton.icon(
                              onPressed: () => _pickPhoto(ImageSource.gallery),
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size(0, 32),
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 10, vertical: 4),
                              ),
                              icon: const Icon(Icons.photo_library_outlined,
                                  size: 14),
                              label: const Text('Gallery',
                                  style: TextStyle(fontSize: 11.5)),
                            ),
                            if (avatar != null)
                              OutlinedButton.icon(
                                onPressed: () => showWarbaImagePreviewDialog(
                                  context,
                                  images: [avatar],
                                  title: 'Profile Photo Preview',
                                ),
                                style: OutlinedButton.styleFrom(
                                  minimumSize: const Size(0, 32),
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 4),
                                ),
                                icon: const Icon(Icons.visibility_outlined,
                                    size: 14),
                                label: const Text('Preview',
                                    style: TextStyle(fontSize: 11.5)),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // Personal Details
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              borderRadius: BorderRadius.circular(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Personal Details',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 12),
                  const Text('Full name',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _nameCtrl,
                    decoration:
                        const InputDecoration(hintText: 'Enter your full name'),
                    validator: (v) =>
                        (v == null || v.trim().length < 2) ? 'Required' : null,
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Date of birth',
                                style: TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 6),
                            TextFormField(
                              controller: _dobCtrl,
                              readOnly: true,
                              onTap: _pickDob,
                              decoration: const InputDecoration(
                                hintText: 'Select date',
                                suffixIcon: Icon(Icons.calendar_today_outlined,
                                    size: 16),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Blood group',
                                style: TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 6),
                            DropdownButtonFormField<String>(
                              initialValue: _bloodGroup,
                              items: _bloodGroups
                                  .map(
                                    (bg) => DropdownMenuItem(
                                      value: bg,
                                      child: Text(bg.isEmpty ? 'Select' : bg),
                                    ),
                                  )
                                  .toList(),
                              onChanged: (v) =>
                                  setState(() => _bloodGroup = v ?? ''),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // Address Details
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              borderRadius: BorderRadius.circular(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Address',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 12),
                  const Text('Street / House name',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _streetCtrl,
                    decoration: const InputDecoration(
                        hintText: 'House name / Road / Area'),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Place / Post Office',
                                style: TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 6),
                            TextFormField(
                              controller: _cityCtrl,
                              decoration: const InputDecoration(
                                  hintText: 'e.g., Pullaloor'),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('District',
                                style: TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 6),
                            DropdownButtonFormField<String>(
                              initialValue: _district,
                              items: _districts
                                  .map((d) => DropdownMenuItem(
                                      value: d, child: Text(d)))
                                  .toList(),
                              onChanged: (v) =>
                                  setState(() => _district = v ?? 'Kozhikode'),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text('PIN code',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _pinCtrl,
                    keyboardType: TextInputType.number,
                    decoration:
                        const InputDecoration(hintText: '6-digit PIN code'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // Professional Details
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              borderRadius: BorderRadius.circular(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Professional Details',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 12),
                  const Text('Years of experience / Work area',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _expCtrl,
                    decoration: const InputDecoration(
                        hintText: 'e.g., 5 years · Calicut & Pullaloor'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            AnimatedGradientButton(
              label: 'Save Profile Changes',
              icon: Icons.check_rounded,
              loading: _saving,
              onPressed: _save,
            ),
          ],
        ),
      ),
    );
  }
}
