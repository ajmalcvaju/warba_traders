import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

String _friendlyBackendError(
  Object err, {
  String fallback = 'Something went wrong. Please try again.',
}) {
  final lower = err.toString().toLowerCase();
  if (lower.contains('invalid-argument') ||
      lower.contains('maximum size') ||
      lower.contains('exceeds')) {
    return 'The selected photos are too large to save together. Please use fewer photos or remove an older item and try again.';
  }
  if (lower.contains('permission-denied') || lower.contains('unauthenticated')) {
    return 'Please sign in again or contact WARBA TRADERS support to complete this action.';
  }
  if (lower.contains('unavailable') ||
      lower.contains('network') ||
      lower.contains('socketexception') ||
      lower.contains('deadline-exceeded')) {
    return 'Unable to connect right now. Please check your internet connection and try again.';
  }
  return fallback;
}

bool get _firebaseReady => Firebase.apps.isNotEmpty;
String? get _currentUid => _firebaseReady ? FirebaseAuth.instance.currentUser?.uid : null;

final liveAuthUserProvider = StreamProvider<User?>((ref) {
  if (!_firebaseReady) return Stream.value(null);
  return FirebaseAuth.instance.authStateChanges();
});

String? _watchUid(Ref ref) =>
    ref.watch(liveAuthUserProvider).valueOrNull?.uid ?? _currentUid;

class LivePlumberWork {
  final String id;
  final String title;
  final String category;
  final String location;
  final String completedDate;
  final String description;
  final String photoUrl;
  final List<String> photoUrls;

  List<String> get allPhotos {
    if (photoUrls.isNotEmpty) return photoUrls;
    if (photoUrl.trim().isNotEmpty) return [photoUrl.trim()];
    return const [];
  }

  const LivePlumberWork({
    required this.id,
    required this.title,
    required this.category,
    this.location = '',
    this.completedDate = '',
    this.description = '',
    this.photoUrl = '',
    this.photoUrls = const [],
  });

  factory LivePlumberWork.fromMap(Map<String, dynamic> d) {
    final single = ((d['photoUrl'] as String?) ?? '').trim();
    final rawList = (d['photoUrls'] as List<dynamic>?)
            ?.whereType<String>()
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .toList() ??
        const <String>[];
    final combined = rawList.isNotEmpty
        ? rawList
        : (single.isNotEmpty ? [single] : const <String>[]);
    return LivePlumberWork(
      id: (d['id'] as String?) ?? '',
      title: (d['title'] as String?) ?? 'Plumbing Work',
      category: (d['category'] as String?) ?? 'Plumbing & Pipes',
      location: (d['location'] as String?) ?? '',
      completedDate: (d['completedDate'] as String?) ?? '',
      description: (d['description'] as String?) ?? '',
      photoUrl: combined.isNotEmpty ? combined.first : single,
      photoUrls: combined,
    );
  }

  Map<String, dynamic> toMap() {
    final photos = allPhotos;
    return {
      'id': id,
      'title': title,
      'category': category,
      'location': location,
      'completedDate': completedDate,
      'description': description,
      'photoUrl': photos.isNotEmpty ? photos.first : '',
      'photoUrls': photos,
    };
  }
}

class LiveUserProfile {
  final String uid;
  final String fullName;
  final String mobile;
  final String role;
  final String status;
  final String experience;
  final String street;
  final String city;
  final String district;
  final String pincode;
  final String photoUrl;
  final String dateOfBirth;
  final String bloodGroup;
  final DateTime? approvedAt;
  final String payoutPlatform;
  final String payoutMobile;
  final List<LivePlumberWork> works;

  bool get isMarketingStaff => role == 'marketing_staff';

  bool get hasPayoutMethod =>
      payoutPlatform.trim().isNotEmpty && payoutMobile.trim().isNotEmpty;

