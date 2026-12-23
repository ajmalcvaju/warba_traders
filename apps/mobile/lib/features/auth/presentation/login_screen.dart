import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/firebase_auth_service.dart';
import '../../../core/widgets/warba_dialogs.dart';
import '../../../core/widgets/warba_logo.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _phoneCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _obscure = true;
  bool _submitting = false;
  bool _success = false;

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _signIn() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _submitting = true);
    final res = await WarbaAuthService.signInWithMobile(
      mobile: _phoneCtrl.text,
      password: _passCtrl.text,
    );
    if (!mounted) return;
    if (!res.ok) {
      setState(() => _submitting = false);
      showWarbaPopupDialog(
        context,
        title: 'Sign-In Failed',
        message: res.error ?? 'Invalid mobile number or password.',
        icon: Icons.lock_outline_rounded,
        accentColor: WarbaColors.primary,
        accentSoftColor: WarbaColors.primarySoft,
        primaryLabel: 'Try Again',
        secondaryLabel: 'Need Help?',
        onSecondary: () => context.push('/forgot-password'),
      );
      return;
    }
    setState(() {
      _submitting = false;
      _success = true;
    });
    Future.delayed(const Duration(milliseconds: 280), () {
      if (mounted) context.go(res.route);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 12),
                const StaggeredEntrance(
                  index: 0,
                  child: WarbaEmblem(size: 58, elevatedCard: true),
                ),
                const SizedBox(height: 22),
                StaggeredEntrance(
                  index: 1,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Welcome back',
                        style: Theme.of(context).textTheme.headlineLarge,
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Sign in to access your products and rewards.',
                        style: TextStyle(
                            fontSize: 14, color: WarbaColors.inkSecondary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                StaggeredEntrance(
                  index: 2,
                  child: AnimatedPremiumCard(
                    padding: const EdgeInsets.all(20),
                    borderRadius: BorderRadius.circular(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Mobile number',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: WarbaColors.inkPrimary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          controller: _phoneCtrl,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(
                            prefixText: '+91  ',
                            prefixStyle: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: WarbaColors.inkPrimary,
                            ),
                            hintText: '97462 23311',
                          ),
                          validator: (v) => (v == null ||
                                  v.replaceAll(RegExp(r'\D'), '').length < 10)
                              ? 'Enter a valid 10-digit mobile number'
                              : null,
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Password',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: WarbaColors.inkPrimary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          controller: _passCtrl,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            hintText: 'Enter your password',
                            suffixIcon: IconButton(
                              onPressed: () => setState(() => _obscure = !_obscure),
                              icon: AnimatedSwitcher(
                                duration: const Duration(milliseconds: 160),
                                child: Icon(
                                  _obscure
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  key: ValueKey(_obscure),
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                            ),
                          ),
                          validator: (v) => (v == null || v.length < 6)
                              ? 'Password must be at least 6 characters'
                              : null,
                        ),
                        const SizedBox(height: 8),
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () => context.push('/forgot-password'),
                            child: const Text(
                              'Forgot password?',
                              style: TextStyle(
                                color: WarbaColors.info,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        AnimatedGradientButton(
                          label: 'Sign In',
                          icon: Icons.arrow_forward_rounded,
                          loading: _submitting,
                          success: _success,
                          onPressed: _signIn,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                StaggeredEntrance(
                  index: 3,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Text('New to WARBA TRADERS? '),
                      GestureDetector(
                        onTap: () => context.push('/register'),
                        child: const Text(
                          'Create Account',
                          style: TextStyle(
                            color: WarbaColors.primary,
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
      ),
    );
  }
}
