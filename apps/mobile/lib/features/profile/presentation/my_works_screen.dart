import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import '../../../app/theme.dart';
import '../../../core/motion/animated_components.dart';
import '../../../core/services/live_firestore_providers.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/warba_dialogs.dart';

class MyWorksScreen extends ConsumerStatefulWidget {
  const MyWorksScreen({super.key});

  @override
  ConsumerState<MyWorksScreen> createState() => _MyWorksScreenState();
}

class _MyWorksScreenState extends ConsumerState<MyWorksScreen> {
  static const _categories = [
    'Plumbing & Pipes',
    'Bathroom & Sanitary',
    'Water Tank & Motor',
    'Electrical & Lighting',
    'Repair & Maintenance',
    'Other',
  ];

  String _selectedFilter = 'All';
  final _picker = ImagePicker();

  Uint8List? _decodeDataUrl(String url) {
    if (!url.startsWith('data:image') || !url.contains(',')) return null;
    try {
      return base64Decode(url.split(',').last);
    } catch (_) {
      return null;
    }
  }

  ImageProvider? _imageProviderFor(String url) {
    if (url.isEmpty) return null;
    if (url.startsWith('http')) return NetworkImage(url);
    final bytes = _decodeDataUrl(url);
    return bytes != null ? MemoryImage(bytes) : null;
  }

  Future<void> _shareWork(LivePlumberWork work, LiveUserProfile? profile) async {
    final plumberName = profile?.fullName ?? 'WARBA Registered Plumber';
    final plumberPhone = profile?.mobile ?? '';
    final caption = StringBuffer()
      ..writeln('*${work.title}*')
      ..writeln('Category: ${work.category}');
    if (work.location.isNotEmpty) caption.writeln('Location: ${work.location}');
    if (work.completedDate.isNotEmpty) {
      caption.writeln('Completed: ${work.completedDate}');
    }
    if (work.description.isNotEmpty) {
      caption
        ..writeln()
        ..writeln(work.description);
    }
    caption
      ..writeln()
      ..write('Done by $plumberName')
      ..write(plumberPhone.isNotEmpty ? ' ($plumberPhone)' : '')
      ..write('\nWARBA TRADERS Verified Plumber · Pullaloor, Calicut');

    final text = caption.toString();
    try {
      final dir = await getTemporaryDirectory();
      final xFiles = <XFile>[];
      final photos = work.allPhotos;
      for (int i = 0; i < photos.length; i++) {
        final bytes = _decodeDataUrl(photos[i]);
        if (bytes != null && bytes.isNotEmpty) {
          final file = File(
            '${dir.path}/warba_work_${work.id.isNotEmpty ? work.id : DateTime.now().millisecondsSinceEpoch}_$i.jpg',
          );
          await file.writeAsBytes(bytes, flush: true);
          xFiles.add(XFile(file.path));
        }
      }
      if (xFiles.isNotEmpty) {
        await Share.shareXFiles(xFiles, text: text);
        return;
      }
      await Share.share(text);
    } catch (_) {
      await Share.share(text);
    }
  }

  Future<void> _confirmDeleteWork(
    LivePlumberWork target,
    List<LivePlumberWork> currentWorks,
  ) async {
    await showWarbaPopupDialog(
      context,
      title: 'Delete Work?',
      message:
          'Remove "${target.title}" from your My Works portfolio permanently?',
      icon: Icons.delete_outline_rounded,
      accentColor: WarbaColors.danger,
      accentSoftColor: WarbaColors.dangerSoft,
      primaryLabel: 'Delete',
      secondaryLabel: 'Cancel',
      onPrimary: () async {
        final updated =
            currentWorks.where((w) => w.id != target.id).toList();
        final res = await WarbaLiveActions.savePlumberWorks(updated);
        if (!mounted) return;
        if (!res.ok) {
          showWarbaPopupDialog(
            context,
            title: 'Delete Failed',
            message: res.error ?? 'Could not delete work.',
            icon: Icons.error_outline_rounded,
          );
        }
      },
    );
  }