  const LiveUserProfile({
    required this.uid,
    required this.fullName,
    required this.mobile,
    this.role = 'plumber',
    required this.status,
    required this.experience,
    this.street = '',
    required this.city,
    required this.district,
    this.pincode = '',
    this.photoUrl = '',
    this.dateOfBirth = '',
    this.bloodGroup = '',
    this.approvedAt,
    this.payoutPlatform = '',
    this.payoutMobile = '',
    this.works = const [],
  });

  factory LiveUserProfile.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final addr = (d['address'] as Map<String, dynamic>?) ?? {};
    final rawApproved = d['approvedAt'];
    DateTime? parsedApproved;
    if (rawApproved is Timestamp) {
      parsedApproved = rawApproved.toDate();
    } else if (d['updatedAt'] is Timestamp && d['status'] == 'approved') {
      parsedApproved = (d['updatedAt'] as Timestamp).toDate();
    }
    final rawWorks = d['works'];
    final parsedWorks = <LivePlumberWork>[];
    if (rawWorks is List) {
      for (final item in rawWorks) {
        if (item is Map) {
          parsedWorks.add(
            LivePlumberWork.fromMap(Map<String, dynamic>.from(item)),
          );
        }
      }
    }
    return LiveUserProfile(
      uid: doc.id,
      fullName: (d['fullName'] as String?) ?? 'WARBA Plumber',
      mobile: (d['mobile'] as String?) ?? '',
      role: (d['role'] as String?) ?? 'plumber',
      status: (d['status'] as String?) ?? 'pending',
      experience: (d['experience'] as String?) ?? '',
      street: (addr['street'] as String?) ?? '',
      city: (addr['city'] as String?) ?? '',
      district: (addr['district'] as String?) ?? '',
      pincode: (addr['pincode'] as String?) ?? '',
      photoUrl: (d['photoUrl'] as String?) ?? '',
      dateOfBirth: (d['dateOfBirth'] as String?) ?? '',
      bloodGroup: (d['bloodGroup'] as String?) ?? '',
      approvedAt: parsedApproved,
      payoutPlatform: (d['payoutPlatform'] as String?) ?? '',
      payoutMobile: (d['payoutMobile'] as String?) ?? '',
      works: parsedWorks,
    );
  }
}

class LiveWalletState {
  final int availablePaise;
  final int pendingPaise;
  final int reservedPaise;
  final int lifetimePaise;
  final int redeemedPaise;

  const LiveWalletState({
    this.availablePaise = 0,
    this.pendingPaise = 0,
    this.reservedPaise = 0,
    this.lifetimePaise = 0,
    this.redeemedPaise = 0,
  });

  factory LiveWalletState.fromMap(Map<String, dynamic>? d) {
    if (d == null) return const LiveWalletState();
    return LiveWalletState(
      availablePaise: (d['availablePaise'] as num?)?.toInt() ?? 0,
      pendingPaise: (d['pendingPaise'] as num?)?.toInt() ?? 0,
      reservedPaise: (d['reservedPaise'] as num?)?.toInt() ?? 0,
      lifetimePaise: (d['lifetimePaise'] as num?)?.toInt() ?? 0,
      redeemedPaise: (d['redeemedPaise'] as num?)?.toInt() ?? 0,
    );
  }
}

class LiveProductItem {
  final String id;
  final String name;
  final String sku;
  final String category;
  final String brand;
  final double price;
  final String unit;
  final String? imageUrl;
  final List<String> imageUrls;
  final bool inStock;
  final Map<String, String> specs;

  const LiveProductItem({
    required this.id,
    required this.name,
    required this.sku,
    required this.category,
    required this.brand,
    required this.price,
    required this.unit,
    this.imageUrl,
    this.imageUrls = const [],
    this.inStock = true,
    this.specs = const {},
  });

