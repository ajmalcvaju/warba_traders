import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:image_picker/image_picker.dart';
import '../../../app/theme.dart';
import '../../../core/data/dev_fixtures.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';
import '../domain/warba_estimate_parser.dart';

class _AttachedBillPage {
  final String name;
  final String path;
  final Uint8List bytes;
  final String dataUrl;
  final String contentHash;

  const _AttachedBillPage({
    required this.name,
    required this.path,
    required this.bytes,
    required this.dataUrl,
    required this.contentHash,
  });
}

class UploadBillScreen extends ConsumerStatefulWidget {
  const UploadBillScreen({super.key});

  @override
  ConsumerState<UploadBillScreen> createState() => _UploadBillScreenState();
}

class _UploadBillScreenState extends ConsumerState<UploadBillScreen> {
  final _billNoCtrl = TextEditingController();
  final _billDateCtrl = TextEditingController();
  final _salesmanCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  final _picker = ImagePicker();

  final List<_AttachedBillPage> _pages = [];
  bool _isScanning = false;
  bool _submitting = false;
  ParsedEstimateBill? _parsedBill;
  String _lastRawOcr = '';
  String _ocrFingerprint = '';

  /// Fast deterministic 64-bit FNV-1a hex fingerprint for image bytes or OCR text.
  String _fnv1aHex(List<int> bytes) {
    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    for (var i = 0; i < bytes.length; i++) {
      h1 ^= bytes[i];
      h1 = (h1 * 0x01000193) & 0xFFFFFFFF;
      h2 ^= bytes[bytes.length - 1 - i];
      h2 = (h2 * 0x85ebca6b) & 0xFFFFFFFF;
    }
    return '${h1.toRadixString(16).padLeft(8, '0')}${h2.toRadixString(16).padLeft(8, '0')}';
  }

  @override
  void dispose() {
    _billNoCtrl.dispose();
    _billDateCtrl.dispose();
    _salesmanCtrl.dispose();
    _amountCtrl.dispose();
    super.dispose();
  }

