import 'package:flutter/material.dart';
import '../../app/theme.dart';

/// Official WARBA TRADERS circular maroon chevron-W emblem rendered crisply via CustomPainter.
class WarbaEmblem extends StatelessWidget {
  final double size;
  final bool elevatedCard;

  const WarbaEmblem({
    super.key,
    this.size = 44,
    this.elevatedCard = false,
  });

  @override
  Widget build(BuildContext context) {
    final emblem = CustomPaint(
      size: Size.square(elevatedCard ? size * 0.72 : size),
      painter: _WarbaEmblemPainter(),
    );

    if (!elevatedCard) return emblem;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(size * 0.24),
        boxShadow: [
          BoxShadow(
            color: WarbaColors.inkPrimary.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      alignment: Alignment.center,
      child: emblem,
    );
  }
}

class _WarbaEmblemPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final center = Offset(w / 2, h / 2);
    final radius = w * 0.46;

    canvas.save();
    canvas.clipPath(
      Path()..addOval(Rect.fromCircle(center: center, radius: radius)),
    );

    final maroon = Paint()..color = WarbaColors.primary;
    final white = Paint()..color = Colors.white;

    canvas.drawCircle(center, radius, maroon);

    // Upper white chevron peak
    final upperChevron = Path()
      ..moveTo(w * 0.50, h * 0.10)
      ..lineTo(w * 0.87, h * 0.45)
      ..lineTo(w * 0.87, h * 0.68)
      ..lineTo(w * 0.50, h * 0.33)
      ..lineTo(w * 0.13, h * 0.68)
      ..lineTo(w * 0.13, h * 0.45)
      ..close();
    canvas.drawPath(upperChevron, white);

    // Lower maroon cutout
    final lowerCutout = Path()
      ..moveTo(w * 0.50, h * 0.38)
      ..lineTo(w * 0.80, h * 0.68)
      ..lineTo(w * 0.80, h * 0.96)
      ..lineTo(w * 0.20, h * 0.96)
      ..lineTo(w * 0.20, h * 0.68)
      ..close();
    canvas.drawPath(lowerCutout, maroon);

    // Double architectural accent stripes
    final stripe1 = Path()
      ..moveTo(w * 0.50, h * 0.50)
      ..lineTo(w * 0.84, h * 0.82)
      ..lineTo(w * 0.84, h * 0.88)
      ..lineTo(w * 0.50, h * 0.56)
      ..lineTo(w * 0.16, h * 0.88)
      ..lineTo(w * 0.16, h * 0.82)
      ..close();
    canvas.drawPath(stripe1, white);

    final stripe2 = Path()
      ..moveTo(w * 0.50, h * 0.62)
      ..lineTo(w * 0.78, h * 0.88)
      ..lineTo(w * 0.78, h * 0.95)
      ..lineTo(w * 0.50, h * 0.69)
      ..lineTo(w * 0.22, h * 0.95)
      ..lineTo(w * 0.22, h * 0.88)
      ..close();
    canvas.drawPath(stripe2, white);

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