  factory LiveProductItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final rawSpecs = (d['specs'] as Map<String, dynamic>?) ?? {};
    final singleUrl = (d['imageUrl'] as String?)?.trim() ?? '';
    final listUrls = (d['imageUrls'] as List<dynamic>?)
            ?.whereType<String>()
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .toList() ??
        const <String>[];
    final combined = listUrls.isNotEmpty
        ? listUrls
        : (singleUrl.isNotEmpty ? [singleUrl] : const <String>[]);
    return LiveProductItem(
      id: doc.id,
      name: (d['name'] as String?) ?? '',
      sku: (d['sku'] as String?) ?? '',
      category: (d['category'] as String?) ?? 'General',
      brand: (d['brand'] as String?) ?? 'WARBA',
      price: (d['price'] as num?)?.toDouble() ?? 0,
      unit: (d['unit'] as String?) ?? 'Piece',
      imageUrl: combined.isNotEmpty ? combined.first : null,
      imageUrls: combined,
      inStock: d['inStock'] != false,
      specs: rawSpecs.map((k, v) => MapEntry(k, v.toString())),
    );
  }
}

class LiveBannerItem {
  final String id;
  final String title;
  final String subtitle;
  final String ctaLabel;
  final String? imageUrl;
  final String audience; // 'all' | 'plumber' | 'employee'

  const LiveBannerItem({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.ctaLabel,
    this.imageUrl,
    this.audience = 'all',
  });

  factory LiveBannerItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final rawAudience = (d['audience'] as String?)?.trim().toLowerCase() ?? 'all';
    return LiveBannerItem(
      id: doc.id,
      title: (d['title'] as String?) ?? '',
      subtitle: (d['subtitle'] as String?) ?? '',
      ctaLabel: (d['ctaLabel'] as String?) ?? 'Explore',
      imageUrl: d['imageUrl'] as String?,
      audience: (rawAudience == 'plumber' || rawAudience == 'employee')
          ? rawAudience
          : 'all',
    );
  }
}

class LiveInvoiceItem {
  final String id;
  final String billNumber;
  final String billDate;
  final String salesman;
  final int billAmountPaise;
  final int rewardPaise;
  final String status;
  final String rejectionReason;
  final List<String> pageImages;
  final String ocrBillNumber;
  final String ocrFingerprint;
  final List<String> imageHashes;
  final DateTime? createdAt;

  const LiveInvoiceItem({
    required this.id,
    required this.billNumber,
    required this.billDate,
    required this.salesman,
    required this.billAmountPaise,
    required this.rewardPaise,
    required this.status,
    this.rejectionReason = '',
    this.pageImages = const [],
    this.ocrBillNumber = '',
    this.ocrFingerprint = '',
    this.imageHashes = const [],
    this.createdAt,
  });

  factory LiveInvoiceItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final rawPages = (d['pageImages'] as List<dynamic>?)
            ?.whereType<String>()
            .where((s) => s.isNotEmpty)
            .toList() ??
        const <String>[];
    final rawHashes = (d['imageHashes'] as List<dynamic>?)
            ?.whereType<String>()
            .where((s) => s.isNotEmpty)
            .toList() ??
        const <String>[];
    final singleImg = (d['imageUrl'] as String?) ?? '';
    final pages = rawPages.isNotEmpty
        ? rawPages
        : (singleImg.isNotEmpty ? [singleImg] : const <String>[]);
    final ts = d['createdAt'];
    return LiveInvoiceItem(
      id: doc.id,
      billNumber: (d['billNumber'] as String?) ?? '',
      billDate: (d['billDate'] as String?) ?? '',
      salesman: (d['salesman'] as String?) ?? '',
      billAmountPaise: (d['billAmountPaise'] as num?)?.toInt() ?? 0,
      rewardPaise: (d['rewardPaise'] as num?)?.toInt() ?? 0,
      status: (d['status'] as String?) ?? 'pending_review',
      rejectionReason: (d['rejectionReason'] as String?) ?? '',
      pageImages: pages,
      ocrBillNumber: (d['ocrBillNumber'] as String?) ?? '',
      ocrFingerprint: (d['ocrFingerprint'] as String?) ?? '',
      imageHashes: rawHashes,
      createdAt: ts is Timestamp ? ts.toDate() : null,
    );
  }
}

