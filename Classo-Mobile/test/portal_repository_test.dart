import 'package:flutter_test/flutter_test.dart';
import 'package:classo_mobile/data/repositories/portal_repository.dart';
import 'package:classo_mobile/data/services/classo_api_client.dart';
import 'package:classo_mobile/domain/models/portal_models.dart';

void main() {
  group('PortalRepository Sprint 13 features', () {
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
        roomKey: 'class:10A1',
        senderName: 'PH Trần Văn B',
        content: 'Cảm ơn thầy nhiều ạ!',
        isDemo: true,
      );
      expect(chatUpdated.last.content, 'Cảm ơn thầy nhiều ạ!');
    });
  });
}
