import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

/// Firebase platform configuration for WARBA TRADERS (`warba-traders`).
class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        return web;
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyA2nVNm2O_quw1q5YswZnl6hFre3C4il5o',
    appId: '1:484720002716:web:86e4538b2090c3577a8f59',
    messagingSenderId: '484720002716',
    projectId: 'warba-traders',
    authDomain: 'warba-traders.firebaseapp.com',
    storageBucket: 'warba-traders.firebasestorage.app',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyC769rCrUEDOxkU7VNK1q_KYoIS37xQwzM',
    appId: '1:484720002716:android:9b755dcd1b82a0627a8f59',
    messagingSenderId: '484720002716',
    projectId: 'warba-traders',
    storageBucket: 'warba-traders.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyCBDEXo934d2BeVTvF-lnOBRSAEkyoWs_A',
    appId: '1:484720002716:ios:e732744bf7cdf4d67a8f59',
    messagingSenderId: '484720002716',
    projectId: 'warba-traders',
    storageBucket: 'warba-traders.firebasestorage.app',
    iosBundleId: 'com.warbatraders.warbaTradersMobile',
  );
}