final liveUserProfileProvider = StreamProvider<LiveUserProfile?>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(null);
  return FirebaseFirestore.instance
      .collection('users')
      .doc(uid)
      .snapshots()
      .map((doc) => doc.exists ? LiveUserProfile.fromDoc(doc) : null);
});

final liveWalletProvider = StreamProvider<LiveWalletState>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(const LiveWalletState());
  return FirebaseFirestore.instance
      .collection('loyaltyWallets')
      .doc(uid)
      .snapshots()
      .map((doc) => LiveWalletState.fromMap(doc.data()));
});

final liveProductsProvider = StreamProvider<List<LiveProductItem>>((ref) {
  if (!_firebaseReady) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('products')
      .where('published', isEqualTo: true)
      .snapshots()
      .map((snap) => snap.docs.map(LiveProductItem.fromDoc).toList());
});

final liveBannersProvider = StreamProvider<List<LiveBannerItem>>((ref) {
  if (!_firebaseReady) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('banners')
      .where('active', isEqualTo: true)
      .snapshots()
      .map((snap) => snap.docs.map(LiveBannerItem.fromDoc).toList());
});

final liveBillsProvider = StreamProvider<List<LiveInvoiceItem>>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('purchaseInvoices')
      .where('userId', isEqualTo: uid)
      .snapshots()
      .map((snap) {
        final items = snap.docs.map(LiveInvoiceItem.fromDoc).toList();
        items.sort((a, b) {
          final aMs = a.createdAt?.millisecondsSinceEpoch ?? 0;
          final bMs = b.createdAt?.millisecondsSinceEpoch ?? 0;
          return bMs.compareTo(aMs);
        });
        return items;
      });
});

class LiveTransactionItem {
  final String id;
  final String type; // 'credit' | 'debit'
  final int amountPaise;
  final String description;
  final String subtitle;
  final String billNumber;
  final DateTime? createdAt;

  const LiveTransactionItem({
    required this.id,
    required this.type,
    required this.amountPaise,
    required this.description,
    this.subtitle = '',
    required this.billNumber,
    this.createdAt,
  });

  factory LiveTransactionItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final rawType = ((d['type'] as String?) ?? 'credit').toLowerCase();
    final normalizedType = rawType.contains('debit') ? 'debit' : 'credit';
    final amt = (d['amountPaise'] as num?)?.toInt() ??
        (d['rewardPaise'] as num?)?.toInt() ??
        0;
    final desc = (d['description'] as String?)?.trim().isNotEmpty == true
        ? (d['description'] as String).trim()
        : ((d['title'] as String?)?.trim().isNotEmpty == true
            ? (d['title'] as String).trim()
            : 'Loyalty transaction');
    final sub = ((d['subtitle'] as String?) ?? '').trim();
    final ts = d['createdAt'];
    return LiveTransactionItem(
      id: doc.id,
      type: normalizedType,
      amountPaise: amt,
      description: desc,
      subtitle: sub,
      billNumber: (d['billNumber'] as String?) ?? '',
      createdAt: ts is Timestamp ? ts.toDate() : null,
    );
  }
}

class LiveEmployeeActivityItem {
  final String id;
  final String activityType;
  final String activityDate;
  final String narration;
  final int salesValuePaise;
  final int rewardPaise;
  final bool walletCredited;
  final DateTime? createdAt;

  const LiveEmployeeActivityItem({
    required this.id,
    required this.activityType,
    required this.activityDate,
    required this.narration,
    required this.salesValuePaise,
    required this.rewardPaise,
    required this.walletCredited,
    this.createdAt,
  });

  factory LiveEmployeeActivityItem.fromDoc(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final d = doc.data() ?? {};
    final ts = d['createdAt'];
    return LiveEmployeeActivityItem(
      id: doc.id,
      activityType: ((d['activityType'] as String?) ?? 'Activity').trim(),
      activityDate: ((d['activityDate'] as String?) ?? '').trim(),
      narration: ((d['narration'] as String?) ?? '').trim(),
      salesValuePaise: (d['salesValuePaise'] as num?)?.toInt() ?? 0,
      rewardPaise: (d['rewardPaise'] as num?)?.toInt() ?? 0,
      walletCredited: d['walletCredited'] == true,
      createdAt: ts is Timestamp ? ts.toDate() : null,
    );
  }
}

