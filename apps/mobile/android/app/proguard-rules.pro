# WARBA TRADERS — R8 / ProGuard Rules
# Keep Google ML Kit Latin Text Recognition classes in release builds
-keep class com.google.mlkit.vision.text.** { *; }
-keep class com.google.android.gms.internal.mlkit_vision_text_common.** { *; }
-keep class com.google.android.gms.internal.mlkit_vision_text_bundled_common.** { *; }
-keep class com.google.mlkit.common.** { *; }

# google_mlkit_text_recognition references optional non-Latin script packs that
# are intentionally excluded because WARBA TRADERS ESTIMATE bills use Latin text.
-dontwarn com.google.mlkit.vision.text.chinese.**
-dontwarn com.google.mlkit.vision.text.devanagari.**
-dontwarn com.google.mlkit.vision.text.japanese.**
-dontwarn com.google.mlkit.vision.text.korean.**
