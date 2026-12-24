import 'package:go_router/go_router.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/portal_repository.dart';
import '../../data/services/offline_cache_service.dart';
import '../../data/services/push_notification_service.dart';
import '../features/ai/views/ai_assistant_view.dart';
import '../features/auth/views/login_view.dart';
import '../features/chat/views/chat_view.dart';
import '../features/consents/views/consents_view.dart';
import '../features/feed/views/feed_view.dart';
import '../features/grades/views/grades_view.dart';
import '../features/home/views/home_shell_view.dart';
import '../features/leave_requests/views/leave_requests_view.dart';
import '../features/meals/views/meals_view.dart';
import '../features/medications/views/medications_view.dart';
import '../features/notifications/views/notifications_view.dart';
import '../features/profile/views/profile_view.dart';
import '../features/timetable/views/timetable_checklist_view.dart';
import '../features/tuition/views/tuition_view.dart';
import '../features/weekly_digest/views/weekly_digest_view.dart';
import 'app_shell_scaffold.dart';

GoRouter createAppRouter({
  required AuthRepository authRepository,
  required PortalRepository portalRepository,
  OfflineCacheService? cacheService,
  PushNotificationService? pushService,
}) {
  return GoRouter(
    initialLocation: '/login',
    refreshListenable: authRepository,
    redirect: (context, state) {
      final loggedIn = authRepository.isAuthenticated;
      final isLoggingIn = state.matchedLocation == '/login';
      if (!loggedIn && !isLoggingIn) return '/login';
      if (loggedIn && isLoggingIn) return '/home';
      return null;
    },
    routes: [
      GoRoute(
        path: '/login',
        builder: (context, state) => LoginView(authRepository: authRepository),
      ),
      GoRoute(
        path: '/leave-requests',
        builder: (context, state) => LeaveRequestsView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/feed',
        builder: (context, state) => FeedView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/chat',
        builder: (context, state) => ChatView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/ai',
        builder: (context, state) => AiAssistantView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/meals',
        builder: (context, state) => MealsView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/timetable',
        builder: (context, state) => TimetableChecklistView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/tuition',
        builder: (context, state) => TuitionView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/consents',
        builder: (context, state) => ConsentsView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/medications',
        builder: (context, state) => MedicationsView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      GoRoute(
        path: '/weekly-digest',
        builder: (context, state) => WeeklyDigestView(
          authRepository: authRepository,
          portalRepository: portalRepository,
        ),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return AppShellScaffold(
            navigationShell: navigationShell,
            authRepository: authRepository,
          );
        },
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/home',
                builder: (context, state) => HomeShellView(
                  authRepository: authRepository,
                  portalRepository: portalRepository,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/grades',
                builder: (context, state) => GradesView(
                  authRepository: authRepository,
                  portalRepository: portalRepository,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/notifications',
                builder: (context, state) => NotificationsView(
                  authRepository: authRepository,
                  portalRepository: portalRepository,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                builder: (context, state) => ProfileView(
                  authRepository: authRepository,
                  cacheService: cacheService,
                  pushService: pushService,
                ),
              ),
            ],
          ),
        ],
      ),
    ],
  );
}