class LiveNotificationItem {
  final String id;
  final String title;
  final String body;
  final String type;
  final bool read;
  final DateTime? createdAt;

  const LiveNotificationItem({
    required this.id,
    required this.title,
    required this.body,
    this.type = 'general',
    required this.read,
    this.createdAt,
  });

  factory LiveNotificationItem.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data() ?? {};
    final ts = d['createdAt'];
    return LiveNotificationItem(
      id: doc.id,
      title: (d['title'] as String?) ?? 'WARBA Update',
      body: (d['body'] as String?) ?? '',
      type: (d['type'] as String?) ?? 'general',
      read: (d['read'] as bool?) ?? false,
      createdAt: ts is Timestamp ? ts.toDate() : null,
    );
  }
}

final liveTransactionsProvider = StreamProvider<List<LiveTransactionItem>>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('loyaltyTransactions')
      .where('userId', isEqualTo: uid)
      .snapshots()
      .map((snap) {
        final items = snap.docs.map(LiveTransactionItem.fromDoc).toList();
        items.sort((a, b) {
          final aMs = a.createdAt?.millisecondsSinceEpoch ?? 0;
          final bMs = b.createdAt?.millisecondsSinceEpoch ?? 0;
          return bMs.compareTo(aMs);
        });
        return items;
      });
});

final livePendingRedemptionPaiseProvider = StreamProvider<int>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(0);
  return FirebaseFirestore.instance
      .collection('cashRedemptionRequests')
      .where('userId', isEqualTo: uid)
      .snapshots()
      .map((snap) {
        int pendingPaise = 0;
        for (final doc in snap.docs) {
          final d = doc.data();
          final status = ((d['status'] as String?) ?? '').trim().toLowerCase();
          if (status == 'pending') {
            pendingPaise += (d['amountPaise'] as num?)?.toInt() ?? 0;
          }
        }
        return pendingPaise;
      });
});

final liveEmployeeActivitiesProvider =
    StreamProvider<List<LiveEmployeeActivityItem>>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('employeeActivities')
      .where('employeeUid', isEqualTo: uid)
      .snapshots()
      .map((snap) {
        final items = snap.docs.map(LiveEmployeeActivityItem.fromDoc).toList();
        items.sort((a, b) {
          final aMs = a.createdAt?.millisecondsSinceEpoch ?? 0;
          final bMs = b.createdAt?.millisecondsSinceEpoch ?? 0;
          return bMs.compareTo(aMs);
        });
        return items;
      });
});

final liveNotificationsProvider = StreamProvider<List<LiveNotificationItem>>((ref) {
  final uid = _watchUid(ref);
  if (uid == null) return Stream.value(const []);
  return FirebaseFirestore.instance
      .collection('notifications')
      .where('userId', isEqualTo: uid)
      .snapshots()
      .map((snap) {
        final items = snap.docs.map(LiveNotificationItem.fromDoc).toList();
        items.sort((a, b) {
          final aMs = a.createdAt?.millisecondsSinceEpoch ?? 0;
          final bMs = b.createdAt?.millisecondsSinceEpoch ?? 0;
          return bMs.compareTo(aMs);
        });
        return items;
      });
});

final liveVerifyBaseUrlProvider = StreamProvider<String>((ref) {
  if (!_firebaseReady) return Stream.value('https://verify.warbatraders.in');
  return FirebaseFirestore.instance
      .collection('homeConfig')
      .doc('publicSettings')
      .snapshots()
      .map((doc) {
    final raw = (doc.data()?['verifyBaseUrl'] as String?)?.trim() ?? '';
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw.endsWith('/') ? raw.substring(0, raw.length - 1) : raw;
    }
    return 'https://verify.warbatraders.in';
  });
});

