import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

class PrivilegeCardPdfData {
  final String fullName;
  final String designation;
  final String memberId;
  final String dateOfBirth;
  final String bloodGroup;
  final String issuedOn;
  final String validTill;
  final String branchAddress;
  final String contactPhones;
  final String verifyUrl;
  final String photoUrl;

  const PrivilegeCardPdfData({
    required this.fullName,
    required this.designation,
    required this.memberId,
    required this.dateOfBirth,
    required this.bloodGroup,
    required this.issuedOn,
    required this.validTill,
    required this.branchAddress,
    required this.contactPhones,
    required this.verifyUrl,
    this.photoUrl = '',
  });
}

class PrivilegeCardPdfGenerator {
  static const _obsidian = PdfColor.fromInt(0xFF14090B);
  static const _maroonDark = PdfColor.fromInt(0xFF5A050C);
  static const _crimson = PdfColor.fromInt(0xFFCC0012);
  static const _crimsonBright = PdfColor.fromInt(0xFFE10615);
  static const _inkPrimary = PdfColor.fromInt(0xFF111827);
  static const _inkSecondary = PdfColor.fromInt(0xFF475569);
  static const _inkMuted = PdfColor.fromInt(0xFF64748B);
  static const _surfaceTile = PdfColor.fromInt(0xFFF8FAFC);
  static const _border = PdfColor.fromInt(0xFFE2E8F0);
  static const _softRed = PdfColor.fromInt(0xFFFDF2F3);

  static const _warbaEmblemSvg = '''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="56" fill="#7B131E"/>
  <path d="M60 16 L100 54 L100 78 L60 40 L20 78 L20 54 Z" fill="#FFFFFF"/>
  <path d="M60 58 L94 91 L94 98 L60 65 L26 98 L26 91 Z" fill="#FFFFFF"/>
  <path d="M60 72 L86 98 L86 104 L34 104 L34 98 Z" fill="#FFFFFF"/>
</svg>
''';

  static const _iconUserSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#CC0012"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6z" fill="#CC0012"/></svg>';

  static const _iconCalendarSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="#CC0012" stroke-width="2.2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="#CC0012" stroke-width="2.2" stroke-linecap="round"/></svg>';

  static const _iconBloodSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2.5C12 2.5 5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" fill="#CC0012"/><path d="M12 11.5v5M9.5 14h5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>';

  static const _iconPhoneSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#E10615"/><path d="M9.2 6.8c-.3-.7-1-.9-1.6-.6l-1.3.7c-.6.3-.9 1-.7 1.7 1 3.7 3.9 6.6 7.6 7.6.7.2 1.4-.1 1.7-.7l.7-1.3c.3-.6.1-1.3-.6-1.6l-1.9-.8c-.5-.2-1.1-.1-1.5.3l-.5.6a7.7 7.7 0 0 1-3.4-3.4l.6-.5c.4-.4.5-1 .3-1.5l-.4-1.5z" fill="#FFFFFF"/></svg>';

  static const _iconWrenchBadgeSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.5" fill="#CC0012" stroke="#FFFFFF" stroke-width="2.2"/><path d="M18.8 10.6a3.4 3.4 0 0 1-4.3 4.3l-4.2 4.2a1.2 1.2 0 0 1-1.7-1.7l4.2-4.2a3.4 3.4 0 0 1 4.3-4.3l-1.6 1.6 1.7 1.7 1.6-1.6z" fill="#FFFFFF"/></svg>';

