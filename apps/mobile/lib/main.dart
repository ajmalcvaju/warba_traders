import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app/router.dart';
import 'app/theme.dart';
import 'firebase_options.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    FirebaseFirestore.instance.settings = const Settings(
      persistenceEnabled: true,
      cacheSizeBytes: Settings.CACHE_SIZE_UNLIMITED,
    );
  } catch (_) {
    // Allows headless widget tests without native platform channels to run cleanly.
  }
  runApp(const ProviderScope(child: WarbaTradersApp()));
}

class WarbaTradersApp extends StatelessWidget {
  const WarbaTradersApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'WARBA TRADERS',
      debugShowCheckedModeBanner: false,
      theme: buildWarbaTheme(),
      routerConfig: warbaRouter,
    );
  }
}
