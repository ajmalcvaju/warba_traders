import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';

/// WARBA TRADERS No-OTP Mobile + Password Authentication Service.
/// Uses deterministic synthetic email (`91XXXXXXXXXX@mobile.warbatraders.in`)
/// backed by Firebase Email/Password Auth (works 100% free on Spark plan).
class WarbaAuthService {
  static String normalizeMobile(String raw) {
    final digits = raw.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length == 10) return '91$digits';
    return digits;
  }

  static String mobileToSyntheticEmail(String rawMobile) {
    final normalized = normalizeMobile(rawMobile);
    return '$normalized@mobile.warbatraders.in';
  }

  static bool get isFirebaseReady => Firebase.apps.isNotEmpty;

  /// Registers a new Customer or Plumber in Firebase Auth + Firestore `/users/{uid}`.
  /// Returns route to navigate to (`/account-status/pending` or `/home`).
  static Future<({bool ok, String route, String? error})> registerWithMobile({
    required String fullName,
    required String mobile,
    required String password,
    required String accountType, // 'Plumber' | 'Customer'
    required String street,
    required String city,
    required String district,
    required String pincode,
    String experience = '',
    String photoUrl = '',
    String dateOfBirth = '',
    String bloodGroup = '',
  }) async {
    if (!isFirebaseReady) {
      return (ok: true, route: '/account-status/pending', error: null);
    }

    try {
      final normalized = normalizeMobile(mobile);
      final email = mobileToSyntheticEmail(normalized);
      final cred = await FirebaseAuth.instance.createUserWithEmailAndPassword(
        email: email,
        password: password,
      );
      await cred.user?.updateDisplayName(fullName.trim());

      final role = accountType.toLowerCase() == 'plumber' ? 'plumber' : 'customer';
      final initialStatus = role == 'plumber' ? 'pending' : 'approved';

      await FirebaseFirestore.instance.collection('users').doc(cred.user!.uid).set({
        'uid': cred.user!.uid,
        'fullName': fullName.trim(),
        'mobile': '+$normalized',
        'role': role,
        'status': initialStatus,
        'address': {
          'street': street.trim(),
          'city': city.trim(),
          'district': district.trim(),
          'pincode': pincode.trim(),
        },
        'experience': experience.trim(),
        'photoUrl': photoUrl,
        'dateOfBirth': dateOfBirth.trim(),
        'bloodGroup': bloodGroup.trim(),
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });

      return (
        ok: true,
        route: initialStatus == 'approved' ? '/home' : '/account-status/pending',
        error: null,
      );
    } on FirebaseAuthException catch (e) {
      return (
        ok: false,
        route: '',
        error: e.code == 'email-already-in-use'
            ? 'This mobile number is already registered. Please sign in instead.'
            : (e.message ?? 'Registration failed.'),
      );
    } catch (e) {
      return (ok: false, route: '', error: e.toString());
    }
  }

  /// Signs in with Mobile + Password (no OTP) and checks Firestore approval status.
  static Future<({bool ok, String route, String? error})> signInWithMobile({
    required String mobile,
    required String password,
  }) async {
    if (!isFirebaseReady) {
      return (ok: true, route: '/home', error: null);
    }

    try {
      final email = mobileToSyntheticEmail(mobile);
      final cred = await FirebaseAuth.instance.signInWithEmailAndPassword(
        email: email,
        password: password,
      );

      final snap = await FirebaseFirestore.instance
          .collection('users')
          .doc(cred.user!.uid)
          .get();
      final status = (snap.data()?['status'] as String?) ?? 'approved';

      if (status == 'pending') {
        return (ok: true, route: '/account-status/pending', error: null);
      }
      if (status == 'rejected') {
        return (ok: true, route: '/account-status/rejected', error: null);
      }
      if (status == 'suspended') {
        return (ok: true, route: '/account-status/suspended', error: null);
      }
      return (ok: true, route: '/home', error: null);
    } on FirebaseAuthException catch (e) {
      return (
        ok: false,
        route: '',
        error: (e.code == 'invalid-credential' || e.code == 'wrong-password' || e.code == 'user-not-found')
            ? 'Invalid mobile number or password.'
            : (e.message ?? 'Sign-in failed.'),
      );
    } catch (e) {
      return (ok: false, route: '', error: e.toString());
    }
  }
}
