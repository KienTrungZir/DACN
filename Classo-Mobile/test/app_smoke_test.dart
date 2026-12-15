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
    expect(find.text('Thời khóa biểu hôm nay (Lớp 10A1)'), findsOneWidget);
  });
}