  Future<void> _captureCameraPage() async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.camera,
        imageQuality: 92,
        maxWidth: 2000,
      );
      if (picked == null) return;
      await _addPickedFiles([picked]);
    } catch (_) {
      if (!mounted) return;
      showWarbaPopupDialog(
        context,
        title: 'Camera Unavailable',
        message: 'Could not open the camera. Please check permissions or pick images from Gallery.',
        icon: Icons.camera_alt_outlined,
      );
    }
  }

  Future<void> _pickMultipleGalleryPages() async {
    try {
      final pickedList = await _picker.pickMultiImage(
        imageQuality: 92,
        maxWidth: 2000,
      );
      if (pickedList.isEmpty) return;
      await _addPickedFiles(pickedList);
    } catch (_) {
      if (!mounted) return;
      showWarbaPopupDialog(
        context,
        title: 'Gallery Unavailable',
        message: 'Could not open photo gallery. Please check storage permissions and try again.',
        icon: Icons.photo_library_outlined,
      );
    }
  }

  /// 2D geometric extractor using ML Kit bounding boxes so tilted ESTIMATE photos
  /// accurately match left labels ("Bill No", "Bill Date", "SalesMan", "Bill Amount")
  /// with their right-hand values ("32292", "14/12/2026", "RAFI", "8,800.00").
  Map<String, String> _extractSpatialBillFields(RecognizedText recognized) {
    final allLines = <TextLine>[];
    for (final block in recognized.blocks) {
      allLines.addAll(block.lines);
    }
    if (allLines.isEmpty) return const {};

    String? findRightValue({
      required RegExp labelPattern,
      required RegExp valuePattern,
      RegExp? rejectPattern,
    }) {
      for (final label in allLines) {
        final labelText = label.text.trim();
        if (!labelPattern.hasMatch(labelText)) continue;

        // 1. Check if the value is already on the exact same ML Kit line
        final afterLabel = labelText.replaceFirst(labelPattern, '').trim();
        final sameLineMatch = valuePattern.firstMatch(afterLabel);
        if (sameLineMatch != null) {
          final v = (sameLineMatch.group(1) ?? sameLineMatch.group(0))!.trim();
          if (v.isNotEmpty &&
              (rejectPattern == null || !rejectPattern.hasMatch(v))) {
            return v;
          }
        }

        // 2. Otherwise search spatially to the right of the label bounding box
        final labelBox = label.boundingBox;
        final labelCy = labelBox.center.dy;
        final maxDy = (labelBox.height * 2.4).clamp(32.0, 120.0);

        TextLine? bestLine;
        String? bestVal;
        double bestScore = double.infinity;

        for (final cand in allLines) {
          if (identical(cand, label)) continue;
          final cBox = cand.boundingBox;
          if (cBox.center.dx <= labelBox.left) continue;
          final dy = (cBox.center.dy - labelCy).abs();
          if (dy > maxDy) continue;

          final m = valuePattern.firstMatch(cand.text.trim());
          if (m == null) continue;
          final val = (m.group(1) ?? m.group(0))!.trim();
          if (val.isEmpty) continue;
          if (rejectPattern != null && rejectPattern.hasMatch(val)) continue;

          final dx = (cBox.left - labelBox.right).abs();
          final score = (dy * 3.0) + (dx * 0.25);
          if (score < bestScore) {
            bestScore = score;
            bestLine = cand;
            bestVal = val;
          }
        }
        if (bestLine != null && bestVal != null) return bestVal;
      }
      return null;
    }

    final result = <String, String>{};

    final billNo = findRightValue(
      labelPattern: RegExp(r'B[i1l]{1,3}\s*N[o0]\.?', caseSensitive: false),
      valuePattern: RegExp(r'[:;\-\|]?\s*([A-Z0-9\/\-]*\d[A-Z0-9\/\-]{2,15})',
          caseSensitive: false),
    );
    if (billNo != null) result['billNo'] = billNo;

    final billDate = findRightValue(
      labelPattern: RegExp(r'B[i1l]{1,3}\s*Date', caseSensitive: false),
      valuePattern: RegExp(r'(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})'),
    );
    if (billDate != null) result['billDate'] = billDate.replaceAll('.', '/');

    final salesman = findRightValue(
      labelPattern: RegExp(r'Sales\s*M[ae]n', caseSensitive: false),
      valuePattern: RegExp(r'[:;\-\|]?\s*([A-Za-z][A-Za-z\s\.]{1,24})'),
      rejectPattern: RegExp(
        r'^(QTY|UNIT|PRICE|DISC|NETAMT|AMOUNT|PARTICULAR|BILL|DATE)$',
        caseSensitive: false,
      ),
    );
    if (salesman != null) result['salesman'] = salesman.trim();

    final billAmount = findRightValue(
      labelPattern: RegExp(r'B[i1l]{1,3}\s*Am(?:oun)?t', caseSensitive: false),
      valuePattern: RegExp(r'([\d,]+\.\d{2}|\d[\d,]{1,})'),
    );
    if (billAmount != null) result['billAmount'] = billAmount;

    return result;
  }

  /// Reconstructs horizontal reading order from ML Kit bounding boxes so two-column
  /// ESTIMATE slips ("Bill No" on left + ": 32292" on right) stay on the same text line.
  String _extractRowOrderedOcrText(RecognizedText recognized) {
    final allLines = <TextLine>[];
    for (final block in recognized.blocks) {
      allLines.addAll(block.lines);
    }
    if (allLines.isEmpty) return recognized.text;

    allLines.sort(
      (a, b) => a.boundingBox.center.dy.compareTo(b.boundingBox.center.dy),
    );

    final rows = <List<TextLine>>[];
    for (final line in allLines) {
      final cy = line.boundingBox.center.dy;
      final h = line.boundingBox.height.clamp(12.0, 90.0);
      if (rows.isEmpty) {
        rows.add([line]);
        continue;
      }
      final lastRow = rows.last;
      final lastCy = lastRow
              .map((l) => l.boundingBox.center.dy)
              .reduce((a, b) => a + b) /
          lastRow.length;
      if ((cy - lastCy).abs() <= h * 1.15) {
        lastRow.add(line);
      } else {
        rows.add([line]);
      }
    }

    final buf = StringBuffer();
    for (final row in rows) {
      row.sort((a, b) => a.boundingBox.left.compareTo(b.boundingBox.left));
      buf.writeln(row.map((l) => l.text.trim()).join('  '));
    }
    buf.writeln(recognized.text);
    return buf.toString();
  }

  Future<void> _addPickedFiles(List<XFile> files) async {
    setState(() => _isScanning = true);
    final newPages = <_AttachedBillPage>[];
    final combinedOcrBuffer = StringBuffer();
    final spatialMerged = <String, String>{};

    for (final file in files) {
      if (_pages.length + newPages.length >= 6) break; // Cap at 6 pages per bill
      final bytes = await file.readAsBytes();
      newPages.add(
        _AttachedBillPage(
          name: file.name,
          path: file.path,
          bytes: bytes,
          dataUrl: 'data:image/jpeg;base64,${base64Encode(bytes)}',
          contentHash: _fnv1aHex(bytes),
        ),
      );
    }

    if (mounted) {
      setState(() {
        _pages.addAll(newPages);
      });
    }

    // Run free on-device Google ML Kit OCR across all newly attached pages
    try {
      final recognizer = TextRecognizer(script: TextRecognitionScript.latin);
      try {
        for (final page in newPages) {
          final inputImage = InputImage.fromFilePath(page.path);
          final recognized = await recognizer.processImage(inputImage);
          final spatial = _extractSpatialBillFields(recognized);
          spatial.forEach((k, v) {
            if (v.isNotEmpty) spatialMerged[k] = v;
          });
          combinedOcrBuffer.writeln(_extractRowOrderedOcrText(recognized));
        }
      } finally {
        await recognizer.close();
      }

      final rawOcr = combinedOcrBuffer.toString();
      final parsed = WarbaEstimateParser.parse(rawOcr);

      // Combine 2D spatial extraction (primary) with regex parser (fallback)
      final detectedBillNo = (spatialMerged['billNo']?.isNotEmpty ?? false)
          ? spatialMerged['billNo']!
          : (parsed.billNumber ?? '');
      final detectedDate = (spatialMerged['billDate']?.isNotEmpty ?? false)
          ? spatialMerged['billDate']!
          : (parsed.billDateRaw ?? '');
      final detectedSalesman = (spatialMerged['salesman']?.isNotEmpty ?? false)
          ? spatialMerged['salesman']!
          : (parsed.salesman ?? '');

      double? detectedAmount;
      if ((spatialMerged['billAmount'] ?? '').isNotEmpty) {
        detectedAmount = double.tryParse(
          spatialMerged['billAmount']!.replaceAll(RegExp(r'[₹,\s]'), ''),
        );
      }
      if ((detectedAmount == null || detectedAmount <= 0) &&
          parsed.billAmountPaise != null &&
          parsed.billAmountPaise! > 0) {
        detectedAmount = parsed.billAmountPaise! / 100.0;
      }

      final normOcrForFp = rawOcr
          .toUpperCase()
          .replaceAll(RegExp(r'[^A-Z0-9]'), '');
      final ocrFp = normOcrForFp.length >= 24
          ? _fnv1aHex(utf8.encode(normOcrForFp))
          : '';

      // Instant app-side duplicate rejection based on OCR-captured content & image hash
      final existingBills = ref.read(liveBillsProvider).valueOrNull ?? const [];
      final dupCheck = await WarbaLiveActions.checkDuplicateBill(
        typedBillNumber: '',
        ocrBillNumber: detectedBillNo,
        ocrFingerprint: ocrFp,
        imageHashes: newPages.map((p) => p.contentHash).toList(),
        existingUserBills: existingBills,
      );

      if (mounted && dupCheck.isDuplicate) {
        setState(() {
          for (final p in newPages) {
            _pages.remove(p);
          }
          if (_pages.isEmpty) {
            _billNoCtrl.clear();
            _billDateCtrl.clear();
            _salesmanCtrl.clear();
            _amountCtrl.clear();
            _parsedBill = null;
            _lastRawOcr = '';
            _ocrFingerprint = '';
          }
          _isScanning = false;
        });
        await showWarbaPopupDialog(
          context,
          title: 'Duplicate Bill Rejected',
          message: dupCheck.reason ??
              'This purchase bill was already uploaded or approved.',
          icon: Icons.block_rounded,
          accentColor: WarbaColors.danger,
          accentSoftColor: WarbaColors.dangerSoft,
        );
        return;
      }

      if (mounted) {
        setState(() {
          _parsedBill = ParsedEstimateBill(
            documentType: parsed.documentType,
            billNumber: detectedBillNo.isNotEmpty ? detectedBillNo : parsed.billNumber,
            billDateRaw: detectedDate.isNotEmpty ? detectedDate : parsed.billDateRaw,
            billDateIso: parsed.billDateIso,
            financialYear: parsed.financialYear,
            salesman: detectedSalesman.isNotEmpty ? detectedSalesman : parsed.salesman,
            customerLabel: parsed.customerLabel,
            totalAmountPaise: parsed.totalAmountPaise,
            totalDiscountPaise: parsed.totalDiscountPaise,
            billAmountPaise: detectedAmount != null && detectedAmount > 0
                ? (detectedAmount * 100).round()
                : parsed.billAmountPaise,
            gstin: parsed.gstin,
            isContinuedPage: parsed.isContinuedPage,
            warnings: parsed.warnings,
          );
          _lastRawOcr = rawOcr;
          _ocrFingerprint = ocrFp;
          if (detectedBillNo.isNotEmpty) {
            _billNoCtrl.text = detectedBillNo;
          }
          if (detectedDate.isNotEmpty) {
            _billDateCtrl.text = detectedDate;
          }
          if (detectedSalesman.isNotEmpty) {
            _salesmanCtrl.text = detectedSalesman;
          }
          if (detectedAmount != null && detectedAmount > 0) {
            _amountCtrl.text = detectedAmount.toStringAsFixed(2);
          }
          _isScanning = false;
        });

        if (_billNoCtrl.text.trim().isEmpty ||
            _amountCtrl.text.trim().isEmpty) {
          await showWarbaPopupDialog(
            context,
            title: 'Could Not Read Full Bill',
            message:
                'Bill No or Bill Amount could not be read clearly from the photo. Please upload a sharper, well-lit full photo of your WARBA TRADERS ESTIMATE bill.',
            icon: Icons.document_scanner_outlined,
            accentColor: WarbaColors.warning,
            accentSoftColor: WarbaColors.warningSoft,
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isScanning = false);
        await showWarbaPopupDialog(
          context,
          title: 'Bill Scan Error',
          message:
              'Could not scan text from the bill photo ($e). Please try capturing again.',
          icon: Icons.error_outline_rounded,
          accentColor: WarbaColors.danger,
          accentSoftColor: WarbaColors.dangerSoft,
        );
      }
    }
  }

  void _removePage(int index) {
    setState(() {
      _pages.removeAt(index);
      if (_pages.isEmpty) {
        _billNoCtrl.clear();
        _billDateCtrl.clear();
        _salesmanCtrl.clear();
        _amountCtrl.clear();
        _parsedBill = null;
        _lastRawOcr = '';
        _ocrFingerprint = '';
      }
    });
  }

  Future<void> _submitBill() async {
    // 1. Compulsory bill image attachment check
    if (_pages.isEmpty) {
      showWarbaPopupDialog(
        context,
        title: 'Bill Photo Required',
        message:
            'Please capture or upload at least one photo of your WARBA TRADERS ESTIMATE bill before submitting.',
        icon: Icons.add_a_photo_outlined,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
      );
      return;
    }

    // 2. Compulsory OCR-fetched Bill No & Bill Amount check
    if (_billNoCtrl.text.trim().isEmpty || _amountCtrl.text.trim().isEmpty) {
      showWarbaPopupDialog(
        context,
        title: 'Bill Details Not Detected',
        message:
            'Bill No and Bill Amount must be read automatically from your bill photo. Please remove the blurry photo and capture a clearer full ESTIMATE slip.',
        icon: Icons.document_scanner_outlined,
        accentColor: WarbaColors.warning,
        accentSoftColor: WarbaColors.warningSoft,
      );
      return;
    }

    // 3. Final app-side duplicate check (checks OCR Bill No, typed Bill No, OCR fingerprint & image hashes)
    final existingBills = ref.read(liveBillsProvider).valueOrNull ?? const [];
    final dupCheck = await WarbaLiveActions.checkDuplicateBill(
      typedBillNumber: _billNoCtrl.text.trim(),
      ocrBillNumber: _parsedBill?.billNumber ?? '',
      ocrFingerprint: _ocrFingerprint,
      imageHashes: _pages.map((p) => p.contentHash).toList(),
      existingUserBills: existingBills,
    );
    if (!mounted) return;
    if (dupCheck.isDuplicate) {
      await showWarbaPopupDialog(
        context,
        title: 'Duplicate Bill Rejected',
        message: dupCheck.reason ??
            'This bill was already submitted or approved and cannot be uploaded again.',
        icon: Icons.block_rounded,
        accentColor: WarbaColors.danger,
        accentSoftColor: WarbaColors.dangerSoft,
      );
      return;
    }

    setState(() => _submitting = true);
    final enteredAmount =
        double.tryParse(_amountCtrl.text.replaceAll(',', '').trim()) ?? 0;

    final res = await WarbaLiveActions.submitEstimateBill(
      billNumber: _billNoCtrl.text.trim(),
      billDate: _billDateCtrl.text.trim(),
      salesman: _salesmanCtrl.text.trim(),
      billAmountPaise: (enteredAmount * 100).round(),
      pageImages: _pages.map((p) => p.dataUrl).toList(),
      rawOcrText: _lastRawOcr.isNotEmpty ? _lastRawOcr : (_parsedBill?.documentType ?? 'ESTIMATE'),
      ocrBillNumber: _parsedBill?.billNumber ?? '',
      ocrBillDate: _parsedBill?.billDateRaw ?? '',
      ocrFingerprint: _ocrFingerprint,
      imageHashes: _pages.map((p) => p.contentHash).toList(),
    );

    if (!mounted) return;
    setState(() => _submitting = false);

    if (!res.ok) {
      showWarbaPopupDialog(
        context,
        title: 'Submission Failed',
        message: res.error ?? 'Could not submit bill. Please check your connection.',
        icon: Icons.error_outline_rounded,
      );
      return;
    }

    final submittedBillNo = _billNoCtrl.text.trim();
    final pageCount = _pages.length;

    // Clear form for next bill submission
    setState(() {
      _pages.clear();
      _billNoCtrl.clear();
      _billDateCtrl.clear();
      _salesmanCtrl.clear();
      _amountCtrl.clear();
      _parsedBill = null;
    });

    showWarbaPopupDialog(
      context,
      title: 'Bill Submitted Successfully',
      message:
          'ESTIMATE #$submittedBillNo ($pageCount ${pageCount == 1 ? 'page' : 'pages'}) has been sent to WARBA TRADERS for verification.',
      icon: Icons.check_circle_outline_rounded,
      accentColor: WarbaColors.success,
      accentSoftColor: WarbaColors.successSoft,
      primaryLabel: 'Done',
    );
  }

  @override
  Widget build(BuildContext context) {
    final liveBills = ref.watch(liveBillsProvider).valueOrNull ?? const [];
    final latestBill = liveBills.isNotEmpty ? liveBills.first : null;

    final enteredAmount =
        double.tryParse(_amountCtrl.text.replaceAll(',', '')) ?? 0;
    final estimatedRewardPaise = (enteredAmount * 100).round() ~/ 100;

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Upload Purchase Bill'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Center(
              child: GestureDetector(
                onTap: () => context.push('/bills/history'),
                child: const StatusPill(
                  label: 'History',
                  fg: WarbaColors.info,
                  bg: WarbaColors.infoSoft,
                ),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 110),
        children: [
          // 1% Reward Banner
          StaggeredEntrance(
            index: 0,
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF9C1624), Color(0xFF6B0F1A)],
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Row(
                children: [
                  CircleAvatar(
                    backgroundColor: Color(0xFFD9A441),
                    child: Icon(Icons.savings_outlined,
                        color: Color(0xFF3E1805), size: 20),
                  ),
                  SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'MULTI-PAGE BILL UPLOAD · 1% REWARD',
                          style: TextStyle(
                            color: Color(0xFFFCD34D),
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.7,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          '₹100 purchase = ₹1 cash reward',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          if (_isScanning) ...[
            const LinearProgressIndicator(
              color: WarbaColors.primary,
              backgroundColor: WarbaColors.primarySoft,
              minHeight: 3,
            ),
            const SizedBox(height: 10),
          ],

          // Multi-Page Capture / Gallery Action Buttons
          StaggeredEntrance(
            index: 2,
            child: Row(
              children: [
                Expanded(
                  child: AnimatedPremiumCard(
                    onTap: _captureCameraPage,
                    border: Border.all(
                      color: WarbaColors.info.withValues(alpha: 0.45),
                      width: 1.4,
                    ),
                    padding: const EdgeInsets.symmetric(
                      vertical: 14,
                      horizontal: 12,
                    ),
                    child: const Column(
                      children: [
                        Icon(Icons.camera_alt_rounded, color: WarbaColors.info),
                        SizedBox(height: 6),
                        Text(
                          '+ Capture Page',
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 13,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Tap again for Page 2, 3...',
                          style: TextStyle(
                            fontSize: 10.5,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: AnimatedPremiumCard(
                    onTap: _pickMultipleGalleryPages,
                    border: Border.all(
                      color: WarbaColors.lighting.withValues(alpha: 0.4),
                      width: 1.4,
                    ),
                    padding: const EdgeInsets.symmetric(
                      vertical: 14,
                      horizontal: 12,
                    ),
                    child: const Column(
                      children: [
                        Icon(
                          Icons.photo_library_rounded,
                          color: WarbaColors.lighting,
                        ),
                        SizedBox(height: 6),
                        Text(
                          '+ Upload Pages',
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 13,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Select multiple from gallery',
                          style: TextStyle(
                            fontSize: 10.5,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Attached Bill Pages Thumbnail Strip
          if (_pages.isNotEmpty) ...[
            const SizedBox(height: 14),
            AnimatedPremiumCard(
              padding: const EdgeInsets.all(14),
              borderRadius: BorderRadius.circular(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Attached Bill Pages (${_pages.length})',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 13.5,
                        ),
                      ),
                      TextButton.icon(
                        onPressed: () => showWarbaImagePreviewDialog(
                          context,
                          images: _pages.map((p) => MemoryImage(p.bytes)).toList(),
                          initialIndex: 0,
                          title: 'Purchase Bill Preview',
                        ),
                        style: TextButton.styleFrom(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        icon: const Icon(Icons.visibility_outlined, size: 15),
                        label: const Text(
                          'Preview',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    height: 98,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _pages.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 10),
                      itemBuilder: (context, i) {
                        final page = _pages[i];
                        return Stack(
                          children: [
                            GestureDetector(
                              onTap: () => showWarbaImagePreviewDialog(
                                context,
                                images: _pages
                                    .map((p) => MemoryImage(p.bytes))
                                    .toList(),
                                initialIndex: i,
                                title: 'Purchase Bill Preview',
                              ),
                              child: Container(
                                width: 78,
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(color: WarbaColors.border),
                                  image: DecorationImage(
                                    image: MemoryImage(page.bytes),
                                    fit: BoxFit.cover,
                                  ),
                                ),
                                alignment: Alignment.bottomCenter,
                                child: Container(
                                  width: double.infinity,
                                  padding:
                                      const EdgeInsets.symmetric(vertical: 3),
                                  decoration: BoxDecoration(
                                    color: Colors.black.withValues(alpha: 0.65),
                                    borderRadius: const BorderRadius.vertical(
                                      bottom: Radius.circular(13),
                                    ),
                                  ),
                                  child: Text(
                                    'Page ${i + 1}',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            Positioned(
                              top: 4,
                              right: 4,
                              child: GestureDetector(
                                onTap: () => _removePage(i),
                                child: Container(
                                  padding: const EdgeInsets.all(3),
                                  decoration: const BoxDecoration(
                                    color: WarbaColors.danger,
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(
                                    Icons.close_rounded,
                                    size: 13,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),

          // ESTIMATE Bill Details Form (100% Auto-Fetched from OCR · Non-Editable)
          StaggeredEntrance(
            index: 3,
            child: AnimatedPremiumCard(
              padding: const EdgeInsets.all(16),
              borderRadius: BorderRadius.circular(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'ESTIMATE Bill Details',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.w800),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: WarbaColors.surfaceMuted,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: WarbaColors.border),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.lock_outline_rounded,
                              size: 11,
                              color: WarbaColors.inkSecondary,
                            ),
                            SizedBox(width: 4),
                            Text(
                              'Auto-Filled',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: WarbaColors.inkSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _isScanning
                        ? 'Reading Bill No, Date, SalesMan & Amount from photo...'
                        : 'Auto-fetched from uploaded bill photo (non-editable). Capture a clear photo if any field is empty.',
                    style: const TextStyle(
                      fontSize: 11.5,
                      color: WarbaColors.inkSecondary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _billNoCtrl,
                          readOnly: true,
                          canRequestFocus: false,
                          enableInteractiveSelection: false,
                          decoration: const InputDecoration(
                            labelText: 'Bill No *',
                            hintText: 'Auto-detected',
                            filled: true,
                            fillColor: WarbaColors.surfaceMuted,
                            suffixIcon: Icon(
                              Icons.lock_outline_rounded,
                              size: 15,
                              color: WarbaColors.inkMuted,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: _billDateCtrl,
                          readOnly: true,
                          canRequestFocus: false,
                          enableInteractiveSelection: false,
                          decoration: const InputDecoration(
                            labelText: 'Bill Date',
                            hintText: 'Auto-detected',
                            filled: true,
                            fillColor: WarbaColors.surfaceMuted,
                            suffixIcon: Icon(
                              Icons.lock_outline_rounded,
                              size: 15,
                              color: WarbaColors.inkMuted,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _salesmanCtrl,
                          readOnly: true,
                          canRequestFocus: false,
                          enableInteractiveSelection: false,
                          decoration: const InputDecoration(
                            labelText: 'SalesMan',
                            hintText: 'Auto-detected',
                            filled: true,
                            fillColor: WarbaColors.surfaceMuted,
                            suffixIcon: Icon(
                              Icons.lock_outline_rounded,
                              size: 15,
                              color: WarbaColors.inkMuted,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: _amountCtrl,
                          readOnly: true,
                          canRequestFocus: false,
                          enableInteractiveSelection: false,
                          decoration: const InputDecoration(
                            labelText: 'Bill Amount (₹) *',
                            hintText: 'Auto-detected',
                            filled: true,
                            fillColor: WarbaColors.surfaceMuted,
                            suffixIcon: Icon(
                              Icons.lock_outline_rounded,
                              size: 15,
                              color: WarbaColors.inkMuted,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (estimatedRewardPaise > 0) ...[
                    const SizedBox(height: 12),
                    Text(
                      'Estimated 1% reward upon admin approval: ${formatInrFromPaise(estimatedRewardPaise)}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: WarbaColors.success,
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  AnimatedGradientButton(
                    label: _pages.isEmpty
                        ? 'Attach Bill Photo First'
                        : 'Submit Bill (${_pages.length} ${_pages.length == 1 ? 'Page' : 'Pages'})',
                    icon: Icons.cloud_upload_outlined,
                    loading: _submitting,
                    onPressed: _submitBill,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Live Invoice Verification Status (Only shows ACTUAL submitted bills!)
          StaggeredEntrance(
            index: 4,
            child: latestBill == null
                ? AnimatedPremiumCard(
                    padding: const EdgeInsets.all(18),
                    borderRadius: BorderRadius.circular(20),
                    child: const Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: WarbaColors.surfaceMuted,
                          child: Icon(
                            Icons.receipt_long_outlined,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'No Bills Submitted Yet',
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 14,
                                ),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'Once you submit a bill above, its live verification timeline will appear here.',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  )
                : AnimatedExpandableTile(
                    title: 'Latest Invoice Verification Status',
                    subtitle:
                        'ESTIMATE #${latestBill.billNumber} · ${latestBill.status == 'approved' ? 'Approved & Credited' : latestBill.status == 'rejected' ? 'Rejected' : 'Pending Admin Review'}',
                    initiallyExpanded: true,
                    child: AnimatedInvoiceTimeline(
                      steps: [
                        InvoiceTimelineStep(
                          title: 'Bill submitted',
                          subtitle:
                              'ESTIMATE #${latestBill.billNumber} · ${formatInrFromPaise(latestBill.billAmountPaise)}',
                          completed: true,
                        ),
                        InvoiceTimelineStep(
                          title: latestBill.status == 'rejected'
                              ? 'Verification rejected'
                              : latestBill.status == 'approved'
                                  ? 'Verified by WARBA TRADERS'
                                  : 'Pending verification · Under review',
                          subtitle: 'Manual counter check at Pullaloor branch',
                          completed: latestBill.status == 'approved',
                          active: latestBill.status == 'pending_review',
                          error: latestBill.status == 'rejected',
                        ),
                        InvoiceTimelineStep(
                          title: 'Approved & Reward credited',
                          subtitle: latestBill.status == 'approved'
                              ? '+${formatInrFromPaise(latestBill.rewardPaise)} credited to your wallet'
                              : '1% cash reward credited upon approval',
                          completed: latestBill.status == 'approved',
                        ),
                      ],
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