class WarbaLiveActions {
  /// Checks globally (via `/invoiceRegistry`) and against the plumber's own
  /// submitted bills whether the OCR-captured bill number, OCR content fingerprint,
  /// or bill image hash was already submitted or approved — even if the user edited fields manually.
  static Future<({bool isDuplicate, String? reason})> checkDuplicateBill({
    required String typedBillNumber,
    required String ocrBillNumber,
    required String ocrFingerprint,
    required List<String> imageHashes,
    required List<LiveInvoiceItem> existingUserBills,
  }) async {
    String norm(String s) =>
        s.trim().toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');

    final ocrNorm = norm(ocrBillNumber);
    final typedNorm = norm(typedBillNumber);

    // 1. Check plumber's own pending/approved bills (ignore rejected bills so corrected re-uploads work)
    for (final b in existingUserBills) {
      if (b.status == 'rejected') continue;
      final bNo = norm(b.billNumber);
      final bOcrNo = norm(b.ocrBillNumber);
      if (ocrNorm.isNotEmpty && (ocrNorm == bNo || ocrNorm == bOcrNo)) {
        return (
          isDuplicate: true,
          reason:
              'OCR detected ESTIMATE #$ocrBillNumber, which is already ${b.status == 'approved' ? 'approved' : 'submitted for review'}.',
        );
      }
      if (typedNorm.isNotEmpty && (typedNorm == bNo || typedNorm == bOcrNo)) {
        return (
          isDuplicate: true,
          reason:
              'ESTIMATE #$typedBillNumber is already ${b.status == 'approved' ? 'approved' : 'submitted for review'}.',
        );
      }
      if (ocrFingerprint.isNotEmpty &&
          b.ocrFingerprint.isNotEmpty &&
          ocrFingerprint == b.ocrFingerprint) {
        return (
          isDuplicate: true,
          reason:
              'The scanned bill text matches a previously uploaded bill (#${b.billNumber}).',
        );
      }
      for (final h in imageHashes) {
        if (h.isNotEmpty && b.imageHashes.contains(h)) {
          return (
            isDuplicate: true,
            reason:
                'This exact bill photo was already uploaded earlier (#${b.billNumber}).',
          );
        }
      }
    }

    // 2. Check global /invoiceRegistry locks (catches bills already approved for ANY plumber)
    if (_firebaseReady && FirebaseAuth.instance.currentUser != null) {
      final keysToCheck = <String>{
        if (ocrNorm.isNotEmpty) 'WARBA_EST_$ocrNorm',
        if (typedNorm.isNotEmpty) 'WARBA_EST_$typedNorm',
        if (ocrFingerprint.isNotEmpty) 'OCR_$ocrFingerprint',
        ...imageHashes.where((h) => h.isNotEmpty).map((h) => 'IMG_$h'),
      };
      for (final key in keysToCheck) {
        try {
          final snap = await FirebaseFirestore.instance
              .collection('invoiceRegistry')
              .doc(key)
              .get();
          if (snap.exists) {
            final matchedNo =
                ocrBillNumber.isNotEmpty ? ocrBillNumber : typedBillNumber;
            return (
              isDuplicate: true,
              reason:
                  'ESTIMATE #$matchedNo (verified via OCR/photo fingerprint) has already been credited at WARBA TRADERS.',
            );
          }
        } catch (_) {}
      }
    }

    return (isDuplicate: false, reason: null);
  }