  static const _productRange = <(String, String)>[
    (
      'Electrical',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z" fill="#CC0012"/></svg>'
    ),
    (
      'Lighting',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 4a6 6 0 0 1 6 6v2H6v-2a6 6 0 0 1 6-6zm-3 10h6a3 3 0 0 1-6 0zM12 2v2" fill="#CC0012"/></svg>'
    ),
    (
      'Paint, Putty,\nTile gum',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="4" y="4" width="13" height="6" rx="1.5" fill="#CC0012"/><path d="M17 7h2v5h-7v8h-2v-9h7V7z" fill="#CC0012"/></svg>'
    ),
    (
      'Plumbing',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 6.5a4 4 0 0 1-5 5l-5.5 5.5a1.5 1.5 0 1 1-2.1-2.1L11.9 9.4a4 4 0 0 1 5-5l-2 2 2.1 2.1 2-2z" fill="#1E293B"/></svg>'
    ),
    (
      'Water tank',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 4L4 10v10h16V10l-8-6zm0 6.5c1.5 1.8 2.5 3.1 2.5 4.3a2.5 2.5 0 0 1-5 0c0-1.2 1-2.5 2.5-4.3z" fill="#1E293B"/></svg>'
    ),
    (
      'Sanitary',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M6 12V6a2 2 0 0 1 4 0v1h-2V6a.5.5 0 0 0-1 0v6h13v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2h2z" fill="#1E293B"/></svg>'
    ),
    (
      'CP fittings',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 11h14v3H5v-3zm3-5h2v12H8V6zm6 0h2v12h-2V6z" fill="#1E293B"/></svg>'
    ),
    (
      'Hardware',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l2.1-2.1a4 4 0 0 1-5.4 5.4l-6.6 6.6a1.5 1.5 0 0 1-2.1-2.1l6.6-6.6a4 4 0 0 1 5.4-5.4l-3 1.2z" fill="#1E293B"/></svg>'
    ),
    (
      'Locks',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v10H5V10h2zm2 0h6V7a3 3 0 0 0-6 0v3z" fill="#1E293B"/></svg>'
    ),
    (
      'Tools',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 5h6v2h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4V5zm2 2h2V6.5h-2V7zm-5 5v6h12v-6H6z" fill="#1E293B"/></svg>'
    ),
    (
      'Hand tools',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20 7.5a4.5 4.5 0 0 1-6.2 4.1l-6.4 6.4a1.6 1.6 0 1 1-2.3-2.3l6.4-6.4A4.5 4.5 0 0 1 15.6 3l-2.3 2.3 2.4 2.4L18 5.4c1.2.4 2 1.2 2 2.1z" fill="#1E293B"/></svg>'
    ),
  ];

