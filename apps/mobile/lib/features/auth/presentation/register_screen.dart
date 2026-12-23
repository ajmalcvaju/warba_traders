import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/firebase_auth_service.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  String _district = 'Kozhikode';
  bool _acceptedTerms = true;
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  bool _submitting = false;
  Uint8List? _photoBytes;
  String _photoDataUrl = '';
  final _picker = ImagePicker();

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 420,
        maxHeight: 420,
        imageQuality: 72,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      setState(() {
        _photoBytes = bytes;
        _photoDataUrl = 'data:image/jpeg;base64,${base64Encode(bytes)}';
      });
    } catch (_) {
      if (!mounted) return;
      showWarbaPopupDialog(
        context,
        title: 'Photo Unavailable',
        message: 'Could not access the camera or gallery. Please check permissions and try again.',
        icon: Icons.photo_camera_outlined,
      );
    }
  }

  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _dobCtrl = TextEditingController();
  String _bloodGroup = '';
  final _streetCtrl = TextEditingController();
  final _cityCtrl = TextEditingController();
  final _pinCtrl = TextEditingController();
  final _expCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime(now.year - 28, 5, 15),
      firstDate: DateTime(1950),
      lastDate: DateTime(now.year - 16),
    );
    if (picked != null && mounted) {
      setState(() {
        _dobCtrl.text = DateFormat('dd MMM yyyy').format(picked);
      });
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _dobCtrl.dispose();
    _streetCtrl.dispose();
    _cityCtrl.dispose();
    _pinCtrl.dispose();
    _expCtrl.dispose();
    _passCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (!_acceptedTerms) {
      showWarbaPopupDialog(
        context,
        title: 'Terms Required',
        message: 'Please accept the WARBA TRADERS Terms & Conditions to create your account.',
        icon: Icons.assignment_late_outlined,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
      );
      return;
    }
    setState(() => _submitting = true);
    final res = await WarbaAuthService.registerWithMobile(
      fullName: _nameCtrl.text,
      mobile: _phoneCtrl.text,
      password: _passCtrl.text,
      accountType: 'Plumber',
      street: _streetCtrl.text,
      city: _cityCtrl.text,
      district: _district,
      pincode: _pinCtrl.text,
      experience: _expCtrl.text,
      photoUrl: _photoDataUrl,
      dateOfBirth: _dobCtrl.text,
      bloodGroup: _bloodGroup,
    );
    if (!mounted) return;
    setState(() => _submitting = false);
    if (!res.ok) {
      final errMsg = res.error ?? 'Registration failed.';
      final isAlreadyRegistered =
          errMsg.toLowerCase().contains('already registered');
      showWarbaPopupDialog(
        context,
        title: isAlreadyRegistered ? 'Already Registered' : 'Registration Error',
        message: errMsg,
        icon: isAlreadyRegistered
            ? Icons.person_outline_rounded
            : Icons.error_outline_rounded,
        accentColor: WarbaColors.primary,
        accentSoftColor: WarbaColors.primarySoft,
        primaryLabel: isAlreadyRegistered ? 'Sign In' : 'Try Again',
        onPrimary: isAlreadyRegistered ? () => context.go('/login') : null,
        secondaryLabel: isAlreadyRegistered ? 'Cancel' : null,
      );
      return;
    }
    context.go(res.route);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Create Account'),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 16),
            child: Center(
              child: StatusPill(
                label: 'Step 1 of 2',
                fg: WarbaColors.info,
                bg: WarbaColors.infoSoft,
              ),
            ),
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
            children: [
              // Plumber Profile Photo Picker
              _SectionCard(
                title: 'Profile Photo',
                child: Row(
                  children: [
                    GestureDetector(
                      onTap: _photoBytes == null
                          ? null
                          : () => showWarbaImagePreviewDialog(
                                context,
                                images: [MemoryImage(_photoBytes!)],
                                title: 'Profile Photo Preview',
                              ),
                      child: CircleAvatar(
                        radius: 34,
                        backgroundColor: WarbaColors.primarySoft,
                        backgroundImage:
                            _photoBytes != null ? MemoryImage(_photoBytes!) : null,
                        child: _photoBytes == null
                            ? const Icon(
                                Icons.person_add_alt_1_rounded,
                                size: 30,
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
                              const Text(
                                'Add your photo',
                                style: TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w800,
                                  color: WarbaColors.inkPrimary,
                                ),
                              ),
                              if (_photoBytes != null)
                                GestureDetector(
                                  onTap: () => showWarbaImagePreviewDialog(
                                    context,
                                    images: [MemoryImage(_photoBytes!)],
                                    title: 'Profile Photo Preview',
                                  ),
                                  child: const Row(
                                    children: [
                                      Icon(
                                        Icons.visibility_outlined,
                                        size: 14,
                                        color: WarbaColors.primary,
                                      ),
                                      SizedBox(width: 4),
                                      Text(
                                        'Preview',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w800,
                                          color: WarbaColors.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            'Used on your profile & Plumber Privilege ID Card.',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: WarbaColors.inkSecondary,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () => _pickPhoto(ImageSource.camera),
                                  style: OutlinedButton.styleFrom(
                                    padding: const EdgeInsets.symmetric(vertical: 8),
                                    minimumSize: const Size(0, 36),
                                  ),
                                  icon: const Icon(Icons.camera_alt_outlined, size: 15),
                                  label: const Text('Camera', style: TextStyle(fontSize: 12)),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () => _pickPhoto(ImageSource.gallery),
                                  style: OutlinedButton.styleFrom(
                                    padding: const EdgeInsets.symmetric(vertical: 8),
                                    minimumSize: const Size(0, 36),
                                  ),
                                  icon: const Icon(Icons.photo_library_outlined, size: 15),
                                  label: const Text('Gallery', style: TextStyle(fontSize: 12)),
                                ),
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
              _SectionCard(
                title: 'Personal Details',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const _FieldLabel('Full name'),
                    TextFormField(
                      controller: _nameCtrl,
                      decoration: const InputDecoration(hintText: 'Enter your full name'),
                      validator: (v) => (v == null || v.trim().length < 2) ? 'Required' : null,
                    ),
                    const SizedBox(height: 12),
                    const _FieldLabel('Mobile number'),
                    TextFormField(
                      controller: _phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        prefixText: '+91  ',
                        hintText: '10-digit mobile number',
                      ),
                      validator: (v) =>
                          (v == null || v.replaceAll(RegExp(r'\D'), '').length < 10)
                              ? 'Enter valid mobile'
                              : null,
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const _FieldLabel('Date of birth (Optional)'),
                              TextFormField(
                                controller: _dobCtrl,
                                readOnly: true,
                                onTap: _pickDob,
                                decoration: const InputDecoration(
                                  hintText: 'Select date',
                                  suffixIcon: Icon(Icons.calendar_today_outlined, size: 17),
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
                              const _FieldLabel('Blood group (Optional)'),
                              DropdownButtonFormField<String>(
                                initialValue: _bloodGroup,
                                items: const [
                                  DropdownMenuItem(value: '', child: Text('Select')),
                                  DropdownMenuItem(value: 'A+', child: Text('A+')),
                                  DropdownMenuItem(value: 'A-', child: Text('A-')),
                                  DropdownMenuItem(value: 'B+', child: Text('B+')),
                                  DropdownMenuItem(value: 'B-', child: Text('B-')),
                                  DropdownMenuItem(value: 'O+', child: Text('O+')),
                                  DropdownMenuItem(value: 'O-', child: Text('O-')),
                                  DropdownMenuItem(value: 'AB+', child: Text('AB+')),
                                  DropdownMenuItem(value: 'AB-', child: Text('AB-')),
                                ],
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
              _SectionCard(
                title: 'Address',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const _FieldLabel('Street / House name'),
                    TextFormField(
                      controller: _streetCtrl,
                      decoration: const InputDecoration(hintText: 'House name / Road / Area'),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const _FieldLabel('Place / Post Office'),
                              TextFormField(
                                controller: _cityCtrl,
                                decoration: const InputDecoration(
                                  hintText: 'e.g., Pullaloor, Mayanad',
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
                              const _FieldLabel('District'),
                              DropdownButtonFormField<String>(
                                initialValue: _district,
                                items: const [
                                  DropdownMenuItem(value: 'Kozhikode', child: Text('Kozhikode')),
                                  DropdownMenuItem(value: 'Malappuram', child: Text('Malappuram')),
                                  DropdownMenuItem(value: 'Wayanad', child: Text('Wayanad')),
                                  DropdownMenuItem(value: 'Kannur', child: Text('Kannur')),
                                ],
                                onChanged: (v) => setState(() => _district = v ?? 'Kozhikode'),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const _FieldLabel('PIN code'),
                    TextFormField(
                      controller: _pinCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(hintText: '6-digit PIN code'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: WarbaColors.infoSoft,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: WarbaColors.info.withValues(alpha: 0.2)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Professional Details',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: WarbaColors.info,
                          ),
                        ),
                        Text(
                          'Optional',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: WarbaColors.info,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    const _FieldLabel('Years of experience / Work area'),
                    TextFormField(
                      controller: _expCtrl,
                      decoration: const InputDecoration(
                        fillColor: Colors.white,
                        hintText: 'e.g., 5 years · Calicut & Pullaloor',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              _SectionCard(
                title: 'Security',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const _FieldLabel('Password'),
                    TextFormField(
                      controller: _passCtrl,
                      obscureText: _obscurePassword,
                      decoration: InputDecoration(
                        hintText: 'Minimum 8 characters',
                        suffixIcon: IconButton(
                          tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                          onPressed: () =>
                              setState(() => _obscurePassword = !_obscurePassword),
                          icon: Icon(
                            _obscurePassword
                                ? Icons.visibility_outlined
                                : Icons.visibility_off_outlined,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                      ),
                      validator: (v) =>
                          (v == null || v.length < 8) ? 'Minimum 8 characters' : null,
                    ),
                    const SizedBox(height: 12),
                    const _FieldLabel('Confirm password'),
                    TextFormField(
                      controller: _confirmCtrl,
                      obscureText: _obscureConfirm,
                      decoration: InputDecoration(
                        hintText: 'Re-enter password',
                        suffixIcon: IconButton(
                          tooltip: _obscureConfirm ? 'Show password' : 'Hide password',
                          onPressed: () =>
                              setState(() => _obscureConfirm = !_obscureConfirm),
                          icon: Icon(
                            _obscureConfirm
                                ? Icons.visibility_outlined
                                : Icons.visibility_off_outlined,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                      ),
                      validator: (v) =>
                          v != _passCtrl.text ? 'Passwords do not match' : null,
                    ),
                    const SizedBox(height: 10),
                    CheckboxListTile(
                      value: _acceptedTerms,
                      onChanged: (v) => setState(() => _acceptedTerms = v ?? false),
                      contentPadding: EdgeInsets.zero,
                      controlAffinity: ListTileControlAffinity.leading,
                      activeColor: WarbaColors.primary,
                      title: const Text(
                        'I accept the WARBA TRADERS Terms & Conditions and Privacy Policy.',
                        style: TextStyle(fontSize: 12, color: WarbaColors.inkSecondary),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              AnimatedGradientButton(
                label: 'Create Account',
                icon: Icons.arrow_forward_rounded,
                loading: _submitting,
                onPressed: _submit,
              ),
              const SizedBox(height: 14),
              Center(
                child: GestureDetector(
                  onTap: () => context.go('/login'),
                  child: const Text.rich(
                    TextSpan(
                      text: 'Already have an account? ',
                      style: TextStyle(fontSize: 13, color: WarbaColors.inkSecondary),
                      children: [
                        TextSpan(
                          text: 'Sign In',
                          style: TextStyle(
                            color: WarbaColors.primary,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  final String title;
  final Widget child;
  const _SectionCard({required this.title, required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: WarbaColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  final String text;
  const _FieldLabel(this.text);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: WarbaColors.inkPrimary,
        ),
      ),
    );
  }
}
