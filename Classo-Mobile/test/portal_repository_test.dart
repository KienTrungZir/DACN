import 'package:flutter_test/flutter_test.dart';
import 'package:classo_mobile/data/repositories/portal_repository.dart';
import 'package:classo_mobile/data/services/classo_api_client.dart';
import 'package:classo_mobile/domain/models/auth_session.dart';
import 'package:classo_mobile/domain/models/portal_models.dart';

void main() {
  group('PortalRepository Sprint 13 & Parent Portal Expansion features', () {
    test('submits leave request, toggles feed like, and appends chat message', () async {
      final repo = PortalRepository(apiClient: ClassoApiClient());

      final createdLeave = await repo.submitLeaveRequest(
        fromDate: '10/12/2026',
        toDate: '10/12/2026',
        reason: 'Đi khám răng',
        isDemo: true,
      );
      expect(createdLeave.status, LeaveRequestStatus.pending);
      final leaves = await repo.fetchLeaveRequests(isDemo: true);
      expect(leaves.first.reason, 'Đi khám răng');

      final feedBefore = await repo.fetchFeedPosts(isDemo: true);
      final firstId = feedBefore.first.id;
      final beforeLikes = feedBefore.first.likes;
      final feedAfter = repo.toggleFeedLike(firstId);
      expect(feedAfter.first.likes, beforeLikes + 1);

      final chatUpdated = await repo.sendChatMessage(
        roomKey: 'class:5A1',
        senderName: 'PH Trần Văn Minh',
        content: 'Cảm ơn cô nhiều ạ!',
        isDemo: true,
      );
      expect(chatUpdated.last.content, 'Cảm ơn cô nhiều ạ!');
    });

    test('supports Parent Action Center, Weekly Digest, Consents, Tuition QR, Medications & Meals in demo mode', () async {
      final repo = PortalRepository(apiClient: ClassoApiClient());

      final actions = await repo.fetchParentTodayActions(isDemo: true);
      expect(actions.length, greaterThanOrEqualTo(3));

      final digest = await repo.fetchWeeklyDigest(isDemo: true);
      expect(digest.studentName, 'Trần Minh Khang');
      expect(digest.templateSummary, contains('BẢN TÓM TẮT TUẦN'));

      final consentsBefore = await repo.fetchMyConsents(isDemo: true);
      expect(consentsBefore, isNotEmpty);
      await repo.respondConsent(
        formId: consentsBefore.first.formId,
        studentId: consentsBefore.first.studentId,
        decision: 'APPROVED',
        note: 'Gia đình đồng ý cho con tham gia',
        isDemo: true,
      );
      final consentsAfter = await repo.fetchMyConsents(isDemo: true);
      expect(consentsAfter.first.decision, 'APPROVED');

      final invoices = await repo.fetchMyTuition(isDemo: true);
      expect(invoices.length, 2);
      expect(invoices.first.vietQr?.qrImageUrl, contains('img.vietqr.io'));

      await repo.submitMedicationRequest(
        studentId: 'demo-student-1',
        medicineName: 'Vitamin C',
        dosage: '1 viên sau ăn trưa',
        scheduleTimes: const ['Sau ăn trưa (11:30)'],
        startDate: '2026-12-24',
        endDate: '2026-12-26',
        prescriptionImageUrl: 'https://placehold.co/600x400/eff6ff/1d4ed8?text=Don',
        isDemo: true,
      );
      final meds = await repo.fetchMedications(role: UserRole.schoolNurse, isDemo: true);
      expect(meds.first.medicineName, 'Vitamin C');
      await repo.reviewMedication(id: meds.first.id, approve: true, isDemo: true);
      final medsReviewed = await repo.fetchMedications(role: UserRole.schoolNurse, isDemo: true);
      expect(medsReviewed.first.status, 'APPROVED');

      final mealsBefore = await repo.fetchWeeklyMeals(isDemo: true);
      expect(mealsBefore.menu.length, 5);
      final targetDate = mealsBefore.menu.last.dateStr;
      await repo.requestMealCut(
        studentId: 'demo-student-1',
        mealDate: targetDate,
        isDemo: true,
      );
      await repo.updateDietaryProfile(
        studentId: 'demo-student-1',
        allergens: const ['Hải sản / Cá', 'Sữa bò'],
        otherAllergy: 'Mè',
        substituteNote: 'Đổi sang thịt nạc',
        isDemo: true,
      );
      final mealsAfter = await repo.fetchWeeklyMeals(isDemo: true);
      expect(mealsAfter.children.first.monthCutCount, 1);
      expect(mealsAfter.children.first.monthRefundAmount, 35000);
      expect(mealsAfter.children.first.allergens, contains('Sữa bò'));

      final checklist = await repo.fetchClassChecklist(classId: 'demo-class-5a1', isDemo: true);
      expect(checklist, isNotEmpty);
    });
  });
}
