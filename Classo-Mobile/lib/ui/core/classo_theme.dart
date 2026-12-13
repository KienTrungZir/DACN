import 'package:flutter/material.dart';

/// Classo Design Tokens — đồng bộ 1:1 từ Figma (Page 01 — Design System).
class ClassoColors {
  static const Color deepNavy = Color(0xFF0F172A);
  static const Color sapphireBlue = Color(0xFF2563EB);
  static const Color indigo = Color(0xFF4F46E5);
  static const Color emerald = Color(0xFF10B981);
  static const Color amber = Color(0xFFF59E0B);
  static const Color rose = Color(0xFFE11D48);
  static const Color surface = Color(0xFFF1F5F9);
  static const Color card = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFE2E8F0);
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF64748B);
}

class ClassoTheme {
  static ThemeData get light {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: ClassoColors.sapphireBlue,
        primary: ClassoColors.sapphireBlue,
        secondary: ClassoColors.emerald,
        surface: ClassoColors.surface,
        error: ClassoColors.rose,
      ),
      scaffoldBackgroundColor: ClassoColors.surface,
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: ClassoColors.deepNavy,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: ClassoColors.card,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: ClassoColors.border),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: ClassoColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: ClassoColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: ClassoColors.sapphireBlue, width: 1.5),
        ),
      ),
    );
  }
}