  static Future<Uint8List?> _resolvePhotoBytes(String photoUrl) async {
    final trimmed = photoUrl.trim();
    if (trimmed.isEmpty) return null;
    try {
      if (trimmed.startsWith('data:image') && trimmed.contains(',')) {
        return base64Decode(trimmed.split(',').last);
      }
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        final client = HttpClient()
          ..connectionTimeout = const Duration(seconds: 6);
        try {
          final request = await client.getUrl(Uri.parse(trimmed));
          final response = await request.close();
          if (response.statusCode == 200) {
            final chunks = await response.toList();
            final total = chunks.fold<int>(0, (sum, c) => sum + c.length);
            final out = Uint8List(total);
            var offset = 0;
            for (final c in chunks) {
              out.setRange(offset, offset + c.length, c);
              offset += c.length;
            }
            return out;
          }
        } finally {
          client.close(force: true);
        }
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  /// Generates a 2-page vertical CR80 (54 x 85.6 mm) PDF from ultra-high-res
  /// pixel-exact captures of the Front & Back Flutter Privilege Card widgets.
  static Future<File> generateCr80PdfFromImages({
    required Uint8List frontPng,
    required Uint8List backPng,
    required String memberId,
  }) async {
    final doc = pw.Document(
      title: 'WARBA TRADERS Privilege Card — $memberId',
      author: 'WARBA TRADERS',
    );
    final cr80 = PdfPageFormat(
      54 * PdfPageFormat.mm,
      85.6 * PdfPageFormat.mm,
      marginAll: 0,
    );
    final frontImg = pw.MemoryImage(frontPng);
    final backImg = pw.MemoryImage(backPng);

    doc.addPage(
      pw.Page(
        pageFormat: cr80,
        build: (_) => pw.FullPage(
          ignoreMargins: true,
          child: pw.Image(frontImg, fit: pw.BoxFit.fill),
        ),
      ),
    );
    doc.addPage(
      pw.Page(
        pageFormat: cr80,
        build: (_) => pw.FullPage(
          ignoreMargins: true,
          child: pw.Image(backImg, fit: pw.BoxFit.fill),
        ),
      ),
    );

    final bytes = await doc.save();
    final dir = await getTemporaryDirectory();
    final safeId = memberId.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '_');
    final file = File('${dir.path}/${safeId}_Privilege_Card.pdf');
    await file.writeAsBytes(bytes, flush: true);
    return file;
  }

  /// Generates a clean, print-ready 2-page vertical CR80 (54 x 85.6 mm) Privilege Card PDF
  /// matching the on-screen WARBA TRADERS Privilege Card design.
  static Future<File> generateCr80Pdf(PrivilegeCardPdfData card) async {
    final doc = pw.Document(
      title: 'WARBA TRADERS Privilege Card — ${card.memberId}',
      author: 'WARBA TRADERS',
    );

    final cr80 = PdfPageFormat(
      54 * PdfPageFormat.mm,
      85.6 * PdfPageFormat.mm,
      marginAll: 0,
    );

    final photoBytes = await _resolvePhotoBytes(card.photoUrl);
    pw.MemoryImage? photoImage;
    if (photoBytes != null && photoBytes.isNotEmpty) {
      try {
        photoImage = pw.MemoryImage(photoBytes);
      } catch (_) {
        photoImage = null;
      }
    }

    final initials = card.fullName
        .trim()
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s[0].toUpperCase())
        .join();

    // ---------------------------------------------------------
    // PAGE 1: FRONT SIDE
    // ---------------------------------------------------------
    doc.addPage(
      pw.Page(
        pageFormat: cr80,
        build: (context) {
          return pw.Container(
            width: cr80.width,
            height: cr80.height,
            color: PdfColors.white,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.stretch,
              children: [
                // Dark Obsidian-Crimson Header
                pw.Container(
                  padding: const pw.EdgeInsets.fromLTRB(10, 9, 10, 8),
                  decoration: const pw.BoxDecoration(
                    gradient: pw.LinearGradient(
                      begin: pw.Alignment.topLeft,
                      end: pw.Alignment.bottomRight,
                      colors: [_maroonDark, _obsidian],
                    ),
                    border: pw.Border(
                      bottom: pw.BorderSide(color: _crimsonBright, width: 2.2),
                    ),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.center,
                    children: [
                      pw.SvgImage(
                        svg: _warbaEmblemSvg,
                        width: 21,
                        height: 21,
                      ),
                      pw.SizedBox(width: 6),
                      pw.Expanded(
                        child: pw.Column(
                          crossAxisAlignment: pw.CrossAxisAlignment.start,
                          children: [
                            pw.Text(
                              'WARBA',
                              style: pw.TextStyle(
                                color: PdfColors.white,
                                fontSize: 10.5,
                                fontWeight: pw.FontWeight.bold,
                              ),
                            ),
                            pw.Text(
                              'TRADERS',
                              style: const pw.TextStyle(
                                color: PdfColors.grey300,
                                fontSize: 6.8,
                                letterSpacing: 1.2,
                              ),
                            ),
                            pw.SizedBox(height: 1),
                            pw.Text(
                              card.branchAddress,
                              maxLines: 1,
                              style: const pw.TextStyle(
                                color: PdfColors.grey400,
                                fontSize: 4.8,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                pw.SizedBox(height: 8),

                // Circular Portrait Ring + Plumber Wrench Badge
                pw.Center(
                  child: pw.SizedBox(
                    width: 52,
                    height: 52,
                    child: pw.Stack(
                      children: [
                        pw.Center(
                          child: pw.Container(
                            width: 48,
                            height: 48,
                            padding: const pw.EdgeInsets.all(2),
                            decoration: pw.BoxDecoration(
                              shape: pw.BoxShape.circle,
                              color: _softRed,
                              border: pw.Border.all(
                                color: _crimson,
                                width: 1.8,
                              ),
                            ),
                            child: photoImage != null
                                ? pw.ClipOval(
                                    child: pw.Image(
                                      photoImage,
                                      fit: pw.BoxFit.cover,
                                      width: 44,
                                      height: 44,
                                    ),
                                  )
                                : pw.Center(
                                    child: pw.Text(
                                      initials.isEmpty ? 'WT' : initials,
                                      style: pw.TextStyle(
                                        color: _maroonDark,
                                        fontSize: 16,
                                        fontWeight: pw.FontWeight.bold,
                                      ),
                                    ),
                                  ),
                          ),
                        ),
                        pw.Positioned(
                          right: 1,
                          bottom: 1,
                          child: pw.SvgImage(
                            svg: _iconWrenchBadgeSvg,
                            width: 15,
                            height: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                pw.SizedBox(height: 5),

                // Full Name & Designation
                pw.Padding(
                  padding: const pw.EdgeInsets.symmetric(horizontal: 8),
                  child: pw.Text(
                    card.fullName,
                    textAlign: pw.TextAlign.center,
                    maxLines: 1,
                    style: pw.TextStyle(
                      fontSize: 10.5,
                      fontWeight: pw.FontWeight.bold,
                      color: _inkPrimary,
                    ),
                  ),
                ),
                pw.SizedBox(height: 1.5),
                pw.Text(
                  card.designation,
                  textAlign: pw.TextAlign.center,
                  style: pw.TextStyle(
                    fontSize: 6.4,
                    fontWeight: pw.FontWeight.bold,
                    color: _inkSecondary,
                  ),
                ),

                pw.SizedBox(height: 5),

                // Safe-radius Crimson Privilege Card Pill (radius <= height/2)
                pw.Center(
                  child: pw.Container(
                    width: 112,
                    height: 13.5,
                    decoration: pw.BoxDecoration(
                      gradient: const pw.LinearGradient(
                        colors: [_crimsonBright, _maroonDark],
                      ),
                      borderRadius: pw.BorderRadius.circular(6.5),
                    ),
                    alignment: pw.Alignment.center,
                    child: pw.Text(
                      'Privilege Card',
                      style: pw.TextStyle(
                        color: PdfColors.white,
                        fontSize: 6.6,
                        fontWeight: pw.FontWeight.bold,
                      ),
                    ),
                  ),
                ),

                pw.Spacer(),

                // Member Details + Vector QR Code
                pw.Padding(
                  padding: const pw.EdgeInsets.symmetric(horizontal: 9),
                  child: pw.Row(
                    crossAxisAlignment: pw.CrossAxisAlignment.center,
                    children: [
                      pw.Expanded(
                        child: pw.Column(
                          crossAxisAlignment: pw.CrossAxisAlignment.start,
                          children: [
                            _pdfField(_iconUserSvg, 'Member ID', card.memberId),
                            pw.SizedBox(height: 4.5),
                            _pdfField(
                              _iconCalendarSvg,
                              'Date of Birth',
                              card.dateOfBirth,
                            ),
                            pw.SizedBox(height: 4.5),
                            pw.Row(
                              crossAxisAlignment: pw.CrossAxisAlignment.center,
                              children: [
                                pw.SvgImage(
                                  svg: _iconBloodSvg,
                                  width: 8,
                                  height: 8,
                                ),
                                pw.SizedBox(width: 4),
                                pw.Column(
                                  crossAxisAlignment:
                                      pw.CrossAxisAlignment.start,
                                  children: [
                                    pw.Text(
                                      'Blood Group',
                                      style: const pw.TextStyle(
                                        fontSize: 4.6,
                                        color: _inkMuted,
                                      ),
                                    ),
                                    pw.SizedBox(height: 1.5),
                                    pw.Container(
                                      height: 9,
                                      padding: const pw.EdgeInsets.symmetric(
                                        horizontal: 5,
                                      ),
                                      alignment: pw.Alignment.center,
                                      decoration: pw.BoxDecoration(
                                        borderRadius:
                                            pw.BorderRadius.circular(4.2),
                                        border: pw.Border.all(
                                          color: _crimson,
                                          width: 0.7,
                                        ),
                                      ),
                                      child: pw.Text(
                                        card.bloodGroup,
                                        style: pw.TextStyle(
                                          fontSize: 5.5,
                                          fontWeight: pw.FontWeight.bold,
                                          color: _crimson,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      pw.SizedBox(width: 6),
                      pw.Container(
                        padding: const pw.EdgeInsets.all(3.5),
                        decoration: pw.BoxDecoration(
                          color: PdfColors.white,
                          borderRadius: pw.BorderRadius.circular(6),
                          border: pw.Border.all(color: _crimson, width: 0.9),
                        ),
                        child: pw.BarcodeWidget(
                          barcode: pw.Barcode.qrCode(),
                          data: card.verifyUrl,
                          width: 42,
                          height: 42,
                          drawText: false,
                        ),
                      ),
                    ],
                  ),
                ),

                pw.Spacer(),

                // Footer Dates
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4.5,
                  ),
                  decoration: const pw.BoxDecoration(
                    border: pw.Border(
                      top: pw.BorderSide(color: _border, width: 0.6),
                    ),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Text(
                        'Issued: ${card.issuedOn}',
                        style: pw.TextStyle(
                          fontSize: 4.9,
                          fontWeight: pw.FontWeight.bold,
                          color: _inkPrimary,
                        ),
                      ),
                      pw.Text(
                        'Valid: ${card.validTill}',
                        style: pw.TextStyle(
                          fontSize: 4.9,
                          fontWeight: pw.FontWeight.bold,
                          color: _inkPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                pw.Container(
                  height: 4,
                  decoration: const pw.BoxDecoration(
                    gradient: pw.LinearGradient(
                      colors: [_obsidian, _crimsonBright],
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );

    // ---------------------------------------------------------
    // PAGE 2: BACK SIDE
    // ---------------------------------------------------------
    doc.addPage(
      pw.Page(
        pageFormat: cr80,
        build: (context) {
          return pw.Container(
            width: cr80.width,
            height: cr80.height,
            color: PdfColors.white,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.stretch,
              children: [
                pw.Container(
                  padding: const pw.EdgeInsets.fromLTRB(9, 9, 9, 8),
                  decoration: const pw.BoxDecoration(
                    gradient: pw.LinearGradient(
                      begin: pw.Alignment.topLeft,
                      end: pw.Alignment.bottomRight,
                      colors: [_maroonDark, _obsidian],
                    ),
                    border: pw.Border(
                      bottom: pw.BorderSide(color: _crimsonBright, width: 2.2),
                    ),
                  ),
                  child: pw.Column(
                    children: [
                      pw.Text(
                        'WARBA TRADERS',
                        style: pw.TextStyle(
                          color: PdfColors.white,
                          fontSize: 9.5,
                          fontWeight: pw.FontWeight.bold,
                          letterSpacing: 0.6,
                        ),
                      ),
                      pw.SizedBox(height: 1.5),
                      pw.Text(
                        card.branchAddress,
                        style: const pw.TextStyle(
                          color: PdfColors.grey300,
                          fontSize: 5,
                        ),
                      ),
                    ],
                  ),
                ),
                pw.SizedBox(height: 7),
                // Safe-radius Our Product Range Pill (radius <= height/2)
                pw.Center(
                  child: pw.Container(
                    width: 84,
                    height: 13,
                    alignment: pw.Alignment.center,
                    decoration: pw.BoxDecoration(
                      color: _crimson,
                      borderRadius: pw.BorderRadius.circular(6),
                    ),
                    child: pw.Text(
                      'Our Product Range',
                      style: pw.TextStyle(
                        color: PdfColors.white,
                        fontSize: 6.1,
                        fontWeight: pw.FontWeight.bold,
                      ),
                    ),
                  ),
                ),
                pw.SizedBox(height: 7),
                pw.Expanded(
                  child: pw.Padding(
                    padding: const pw.EdgeInsets.symmetric(horizontal: 7),
                    child: pw.Wrap(
                      spacing: 4,
                      runSpacing: 4,
                      alignment: pw.WrapAlignment.center,
                      children: _productRange.map((entry) {
                        return pw.Container(
                          width: 43,
                          height: 31.5,
                          padding: const pw.EdgeInsets.all(3),
                          decoration: pw.BoxDecoration(
                            color: _surfaceTile,
                            borderRadius: pw.BorderRadius.circular(5),
                            border: pw.Border.all(color: _border, width: 0.6),
                          ),
                          child: pw.Column(
                            mainAxisAlignment: pw.MainAxisAlignment.center,
                            children: [
                              pw.SvgImage(
                                svg: entry.$2,
                                width: 10.5,
                                height: 10.5,
                              ),
                              pw.SizedBox(height: 2.5),
                              pw.Text(
                                entry.$1,
                                textAlign: pw.TextAlign.center,
                                style: pw.TextStyle(
                                  fontSize: 4.4,
                                  fontWeight: pw.FontWeight.bold,
                                  color: _inkPrimary,
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 7,
                  ),
                  decoration: const pw.BoxDecoration(
                    gradient: pw.LinearGradient(
                      colors: [_maroonDark, _obsidian],
                    ),
                    border: pw.Border(
                      top: pw.BorderSide(color: _crimsonBright, width: 1.8),
                    ),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.center,
                    children: [
                      pw.SvgImage(
                        svg: _iconPhoneSvg,
                        width: 11,
                        height: 11,
                      ),
                      pw.SizedBox(width: 5),
                      pw.Text(
                        card.contactPhones,
                        textAlign: pw.TextAlign.center,
                        style: pw.TextStyle(
                          color: PdfColors.white,
                          fontSize: 6.4,
                          fontWeight: pw.FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );

    final bytes = await doc.save();
    final dir = await getTemporaryDirectory();
    final safeId = card.memberId.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '_');
    final file = File('${dir.path}/${safeId}_Privilege_Card.pdf');
    await file.writeAsBytes(bytes, flush: true);
    return file;
  }

  static pw.Widget _pdfField(String iconSvg, String label, String value) {
    return pw.Row(
      crossAxisAlignment: pw.CrossAxisAlignment.center,
      children: [
        pw.SvgImage(svg: iconSvg, width: 8, height: 8),
        pw.SizedBox(width: 4),
        pw.Expanded(
          child: pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(
                label,
                style: const pw.TextStyle(fontSize: 4.6, color: _inkMuted),
              ),
              pw.Text(
                value,
                maxLines: 1,
                style: pw.TextStyle(
                  fontSize: 6.1,
                  fontWeight: pw.FontWeight.bold,
                  color: _inkPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