  Future<void> _openWorkEditorSheet({
    LivePlumberWork? existing,
    required List<LivePlumberWork> currentWorks,
  }) async {
    final titleCtrl = TextEditingController(text: existing?.title ?? '');
    final locationCtrl = TextEditingController(text: existing?.location ?? '');
    final dateCtrl = TextEditingController(
      text: existing?.completedDate.isNotEmpty == true
          ? existing!.completedDate
          : DateFormat('dd MMM yyyy').format(DateTime.now()),
    );
    final descCtrl = TextEditingController(text: existing?.description ?? '');
    String category = existing?.category ?? _categories.first;
    final List<String> photoUrls =
        List<String>.from(existing?.allPhotos ?? const <String>[]);
    const int maxPhotosPerWork = 6;
    bool sheetSaving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final photoProviders = photoUrls
              .map(_imageProviderFor)
              .whereType<ImageProvider>()
              .toList();

          Future<void> captureCameraPhoto() async {
            if (photoUrls.length >= maxPhotosPerWork) {
              showWarbaPopupDialog(
                ctx,
                title: 'Photo Limit Reached',
                message: 'You can add up to $maxPhotosPerWork photos per work.',
                icon: Icons.photo_library_outlined,
                accentColor: WarbaColors.warning,
                accentSoftColor: WarbaColors.warningSoft,
              );
              return;
            }
            try {
              final picked = await _picker.pickImage(
                source: ImageSource.camera,
                imageQuality: 42,
                maxWidth: 640,
              );
              if (picked == null) return;
              final bytes = await picked.readAsBytes();
              setSheetState(() {
                photoUrls.add('data:image/jpeg;base64,${base64Encode(bytes)}');
              });
            } catch (_) {
              if (!mounted) return;
              showWarbaPopupDialog(
                context,
                title: 'Photo Unavailable',
                message: 'Could not open camera. Please check permissions.',
                icon: Icons.photo_camera_outlined,
              );
            }
          }

          Future<void> pickMultipleFromGallery() async {
            final remaining = maxPhotosPerWork - photoUrls.length;
            if (remaining <= 0) {
              showWarbaPopupDialog(
                ctx,
                title: 'Photo Limit Reached',
                message: 'You can add up to $maxPhotosPerWork photos per work.',
                icon: Icons.photo_library_outlined,
                accentColor: WarbaColors.warning,
                accentSoftColor: WarbaColors.warningSoft,
              );
              return;
            }
            try {
              final pickedList = await _picker.pickMultiImage(
                imageQuality: 42,
                maxWidth: 640,
              );
              if (pickedList.isEmpty) return;
              final encoded = <String>[];
              for (final picked in pickedList.take(remaining)) {
                final bytes = await picked.readAsBytes();
                encoded.add('data:image/jpeg;base64,${base64Encode(bytes)}');
              }
              if (encoded.isNotEmpty) {
                setSheetState(() {
                  photoUrls.addAll(encoded);
                });
              }
            } catch (_) {
              if (!mounted) return;
              showWarbaPopupDialog(
                context,
                title: 'Photo Unavailable',
                message: 'Could not open gallery. Please check permissions.',
                icon: Icons.photo_library_outlined,
              );
            }
          }

          return SafeArea(
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                16,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: WarbaColors.border,
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      existing == null ? 'Add Completed Work' : 'Edit Work',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Showcase your completed plumbing jobs with photos & details.',
                      style: TextStyle(
                        fontSize: 12,
                        color: WarbaColors.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Multi-Photo Picker + Thumbnail Strip
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Work Photos',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: WarbaColors.inkSecondary,
                          ),
                        ),
                        StatusPill(
                          label: '${photoUrls.length} / $maxPhotosPerWork Photos',
                          fg: WarbaColors.primary,
                          bg: WarbaColors.primarySoft,
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (photoProviders.isNotEmpty) ...[
                      SizedBox(
                        height: 98,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: photoUrls.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 8),
                          itemBuilder: (_, idx) {
                            final prov = _imageProviderFor(photoUrls[idx]);
                            if (prov == null) return const SizedBox.shrink();
                            return Stack(
                              children: [
                                GestureDetector(
                                  onTap: () => showWarbaImagePreviewDialog(
                                    context,
                                    images: photoProviders,
                                    title: titleCtrl.text.trim().isEmpty
                                        ? 'Work Photos (${photoProviders.length})'
                                        : titleCtrl.text.trim(),
                                  ),
                                  child: ClipRRect(
                                    borderRadius: BorderRadius.circular(14),
                                    child: Image(
                                      image: prov,
                                      width: 98,
                                      height: 98,
                                      fit: BoxFit.cover,
                                    ),
                                  ),
                                ),
                                if (idx == 0)
                                  Positioned(
                                    left: 5,
                                    bottom: 5,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.black.withValues(alpha: 0.68),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: const Text(
                                        'Cover',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 9.5,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                  ),
                                Positioned(
                                  top: 4,
                                  right: 4,
                                  child: GestureDetector(
                                    onTap: () => setSheetState(
                                      () => photoUrls.removeAt(idx),
                                    ),
                                    child: Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: const BoxDecoration(
                                        color: WarbaColors.danger,
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(
                                        Icons.close_rounded,
                                        color: Colors.white,
                                        size: 13,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            );
                          },
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: captureCameraPhoto,
                            icon: const Icon(Icons.camera_alt_outlined, size: 17),
                            label: const Text(
                              'Capture Photo',
                              style: TextStyle(fontSize: 12.5),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: pickMultipleFromGallery,
                            icon: const Icon(Icons.photo_library_outlined,
                                size: 17),
                            label: const Text(
                              'Add Photos',
                              style: TextStyle(fontSize: 12.5),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    TextField(
                      controller: titleCtrl,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: const InputDecoration(
                        labelText: 'Work Title *',
                        hintText: 'e.g., 2BHK Bathroom Concealed Plumbing',
                      ),
                    ),
                    const SizedBox(height: 12),

                    const Text(
                      'Work Category',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: WarbaColors.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: _categories.map((cat) {
                        final selected = category == cat;
                        return ChoiceChip(
                          label: Text(
                            cat,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: selected
                                  ? WarbaColors.primary
                                  : WarbaColors.inkPrimary,
                            ),
                          ),
                          selected: selected,
                          selectedColor: WarbaColors.primarySoft,
                          onSelected: (_) =>
                              setSheetState(() => category = cat),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 12),

                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: locationCtrl,
                            textCapitalization: TextCapitalization.words,
                            decoration: const InputDecoration(
                              labelText: 'Location',
                              hintText: 'e.g., Pullaloor, Calicut',
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: TextField(
                            controller: dateCtrl,
                            readOnly: true,
                            onTap: () async {
                              final picked = await showDatePicker(
                                context: ctx,
                                initialDate: DateTime.now(),
                                firstDate: DateTime(2015),
                                lastDate: DateTime.now().add(
                                  const Duration(days: 30),
                                ),
                              );
                              if (picked != null) {
                                setSheetState(() {
                                  dateCtrl.text =
                                      DateFormat('dd MMM yyyy').format(picked);
                                });
                              }
                            },
                            decoration: const InputDecoration(
                              labelText: 'Completed Date',
                              suffixIcon: Icon(
                                Icons.calendar_today_outlined,
                                size: 16,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    TextField(
                      controller: descCtrl,
                      maxLines: 3,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: const InputDecoration(
                        labelText: 'Work Details / Notes (Optional)',
                        hintText:
                            'Describe pipe sizes, fittings, sanitary items installed...',
                      ),
                    ),
                    const SizedBox(height: 18),

                    AnimatedGradientButton(
                      label: existing == null ? 'Save Work' : 'Update Work',
                      icon: Icons.check_circle_outline_rounded,
                      loading: sheetSaving,
                      onPressed: () async {
                        if (titleCtrl.text.trim().isEmpty) {
                          showWarbaPopupDialog(
                            context,
                            title: 'Work Title Required',
                            message: 'Please enter a title for your work.',
                            icon: Icons.edit_note_rounded,
                            accentColor: WarbaColors.warning,
                            accentSoftColor: WarbaColors.warningSoft,
                          );
                          return;
                        }
                        if (existing == null && currentWorks.length >= 12) {
                          showWarbaPopupDialog(
                            context,
                            title: 'Portfolio Limit Reached',
                            message:
                                'You can store up to 12 works in your portfolio. Delete an older work to add a new one.',
                            icon: Icons.info_outline_rounded,
                            accentColor: WarbaColors.warning,
                            accentSoftColor: WarbaColors.warningSoft,
                          );
                          return;
                        }
                        setSheetState(() => sheetSaving = true);
                        final newWork = LivePlumberWork(
                          id: existing?.id ??
                              DateTime.now().millisecondsSinceEpoch.toString(),
                          title: titleCtrl.text.trim(),
                          category: category,
                          location: locationCtrl.text.trim(),
                          completedDate: dateCtrl.text.trim(),
                          description: descCtrl.text.trim(),
                          photoUrl: photoUrls.isNotEmpty ? photoUrls.first : '',
                          photoUrls: List<String>.from(photoUrls),
                        );
                        final updated = existing == null
                            ? [newWork, ...currentWorks]
                            : currentWorks
                                .map((w) => w.id == existing.id ? newWork : w)
                                .toList();
                        final res =
                            await WarbaLiveActions.savePlumberWorks(updated);
                        if (!ctx.mounted) return;
                        setSheetState(() => sheetSaving = false);
                        if (!res.ok) {
                          showWarbaPopupDialog(
                            ctx,
                            title: 'Save Failed',
                            message: res.error ?? 'Could not save work.',
                            icon: Icons.error_outline_rounded,
                          );
                          return;
                        }
                        Navigator.of(ctx).pop();
                        if (mounted) {
                          showWarbaPopupDialog(
                            context,
                            title: existing == null
                                ? 'Work Added!'
                                : 'Work Updated!',
                            message:
                                '"${newWork.title}" has been saved to your live portfolio.',
                            icon: Icons.handyman_rounded,
                            accentColor: WarbaColors.success,
                            accentSoftColor: WarbaColors.successSoft,
                            primaryLabel: 'Done',
                          );
                        }
                      },
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(liveUserProfileProvider).valueOrNull;
    final works = profile?.works ?? const <LivePlumberWork>[];
    final filtered = _selectedFilter == 'All'
        ? works
        : works.where((w) => w.category == _selectedFilter).toList();

    return Scaffold(
      backgroundColor: WarbaColors.canvas,
      appBar: AppBar(
        title: const Text('My Works & Portfolio'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: Center(
              child: StatusPill(
                label: '${works.length} ${works.length == 1 ? 'Work' : 'Works'}',
                fg: WarbaColors.primary,
                bg: WarbaColors.primarySoft,
              ),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openWorkEditorSheet(currentWorks: works),
        backgroundColor: WarbaColors.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_a_photo_outlined, size: 19),
        label: const Text(
          'Add Work',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
        children: [
          // Header Banner
          Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF8F1422), Color(0xFF5D0C16)],
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              children: [
                Container(
                  height: 42,
                  width: 42,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(
                    Icons.handyman_rounded,
                    color: Colors.white,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Plumber Work Showcase',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 14.5,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Add photos of your completed projects & share them with customers.',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.85),
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Category Filter Strip
          SizedBox(
            height: 36,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: ['All', ..._categories].map((cat) {
                final selected = _selectedFilter == cat;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(
                      cat,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: selected
                            ? Colors.white
                            : WarbaColors.inkPrimary,
                      ),
                    ),
                    selected: selected,
                    selectedColor: WarbaColors.primary,
                    backgroundColor: Colors.white,
                    side: BorderSide(
                      color: selected ? WarbaColors.primary : WarbaColors.border,
                    ),
                    onSelected: (_) => setState(() => _selectedFilter = cat),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 14),

          if (filtered.isEmpty)
            AnimatedEmptyState(
              icon: Icons.handyman_outlined,
              title: works.isEmpty
                  ? 'No Works Added Yet'
                  : 'No Works in $_selectedFilter',
              message: works.isEmpty
                  ? 'Tap "Add Work" below to upload photos and details of your completed plumbing jobs.'
                  : 'Tap another category above or add a new work under $_selectedFilter.',
              actionLabel: 'Add First Work',
              onAction: () => _openWorkEditorSheet(currentWorks: works),
            )
          else
            ...filtered.map((work) {
              final imgProvider = _imageProviderFor(work.photoUrl);
              return Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: AnimatedPremiumCard(
                  padding: EdgeInsets.zero,
                  borderRadius: BorderRadius.circular(22),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (imgProvider != null) ...[
                        GestureDetector(
                          onTap: () {
                            final allProviders = work.allPhotos
                                .map(_imageProviderFor)
                                .whereType<ImageProvider>()
                                .toList();
                            showWarbaImagePreviewDialog(
                              context,
                              images: allProviders.isNotEmpty
                                  ? allProviders
                                  : [imgProvider],
                              title: work.title,
                            );
                          },
                          child: ClipRRect(
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(21),
                            ),
                            child: Stack(
                              children: [
                                Image(
                                  image: imgProvider,
                                  width: double.infinity,
                                  height: 190,
                                  fit: BoxFit.cover,
                                ),
                                Positioned(
                                  top: 10,
                                  left: 10,
                                  child: StatusPill(
                                    label: work.category,
                                    fg: WarbaColors.primary,
                                    bg: Colors.white.withValues(alpha: 0.94),
                                  ),
                                ),
                                if (work.allPhotos.length > 1)
                                  Positioned(
                                    top: 10,
                                    right: 10,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 9,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.black.withValues(alpha: 0.7),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          const Icon(
                                            Icons.collections_outlined,
                                            size: 12,
                                            color: Colors.white,
                                          ),
                                          const SizedBox(width: 4),
                                          Text(
                                            '${work.allPhotos.length} Photos',
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 10.5,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                Positioned(
                                  bottom: 10,
                                  right: 10,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 9,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.black.withValues(alpha: 0.65),
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.zoom_in_rounded,
                                          size: 13,
                                          color: Colors.white,
                                        ),
                                        SizedBox(width: 4),
                                        Text(
                                          'Preview',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        if (work.allPhotos.length > 1)
                          SizedBox(
                            height: 62,
                            child: ListView.separated(
                              padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                              scrollDirection: Axis.horizontal,
                              itemCount: work.allPhotos.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(width: 6),
                              itemBuilder: (_, photoIdx) {
                                final thumbProv =
                                    _imageProviderFor(work.allPhotos[photoIdx]);
                                if (thumbProv == null) {
                                  return const SizedBox.shrink();
                                }
                                return GestureDetector(
                                  onTap: () {
                                    final allProviders = work.allPhotos
                                        .map(_imageProviderFor)
                                        .whereType<ImageProvider>()
                                        .toList();
                                    showWarbaImagePreviewDialog(
                                      context,
                                      images: allProviders,
                                      title: work.title,
                                    );
                                  },
                                  child: ClipRRect(
                                    borderRadius: BorderRadius.circular(10),
                                    child: Image(
                                      image: thumbProv,
                                      width: 54,
                                      height: 54,
                                      fit: BoxFit.cover,
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                      ],
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (imgProvider == null) ...[
                              StatusPill(
                                label: work.category,
                                fg: WarbaColors.primary,
                                bg: WarbaColors.primarySoft,
                              ),
                              const SizedBox(height: 8),
                            ],
                            Text(
                              work.title,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: WarbaColors.inkPrimary,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 12,
                              runSpacing: 4,
                              children: [
                                if (work.location.isNotEmpty)
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(
                                        Icons.location_on_outlined,
                                        size: 14,
                                        color: WarbaColors.inkMuted,
                                      ),
                                      const SizedBox(width: 3),
                                      Text(
                                        work.location,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: WarbaColors.inkSecondary,
                                        ),
                                      ),
                                    ],
                                  ),
                                if (work.completedDate.isNotEmpty)
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(
                                        Icons.calendar_today_outlined,
                                        size: 13,
                                        color: WarbaColors.inkMuted,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        work.completedDate,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: WarbaColors.inkSecondary,
                                        ),
                                      ),
                                    ],
                                  ),
                              ],
                            ),
                            if (work.description.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Text(
                                work.description,
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  height: 1.45,
                                  color: WarbaColors.inkSecondary,
                                ),
                              ),
                            ],
                            const SizedBox(height: 12),
                            const Divider(height: 1, color: WarbaColors.border),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                TextButton.icon(
                                  onPressed: () => _shareWork(work, profile),
                                  icon: const Icon(Icons.share_outlined,
                                      size: 16),
                                  label: const Text(
                                    'Share',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                TextButton.icon(
                                  onPressed: () => _openWorkEditorSheet(
                                    existing: work,
                                    currentWorks: works,
                                  ),
                                  icon: const Icon(Icons.edit_outlined,
                                      size: 16),
                                  label: const Text(
                                    'Edit',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                const Spacer(),
                                IconButton(
                                  onPressed: () =>
                                      _confirmDeleteWork(work, works),
                                  icon: const Icon(
                                    Icons.delete_outline_rounded,
                                    color: WarbaColors.danger,
                                    size: 20,
                                  ),
                                  tooltip: 'Delete Work',
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
