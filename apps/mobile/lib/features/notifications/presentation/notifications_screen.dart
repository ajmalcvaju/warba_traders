import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  Future<void> _markRead(String id) async {
    try {
      await FirebaseFirestore.instance
          .collection('notifications')
          .doc(id)
          .update({'read': true, 'readAt': FieldValue.serverTimestamp()});
    } catch (_) {}
  }

  Future<void> _markAllRead(List<LiveNotificationItem> items) async {
    final unread = items.where((n) => !n.read).toList();
    if (unread.isEmpty) return;
    final batch = FirebaseFirestore.instance.batch();
    for (final n in unread) {
      batch.update(
        FirebaseFirestore.instance.collection('notifications').doc(n.id),
        {'read': true, 'readAt': FieldValue.serverTimestamp()},
      );
    }
    try {
      await batch.commit();
    } catch (_) {}
  }

  (IconData, Color, Color) _styleForType(String type) {
    switch (type) {
      case 'bill_rejected':
      case 'payout_rejected':
        return (
          Icons.cancel_outlined,
          WarbaColors.danger,
          WarbaColors.dangerSoft,
        );
      case 'bill_approved':
      case 'payout_paid':
      case 'account_approved':
        return (
          Icons.check_circle_outline_rounded,
          WarbaColors.success,
          WarbaColors.successSoft,
        );
      default:
        return (
          Icons.notifications_active_outlined,
          WarbaColors.primary,
          WarbaColors.primarySoft,
        );
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifications =
        ref.watch(liveNotificationsProvider).valueOrNull ?? const [];
    final hasUnread = notifications.any((n) => !n.read);

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (hasUnread)
            TextButton(
              onPressed: () => _markAllRead(notifications),
              child: const Text(
                'Mark all read',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
              ),
            ),
        ],
      ),
      body: notifications.isEmpty
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.notifications_none_rounded,
                      size: 46,
                      color: WarbaColors.inkSecondary,
                    ),
                    SizedBox(height: 12),
                    Text(
                      'No notifications yet',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    SizedBox(height: 6),
                    Text(
                      'Bill approval alerts, reward credits, and WARBA TRADERS offers will appear here live.',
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
              padding: const EdgeInsets.all(16),
              itemCount: notifications.length,
              separatorBuilder: (_, __) => const SizedBox(height: 12),
              itemBuilder: (context, i) {
                final n = notifications[i];
                final (icon, fg, bg) = _styleForType(n.type);
                final timeStr = n.createdAt != null
                    ? DateFormat('dd MMM, hh:mm a').format(n.createdAt!)
                    : '';
                return StaggeredEntrance(
                  index: i,
                  child: AnimatedPremiumCard(
                    onTap: () {
                      if (!n.read) _markRead(n.id);
                    },
                    borderRadius: BorderRadius.circular(20),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: bg,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Icon(icon, color: fg),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      n.title,
                                      style: TextStyle(
                                        fontWeight: n.read
                                            ? FontWeight.w700
                                            : FontWeight.w900,
                                        fontSize: 14,
                                      ),
                                    ),
                                  ),
                                  if (!n.read)
                                    Container(
                                      width: 8,
                                      height: 8,
                                      margin: const EdgeInsets.only(left: 6),
                                      decoration: const BoxDecoration(
                                        color: WarbaColors.primary,
                                        shape: BoxShape.circle,
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                n.body,
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  color: WarbaColors.inkSecondary,
                                  height: 1.35,
                                ),
                              ),
                              if (timeStr.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  timeStr,
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w600,
                                    color: WarbaColors.inkMuted,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
    );
  }
}
