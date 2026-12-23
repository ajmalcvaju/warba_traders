/// Deterministic parser for real WARBA TRADERS ESTIMATE purchase bills
/// calibrated against the 6 supplied samples (Bill Nos 32198, 32292, 32310,
/// 32468 p1/p2, 32477) and real mobile camera ML Kit OCR outputs.
///
/// Important: Actual ESTIMATE bills do NOT print a WARBA TRADERS header or GSTIN,
/// so mobile OCR extraction is always treated as untrusted input requiring
/// administrator verification before crediting loyalty rewards.
class ParsedEstimateBill {
  final String documentType; // ESTIMATE | TAX_INVOICE | UNKNOWN
  final String? billNumber;
  final String? billDateRaw;
  final String? billDateIso;
  final String? financialYear;
  final String? salesman;
  final String? customerLabel;
  final int? totalAmountPaise;
  final int? totalDiscountPaise;
  final int? billAmountPaise;
  final String? gstin;
  final bool isContinuedPage;
  final List<String> warnings;

  const ParsedEstimateBill({
    required this.documentType,
    this.billNumber,
    this.billDateRaw,
    this.billDateIso,
    this.financialYear,
    this.salesman,
    this.customerLabel,
    this.totalAmountPaise,
    this.totalDiscountPaise,
    this.billAmountPaise,
    this.gstin,
    this.isContinuedPage = false,
    this.warnings = const [],
  });

  int get estimatedRewardPaise {
    final amt = billAmountPaise;
    if (amt == null || amt <= 0) return 0;
    return amt ~/ 100; // 1% = ₹100 eligible purchase -> ₹1 cash reward
  }

  String? get canonicalDuplicateKey {
    if (billNumber == null || billNumber!.isEmpty) return null;
    final cleanNo =
        billNumber!.replaceAll(RegExp(r'[^A-Za-z0-9]'), '').toUpperCase();
    final fy = financialYear ?? 'FY_UNKNOWN';
    final g = (gstin ?? '32AADFW7214K1Z5').toUpperCase();
    final series = documentType == 'TAX_INVOICE' ? 'TAX' : 'EST';
    return '${g}__${fy}__${series}__$cleanNo';
  }
}

class WarbaEstimateParser {
  static int? _parseAmountPaise(String? raw) {
    if (raw == null) return null;
    final clean = raw.replaceAll(RegExp(r'[₹,\s]'), '');
    final value = double.tryParse(clean);
    if (value == null || value < 0) return null;
    return (value * 100).round();
  }

