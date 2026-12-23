import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:warba_traders_mobile/core/motion/animated_components.dart';
import 'package:warba_traders_mobile/core/motion/flagship_components.dart';
import 'package:warba_traders_mobile/core/motion/motion_system.dart';
import 'package:warba_traders_mobile/features/bills/domain/warba_estimate_parser.dart';
import 'package:warba_traders_mobile/features/privilege_card/presentation/privilege_card_screen.dart';
import 'package:warba_traders_mobile/main.dart';

void main() {
  testWidgets('WARBA TRADERS app renders splash and transitions to welcome',
      (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: WarbaTradersApp()));
    expect(find.text('WARBA TRADERS'), findsOneWidget);
    expect(find.text('Build Better. Earn More.'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 1250));
    await tester.pumpAndSettle();

    expect(find.text('Get Started'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });

  testWidgets('AnimatedWalletCard expands breakdown and formats INR balance',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: Scaffold(
            body: AnimatedWalletCard(
              headerLabel: 'AVAILABLE REWARDS',
              availablePaise: 245000,
              pendingPaise: 35000,
              subtitleText: '2,450 pts',
              progressLabel: 'Next tier',
              progress: 0.82,
              onPrimaryTap: () {},
              onSecondaryTap: () {},
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('₹2,450.00'), findsOneWidget);
    await tester.tap(find.text('1% Reward'));
    await tester.pumpAndSettle();
    expect(find.text('Pending Bills'), findsOneWidget);
  });

  testWidgets('PrivilegeCardScreen renders front and flips to back product range',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: MaterialApp(home: PrivilegeCardScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Privilege Card'), findsOneWidget);
    expect(find.text('WT-PLB-10234'), findsOneWidget);

    await tester.tap(find.text('Privilege Card'));
    await tester.pumpAndSettle();
    expect(find.text('Our Product Range'), findsOneWidget);
  });

  test('WarbaEstimateParser extracts real WARBA TRADERS ESTIMATE #32198 accurately',
      () {
    const sampleOcr = '''
ESTIMATE
Name & Address ..........
SIDHIKKA ROLLING
KAKKODI SITE
Bill No : 32198
Bill Date : 14/12/2026
SalesMan : AMEEN
Total Amount 22,900.00
Total Discount 0.00
Bill Amount 22,900.00
''';
    final parsed = WarbaEstimateParser.parse(sampleOcr);
    expect(parsed.documentType, 'ESTIMATE');
    expect(parsed.billNumber, '32198');
    expect(parsed.billDateIso, '2026-12-14');
    expect(parsed.financialYear, 'FY2026-27');
    expect(parsed.salesman, 'AMEEN');
    expect(parsed.billAmountPaise, 2290000);
    expect(parsed.estimatedRewardPaise, 22900); // ₹229.00 (1%)
    expect(parsed.canonicalDuplicateKey, '32AADFW7214K1Z5__FY2026-27__EST__32198');
    expect(parsed.warnings, isNotEmpty); // Honest manual verification warning
  });

  test('WarbaEstimateParser detects multi-page Continued... ESTIMATE #32468', () {
    const page1Ocr = '''
ESTIMATE
Name & Address ..........
CASH NEW
Bill No : 32468
Bill Date : 15/12/2026
SalesMan : RAFI
Continued...
''';
    final parsed = WarbaEstimateParser.parse(page1Ocr);
    expect(parsed.billNumber, '32468');
    expect(parsed.isContinuedPage, isTrue);
    expect(parsed.billAmountPaise, isNull);
    expect(
      parsed.warnings.any((w) => w.contains('Continued...')),
      isTrue,
    );
  });

  testWidgets('AnimatedInvoiceScannerFrame toggles idle vs scanning state cleanly',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: Scaffold(
            body: AnimatedInvoiceScannerFrame(
              isScanning: true,
              onScanTap: () {},
            ),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 250));
    expect(find.text('Reading invoice with ML Kit OCR...'), findsOneWidget);
  });

  test('MotionQuality exposes all 3 adaptive tiers', () {
    expect(MotionQuality.values.length, 3);
  });
}
