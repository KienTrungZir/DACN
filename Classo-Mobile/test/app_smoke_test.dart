import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:classo_mobile/main.dart';

void main() {
  testWidgets('ClassoMobileApp renders login screen and navigates to Parent Home in demo mode',
      (WidgetTester tester) async {
    await tester.pumpWidget(const ClassoMobileApp());
    await tester.pumpAndSettle();

    expect(find.text('CLASSO'), findsOneWidget);
    expect(find.text('Đăng nhập tài khoản'), findsOneWidget);

    await tester.ensureVisible(find.text('Phụ huynh'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Phụ huynh'));
    await tester.pumpAndSettle();

    expect(find.text('CLASSO PHỤ HUYNH'), findsOneWidget);
    expect(find.text('Việc cần làm hôm nay (3)'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Thời khóa biểu hôm nay (Lớp 5A1)'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Thời khóa biểu hôm nay (Lớp 5A1)'), findsOneWidget);
  });
}
