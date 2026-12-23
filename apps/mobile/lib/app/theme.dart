import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Centralized WARBA TRADERS Multicolour Design System Tokens (Phase 1)
class WarbaColors {
  WarbaColors._();

  // Official Brand Anchors (from logo & visiting card)
  static const Color primary = Color(0xFF7B131E);
  static const Color primaryHover = Color(0xFF961926);
  static const Color primaryDeep = Color(0xFF4E0A12);
  static const Color primarySoft = Color(0xFFFDF2F3);
  static const Color gold = Color(0xFFD4A351);
  static const Color goldSoft = Color(0xFFFEF8EC);

  // Neutral Surfaces
  static const Color canvas = Color(0xFFF6F8FB);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceMuted = Color(0xFFF1F5F9);
  static const Color border = Color(0xFFE2E8F0);
  static const Color inkPrimary = Color(0xFF0F172A);
  static const Color inkSecondary = Color(0xFF475569);
  static const Color inkMuted = Color(0xFF94A3B8);

  // Semantic Statuses
  static const Color success = Color(0xFF059669);
  static const Color successSoft = Color(0xFFECFDF5);
  static const Color warning = Color(0xFFD97706);
  static const Color warningSoft = Color(0xFFFFFBEB);
  static const Color danger = Color(0xFFDC2626);
  static const Color dangerSoft = Color(0xFFFEF2F2);
  static const Color info = Color(0xFF2563EB);
  static const Color infoSoft = Color(0xFFEFF6FF);

  // 7 Department Accents
  static const Color plumbing = Color(0xFF0891B2);
  static const Color plumbingSoft = Color(0xFFECFEFF);
  static const Color electrical = Color(0xFFEA580C);
  static const Color electricalSoft = Color(0xFFFFF7ED);
  static const Color sanitary = Color(0xFF2563EB);
  static const Color sanitarySoft = Color(0xFFEFF6FF);
  static const Color hardware = Color(0xFFBE123C);
  static const Color hardwareSoft = Color(0xFFFFF1F2);
  static const Color lighting = Color(0xFF7C3AED);
  static const Color lightingSoft = Color(0xFFF5F3FF);
  static const Color paints = Color(0xFF059669);
  static const Color paintsSoft = Color(0xFFECFDF5);
  static const Color tools = Color(0xFFCA8A04);
  static const Color toolsSoft = Color(0xFFFEFCE8);

  static const LinearGradient maroonCardGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF911724), Color(0xFF680E18), Color(0xFF48070F)],
  );
}

class WarbaMotion {
  WarbaMotion._();
  static const Duration micro = Duration(milliseconds: 140);
  static const Duration component = Duration(milliseconds: 220);
  static const Duration page = Duration(milliseconds: 280);
  static const Duration success = Duration(milliseconds: 500);
}

ThemeData buildWarbaTheme() {
  final baseText = GoogleFonts.interTextTheme();
  final displayFont = GoogleFonts.plusJakartaSans();

  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: WarbaColors.canvas,
    colorScheme: ColorScheme.fromSeed(
      seedColor: WarbaColors.primary,
      primary: WarbaColors.primary,
      secondary: WarbaColors.gold,
      surface: WarbaColors.surface,
      error: WarbaColors.danger,
    ),
    textTheme: baseText.copyWith(
      headlineLarge: displayFont.copyWith(
        fontSize: 28,
        fontWeight: FontWeight.w800,
        color: WarbaColors.inkPrimary,
        letterSpacing: -0.6,
      ),
      headlineMedium: displayFont.copyWith(
        fontSize: 22,
        fontWeight: FontWeight.w800,
        color: WarbaColors.inkPrimary,
        letterSpacing: -0.4,
      ),
      titleLarge: displayFont.copyWith(
        fontSize: 18,
        fontWeight: FontWeight.w700,
        color: WarbaColors.inkPrimary,
      ),
      titleMedium: displayFont.copyWith(
        fontSize: 15,
        fontWeight: FontWeight.w700,
        color: WarbaColors.inkPrimary,
      ),
      bodyMedium: baseText.bodyMedium?.copyWith(
        fontSize: 14,
        color: WarbaColors.inkSecondary,
      ),
      bodySmall: baseText.bodySmall?.copyWith(
        fontSize: 12,
        color: WarbaColors.inkMuted,
      ),
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: WarbaColors.surface,
      foregroundColor: WarbaColors.inkPrimary,
      elevation: 0,
      scrolledUnderElevation: 0.5,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: displayFont.copyWith(
        fontSize: 17,
        fontWeight: FontWeight.w700,
        color: WarbaColors.inkPrimary,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: WarbaColors.surfaceMuted,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: WarbaColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: WarbaColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: WarbaColors.primary, width: 1.5),
      ),
      hintStyle: const TextStyle(color: WarbaColors.inkMuted, fontSize: 14),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: WarbaColors.primary,
        foregroundColor: Colors.white,
        elevation: 0,
        minimumSize: const Size.fromHeight(52),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: displayFont.copyWith(
          fontSize: 15,
          fontWeight: FontWeight.w700,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: WarbaColors.inkPrimary,
        minimumSize: const Size.fromHeight(50),
        side: const BorderSide(color: WarbaColors.border),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: displayFont.copyWith(
          fontSize: 14,
          fontWeight: FontWeight.w700,
        ),
      ),
    ),
  );
}