  static ParsedEstimateBill parse(String rawText) {
    final text = rawText.replaceAll('\r', '');
    final warnings = <String>[];

    final isEstimate =
        RegExp(r'\bESTIMAT[E3]\b', caseSensitive: false).hasMatch(text);
    final isTax =
        RegExp(r'\bTAX\s+INVOICE\b', caseSensitive: false).hasMatch(text);
    final docType = isEstimate
        ? 'ESTIMATE'
        : isTax
            ? 'TAX_INVOICE'
            : 'UNKNOWN';

    // 1. Bill Number (must contain digits so it NEVER matches "Bill" from "Bill Date")
    final billNoMatch = RegExp(
          r'B[i1l]{1,3}[ \t]*N[o0]\.?[ \t]*[:;\-\|\.]?[ \t]*([A-Z0-9\/\-]*\d[A-Z0-9\/\-]{2,19})',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(
          r'Invoice[ \t]*N[o0]\.?[ \t]*[:;\-\|\.]?[ \t]*([A-Z0-9\/\-]*\d[A-Z0-9\/\-]{2,19})',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(r':\s*(\d{4,7})\b').firstMatch(text);
    final billNo = billNoMatch?.group(1)?.trim();

    // 2. Bill Date (supports dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy, or 2-digit year)
    final dateMatch = RegExp(
          r'B[i1l]{1,3}[ \t]*Date[ \t]*[:;\-\|\.]?[ \t]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(
          r'Date[ \t]*[:;\-\|\.]?[ \t]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(r'\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\b').firstMatch(text);
    final dateRaw = dateMatch?.group(1)?.replaceAll('.', '/');

    String? dateIso;
    String? fy;
    if (dateRaw != null) {
      final parts = dateRaw.split(RegExp(r'[\/\-]'));
      if (parts.length == 3) {
        final dd = int.tryParse(parts[0]) ?? 0;
        final mm = int.tryParse(parts[1]) ?? 0;
        var yyyy = int.tryParse(parts[2]) ?? 0;
        if (yyyy > 0 && yyyy < 100) yyyy += 2000;
        if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && yyyy >= 2020) {
          dateIso =
              '$yyyy-${mm.toString().padLeft(2, '0')}-${dd.toString().padLeft(2, '0')}';
          final fyStart = mm >= 4 ? yyyy : yyyy - 1;
          final fyEnd = (fyStart + 1) % 100;
          fy = 'FY$fyStart-${fyEnd.toString().padLeft(2, '0')}';
        }
      }
    }

    // 3. SalesMan (same-line match first so it never grabs table headers below)
    final salesmanMatch = RegExp(
      r'Sales[ \t]*M[ae]n[ \t]*[:;\-\|\.]?[ \t]*([A-Za-z][A-Za-z \t\.]{1,28})',
      caseSensitive: false,
    ).firstMatch(text);
    final salesmanRaw = salesmanMatch?.group(1)?.split('\n').first.trim();
    final salesman = (salesmanRaw != null &&
            salesmanRaw.isNotEmpty &&
            !RegExp(
              r'^(QTY|UNIT|PRICE|DISC|NETAMT|AMOUNT|SL|PARTICULAR|BILL|DATE)$',
              caseSensitive: false,
            ).hasMatch(salesmanRaw))
        ? salesmanRaw
        : null;

    final customerMatch = RegExp(
      r'Name\s*&\s*Address[\.\s]*\n([^\n]+)',
      caseSensitive: false,
    ).firstMatch(text);
    final customerLabel = customerMatch?.group(1)?.trim();

    // 4. Amounts (post-discount Bill Amount takes priority)
    final totalAmtMatch = RegExp(
      r'Total\s*Am(?:oun)?t[^\d\n]*([\d,]+(?:\.\d{1,2})?)',
      caseSensitive: false,
    ).firstMatch(text);
    final totalDiscMatch = RegExp(
      r'Total\s*Disc(?:oun)?t[^\d\n]*([\d,]+(?:\.\d{1,2})?)',
      caseSensitive: false,
    ).firstMatch(text);
    final billAmtMatch = RegExp(
          r'B[i1l]{1,3}\s*Am(?:oun)?t[^\d\n]*([\d,]+(?:\.\d{1,2})?)',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(
          r'Net\s*Am(?:oun)?t[^\d\n]*([\d,]+(?:\.\d{1,2})?)',
          caseSensitive: false,
        ).firstMatch(text) ??
        RegExp(
          r'Grand\s*Total[^\d\n]*([\d,]+(?:\.\d{1,2})?)',
          caseSensitive: false,
        ).firstMatch(text);

    final gstinMatch = RegExp(
      r'\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b',
    ).firstMatch(text);

    final isContinued =
        RegExp(r'Continued\.\.\.', caseSensitive: false).hasMatch(text);

    final totalPaise = _parseAmountPaise(totalAmtMatch?.group(1));
    final discPaise = _parseAmountPaise(totalDiscMatch?.group(1));
    var billPaise = _parseAmountPaise(billAmtMatch?.group(1));

    // Fallback: if "Bill Amount" label was blurry on a single-page bill, use
    // (TotalAmount - TotalDiscount) or the last decimal currency figure near bottom.
    if (billPaise == null && !isContinued) {
      if (totalPaise != null && totalPaise > 0) {
        billPaise = (totalPaise - (discPaise ?? 0)).clamp(0, totalPaise);
      } else {
        final decimalMatches = RegExp(r'\b([\d,]+\.\d{2})\b')
            .allMatches(text)
            .map((m) => _parseAmountPaise(m.group(1)))
            .whereType<int>()
            .where((p) => p >= 100)
            .toList();
        if (decimalMatches.isNotEmpty) {
          billPaise = decimalMatches.last;
        }
      }
    }

    final gstin = gstinMatch?.group(1);

    if (gstin == null) {
      warnings.add(
        'Standard ESTIMATE format (no printed GSTIN/logo) — requires admin verification.',
      );
    }
    if (isContinued && billPaise == null) {
      warnings.add(
        'Multi-page ESTIMATE ("Continued...") detected — also upload the final page showing Bill Amount.',
      );
    }
    if (billNo == null) {
      warnings.add('Bill No could not be read — enter manually.');
    }
    if (billPaise == null) {
      warnings.add('Bill Amount could not be read — enter manually.');
    }

    return ParsedEstimateBill(
      documentType: docType,
      billNumber: billNo,
      billDateRaw: dateRaw,
      billDateIso: dateIso,
      financialYear: fy,
      salesman: salesman,
      customerLabel: customerLabel,
      totalAmountPaise: totalPaise,
      totalDiscountPaise: discPaise,
      billAmountPaise: billPaise,
      gstin: gstin,
      isContinuedPage: isContinued,
      warnings: warnings,
    );
  }
}