  /// Submits a plumber's scanned/entered ESTIMATE slip to live Firestore `/purchaseInvoices`.
  static Future<({bool ok, String? error})> submitEstimateBill({
    required String billNumber,
    required String billDate,
    required String salesman,
    required int billAmountPaise,
    required List<String> pageImages,
    String? rawOcrText,
    String? ocrBillNumber,
    String? ocrBillDate,
    String? ocrFingerprint,
    List<String> imageHashes = const [],
  }) async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) {
      return (ok: false, error: 'Please sign in first to submit a purchase bill.');
    }
    try {
      final userSnap = await FirebaseFirestore.instance
          .collection('users')
          .doc(user.uid)
          .get();
      final userData = userSnap.data() ?? {};

      await FirebaseFirestore.instance.collection('purchaseInvoices').add({
        'userId': user.uid,
        'userName': (userData['fullName'] as String?) ?? user.displayName ?? 'Plumber',
        'userMobile': (userData['mobile'] as String?) ?? '',
        'documentType': 'ESTIMATE',
        'billNumber': billNumber.trim(),
        'billDate': billDate.trim(),
        'salesman': salesman.trim(),
        'billAmountPaise': billAmountPaise,
        'estimatedRewardPaise': (billAmountPaise * 100) ~/ 10000,
        'pageCount': pageImages.length,
        'pageImages': pageImages,
        'rawOcrText': rawOcrText ?? '',
        'ocrBillNumber': (ocrBillNumber ?? '').trim(),
        'ocrBillDate': (ocrBillDate ?? '').trim(),
        'ocrFingerprint': (ocrFingerprint ?? '').trim(),
        'imageHashes': imageHashes,
        'status': 'pending_review',
        'createdAt': FieldValue.serverTimestamp(),
      });
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not submit your bill right now. Please try again.',
        ),
      );
    }
  }

  /// Submits a cash redemption request to live Firestore `/cashRedemptionRequests`.
  static Future<({bool ok, String? error})> requestCashRedemption({
    required int amountPaise,
    required String payoutMethod,
    required String payoutDetail,
  }) async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) {
      return (ok: false, error: 'Please sign in first to request a cash payout.');
    }
    try {
      // Authoritative live check: block requesting more than (wallet available - pending requests)
      // Rejected requests are automatically excluded because their status != 'pending'.
      final walletSnap = await FirebaseFirestore.instance
          .collection('loyaltyWallets')
          .doc(user.uid)
          .get();
      final availablePaise =
          (walletSnap.data()?['availablePaise'] as num?)?.toInt() ?? 0;

      final reqSnap = await FirebaseFirestore.instance
          .collection('cashRedemptionRequests')
          .where('userId', isEqualTo: user.uid)
          .get();
      int pendingRequestedPaise = 0;
      for (final doc in reqSnap.docs) {
        final d = doc.data();
        final status = ((d['status'] as String?) ?? '').trim().toLowerCase();
        if (status == 'pending') {
          pendingRequestedPaise += (d['amountPaise'] as num?)?.toInt() ?? 0;
        }
      }

      final withdrawablePaise =
          (availablePaise - pendingRequestedPaise).clamp(0, availablePaise);
      if (amountPaise > withdrawablePaise) {
        final reqRupees = amountPaise ~/ 100;
        final availRupees = withdrawablePaise ~/ 100;
        final pendRupees = pendingRequestedPaise ~/ 100;
        return (
          ok: false,
          error: pendRupees > 0
              ? 'Cannot request ₹$reqRupees. You already have ₹$pendRupees in pending cashout request(s), so only ₹$availRupees is available to request now.'
              : 'Requested amount (₹$reqRupees) exceeds your available balance (₹$availRupees).',
        );
      }

      final userSnap = await FirebaseFirestore.instance
          .collection('users')
          .doc(user.uid)
          .get();
      final userData = userSnap.data() ?? {};

      await FirebaseFirestore.instance.collection('cashRedemptionRequests').add({
        'userId': user.uid,
        'userName': (userData['fullName'] as String?) ?? user.displayName ?? 'Plumber',
        'userMobile': (userData['mobile'] as String?) ?? '',
        'amountPaise': amountPaise,
        'payoutMethod': payoutMethod,
        'payoutDetail': payoutDetail,
        'status': 'pending',
        'createdAt': FieldValue.serverTimestamp(),
      });
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not submit cashout request right now. Please try again.',
        ),
      );
    }
  }

  /// Saves the plumber's preferred UPI payment platform (GPay/PhonePe/Paytm/etc.)
  /// and mobile number to their live Firestore `/users/{uid}` profile.
  static Future<({bool ok, String? error})> savePayoutMethod({
    required String platform,
    required String mobile,
  }) async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) {
      return (ok: false, error: 'Please sign in first.');
    }
    try {
      await FirebaseFirestore.instance.collection('users').doc(user.uid).update({
        'payoutPlatform': platform.trim(),
        'payoutMobile': mobile.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not save payment method. Please try again.',
        ),
      );
    }
  }

  /// Removes the plumber's saved UPI payment method (falls back to Cash at Store).
  static Future<({bool ok, String? error})> clearPayoutMethod() async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) return (ok: false, error: 'Please sign in first.');
    try {
      await FirebaseFirestore.instance.collection('users').doc(user.uid).update({
        'payoutPlatform': '',
        'payoutMobile': '',
        'updatedAt': FieldValue.serverTimestamp(),
      });
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not update payment method. Please try again.',
        ),
      );
    }
  }

  /// Updates the signed-in plumber's non-privileged profile fields in live Firestore `/users/{uid}`.
  static Future<({bool ok, String? error})> updateMyProfile({
    required String fullName,
    required String dateOfBirth,
    required String bloodGroup,
    required String street,
    required String city,
    required String district,
    required String pincode,
    required String experience,
    required String photoUrl,
  }) async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) return (ok: false, error: 'Please sign in first.');
    try {
      await FirebaseFirestore.instance.collection('users').doc(user.uid).update({
        'fullName': fullName.trim(),
        'dateOfBirth': dateOfBirth.trim(),
        'bloodGroup': bloodGroup.trim(),
        'address': {
          'street': street.trim(),
          'city': city.trim(),
          'district': district.trim(),
          'pincode': pincode.trim(),
        },
        'experience': experience.trim(),
        'photoUrl': photoUrl.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
      await user.updateDisplayName(fullName.trim());
      // Best-effort sync of display name & photo to public QR verification card
      try {
        final shortCode = user.uid.length >= 6
            ? user.uid.substring(0, 6).toUpperCase()
            : user.uid.toUpperCase();
        await FirebaseFirestore.instance
            .collection('publicStaffVerifications')
            .doc('WT-PLB-$shortCode')
            .update({
          'fullName': fullName.trim(),
          'photoUrl': photoUrl.trim(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } catch (_) {}
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not update your profile right now. Please try again.',
        ),
      );
    }
  }

  /// Saves the signed-in plumber's portfolio works list in live Firestore `/users/{uid}.works`
  /// and syncs them to the public QR verification projection `/publicStaffVerifications/WT-PLB-{short}`.
  static Future<({bool ok, String? error})> savePlumberWorks(
    List<LivePlumberWork> works,
  ) async {
    final user = _firebaseReady ? FirebaseAuth.instance.currentUser : null;
    if (user == null) return (ok: false, error: 'Please sign in first.');
    final serialized = works.map((w) => w.toMap()).toList();
    final payloadBytes = utf8.encode(jsonEncode(serialized)).length;
    if (payloadBytes > 820000) {
      return (
        ok: false,
        error:
            'Your portfolio photos are too large to save together. Please select fewer photos or remove an older work and try again.',
      );
    }
    try {
      await FirebaseFirestore.instance.collection('users').doc(user.uid).update({
        'works': serialized,
        'updatedAt': FieldValue.serverTimestamp(),
      });
      // Sync public works portfolio to QR verification card (best-effort)
      try {
        final shortCode = user.uid.length >= 6
            ? user.uid.substring(0, 6).toUpperCase()
            : user.uid.toUpperCase();
        await FirebaseFirestore.instance
            .collection('publicStaffVerifications')
            .doc('WT-PLB-$shortCode')
            .update({
          'works': serialized,
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } catch (_) {}
      return (ok: true, error: null);
    } catch (e) {
      return (
        ok: false,
        error: _friendlyBackendError(
          e,
          fallback: 'Could not save your work right now. Please try again.',
        ),
      );
    }
  }
}
