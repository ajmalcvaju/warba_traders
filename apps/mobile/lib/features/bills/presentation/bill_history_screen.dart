import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class BillHistoryScreen extends ConsumerStatefulWidget {
  const BillHistoryScreen({super.key});

  @override
  ConsumerState<BillHistoryScreen> createState() => _BillHistoryScreenState();
}

class _BillHistoryScreenState extends ConsumerState<BillHistoryScreen> {
  String _filter = 'all'; // 'all' | 'pending_review' | 'approved' | 'rejected'

  List<ImageProvider> _decodeBillImages(List<String> rawImages) {
    final providers = <ImageProvider>[];
    for (final img in rawImages) {
      if (img.startsWith('http://') || img.startsWith('https://')) {
        providers.add(NetworkImage(img));
      } else if (img.startsWith('data:image') && img.contains(',')) {
        try {
          providers.add(MemoryImage(base64Decode(img.split(',').last)));
        } catch (_) {}
      }
    }
    return providers;
  }

  @override
  Widget build(BuildContext context) {
    final bills = ref.watch(liveBillsProvider).valueOrNull ?? const [];
    final approvedCount = bills.where((b) => b.status == 'approved').length;
    final pendingCount =
        bills.where((b) => b.status == 'pending_review').length;
    final rejectedCount = bills.where((b) => b.status == 'rejected').length;

    final filtered = _filter == 'all'
        ? bills
        : bills.where((b) => b.status == _filter).toList();

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Uploaded Bill History'),
        actions: [
          TextButton.icon(
            onPressed: () => context.go('/bills'),
            icon: const Icon(Icons.add_rounded, size: 17),
            label: const Text(
              'Upload',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12.5),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Live Status Summary + Filter Chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Row(
              children: [
                _FilterChip(
                  label: 'All (${bills.length})',
                  active: _filter == 'all',
                  color: WarbaColors.primary,
                  onTap: () => setState(() => _filter = 'all'),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Approved ($approvedCount)',
                  active: _filter == 'approved',
                  color: WarbaColors.success,
                  onTap: () => setState(() => _filter = 'approved'),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Pending ($pendingCount)',
                  active: _filter == 'pending_review',
                  color: WarbaColors.warning,
                  onTap: () => setState(() => _filter = 'pending_review'),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Rejected ($rejectedCount)',
                  active: _filter == 'rejected',
                  color: WarbaColors.danger,
                  onTap: () => setState(() => _filter = 'rejected'),
                ),
              ],
            ),
          ),

          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.receipt_long_outlined,
                            size: 46,
                            color: WarbaColors.inkSecondary,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            _filter == 'all'
                                ? 'No bills uploaded yet'
                                : 'No bills in this status',
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Your uploaded WARBA TRADERS ESTIMATE bills and their live approval status will appear here.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 13,
                              color: WarbaColors.inkSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
                    itemCount: filtered.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (context, i) {
                      final b = filtered[i];
                      final isApproved = b.status == 'approved';
                      final isRejected = b.status == 'rejected';
                      final statusLabel = isApproved
                          ? 'Approved'
                          : isRejected
                              ? 'Rejected'
                              : 'Pending Review';
                      final statusFg = isApproved
                          ? WarbaColors.success
                          : isRejected
                              ? WarbaColors.danger
                              : WarbaColors.warning;
                      final statusBg = isApproved
                          ? WarbaColors.successSoft
                          : isRejected
                              ? WarbaColors.dangerSoft
                              : WarbaColors.warningSoft;
                      final statusIcon = isApproved
                          ? Icons.check_circle_rounded
                          : isRejected
                              ? Icons.cancel_rounded
                              : Icons.schedule_rounded;

                      final billRupees =
                          (b.billAmountPaise / 100).toStringAsFixed(2);
                      final rewardRupees = ((isApproved
                                  ? b.rewardPaise
                                  : (b.billAmountPaise ~/ 100)) /
                              100)
                          .toStringAsFixed(2);
                      final submittedStr = b.createdAt != null
                          ? DateFormat('dd MMM yyyy, hh:mm a')
                              .format(b.createdAt!)
                          : b.billDate;
                      final previewImages = _decodeBillImages(b.pageImages);

                      return StaggeredEntrance(
                        index: i,
                        child: AnimatedPremiumCard(
                          padding: const EdgeInsets.all(15),
                          borderRadius: BorderRadius.circular(20),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    width: 40,
                                    height: 40,
                                    decoration: BoxDecoration(
                                      color: statusBg,
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Icon(statusIcon,
                                        color: statusFg, size: 21),
                                  ),
                                  const SizedBox(width: 11),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'ESTIMATE #${b.billNumber}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w900,
                                            fontSize: 14.5,
                                          ),
                                        ),
                                        Text(
                                          submittedStr.isNotEmpty
                                              ? submittedStr
                                              : 'Submitted via app',
                                          style: const TextStyle(
                                            fontSize: 11.5,
                                            color: WarbaColors.inkSecondary,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  StatusPill(
                                    label: statusLabel,
                                    fg: statusFg,
                                    bg: statusBg,
                                  ),
                                ],
                              ),
                              const Divider(height: 20),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Bill Amount',
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: WarbaColors.inkMuted,
                                        ),
                                      ),
                                      Text(
                                        '₹$billRupees',
                                        style: const TextStyle(
                                          fontSize: 15,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ],
                                  ),
                                  if (b.salesman.trim().isNotEmpty)
                                    Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.center,
                                      children: [
                                        const Text(
                                          'SalesMan',
                                          style: TextStyle(
                                            fontSize: 11,
                                            color: WarbaColors.inkMuted,
                                          ),
                                        ),
                                        Text(
                                          b.salesman,
                                          style: const TextStyle(
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                  Column(
                                    crossAxisAlignment: CrossAxisAlignment.end,
                                    children: [
                                      Text(
                                        isApproved
                                            ? 'Reward Credited'
                                            : isRejected
                                                ? 'Reward'
                                                : 'Est. Reward (1%)',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          color: WarbaColors.inkMuted,
                                        ),
                                      ),
                                      Text(
                                        isRejected
                                            ? '₹0.00'
                                            : '+₹$rewardRupees',
                                        style: TextStyle(
                                          fontSize: 14.5,
                                          fontWeight: FontWeight.w900,
                                          color: isApproved
                                              ? WarbaColors.success
                                              : isRejected
                                                  ? WarbaColors.inkMuted
                                                  : WarbaColors.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              if (isRejected &&
                                  b.rejectionReason.trim().isNotEmpty) ...[
                                const SizedBox(height: 10),
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 11,
                                    vertical: 8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: WarbaColors.dangerSoft,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    'Reason: ${b.rejectionReason}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: WarbaColors.danger,
                                    ),
                                  ),
                                ),
                              ],
                              if (previewImages.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: OutlinedButton.icon(
                                    onPressed: () =>
                                        showWarbaImagePreviewDialog(
                                      context,
                                      images: previewImages,
                                      title: 'ESTIMATE #${b.billNumber}',
                                    ),
                                    style: OutlinedButton.styleFrom(
                                      minimumSize: const Size(0, 34),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 4,
                                      ),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                    ),
                                    icon: const Icon(
                                      Icons.visibility_outlined,
                                      size: 15,
                                    ),
                                    label: Text(
                                      'Preview Bill (${previewImages.length} ${previewImages.length == 1 ? 'page' : 'pages'})',
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  final String label;
  final bool active;
  final Color color;
  final VoidCallback onTap;

  const _FilterChip({
    required this.label,
    required this.active,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
        decoration: BoxDecoration(
          color: active ? color : Colors.white,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: active ? color : WarbaColors.border,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: active ? Colors.white : WarbaColors.inkSecondary,
          ),
        ),
      ),
    );
  }
}
