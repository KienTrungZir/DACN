import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../data/repositories/auth_repository.dart';
import '../../domain/models/auth_session.dart';
import 'classo_theme.dart';

class AppShellScaffold extends StatelessWidget {
  const AppShellScaffold({
    super.key,
    required this.navigationShell,
    required this.authRepository,
  });

  final StatefulNavigationShell navigationShell;
  final AuthRepository authRepository;

  List<NavigationDestination> _destinationsForRole(UserRole? role) {
    switch (role) {
      case UserRole.schoolAdmin:
        return const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard, color: ClassoColors.sapphireBlue),
            label: 'Điều hành',
          ),
          NavigationDestination(
            icon: Icon(Icons.bar_chart_outlined),
            selectedIcon: Icon(Icons.bar_chart, color: ClassoColors.sapphireBlue),
            label: 'Học lực',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications, color: ClassoColors.sapphireBlue),
            label: 'Thông báo',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: ClassoColors.sapphireBlue),
            label: 'Tài khoản',
          ),
        ];
      case UserRole.teacher:
        return const [
          NavigationDestination(
            icon: Icon(Icons.calendar_today_outlined),
            selectedIcon: Icon(Icons.calendar_today, color: ClassoColors.sapphireBlue),
            label: 'Lịch dạy',
          ),
          NavigationDestination(
            icon: Icon(Icons.fact_check_outlined),
            selectedIcon: Icon(Icons.fact_check, color: ClassoColors.sapphireBlue),
            label: 'Phân công',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications, color: ClassoColors.sapphireBlue),
            label: 'Thông báo',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: ClassoColors.sapphireBlue),
            label: 'Tài khoản',
          ),
        ];
      case UserRole.schoolNurse:
        return const [
          NavigationDestination(
            icon: Icon(Icons.medical_services_outlined),
            selectedIcon: Icon(Icons.medical_services, color: ClassoColors.sapphireBlue),
            label: 'Y tế',
          ),
          NavigationDestination(
            icon: Icon(Icons.medication_outlined),
            selectedIcon: Icon(Icons.medication, color: ClassoColors.sapphireBlue),
            label: 'Đơn thuốc',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications, color: ClassoColors.sapphireBlue),
            label: 'Thông báo',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: ClassoColors.sapphireBlue),
            label: 'Tài khoản',
          ),
        ];
      case UserRole.student:
        return const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: ClassoColors.sapphireBlue),
            label: 'Học tập',
          ),
          NavigationDestination(
            icon: Icon(Icons.school_outlined),
            selectedIcon: Icon(Icons.school, color: ClassoColors.sapphireBlue),
            label: 'Kết quả',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications, color: ClassoColors.sapphireBlue),
            label: 'Thông báo',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: ClassoColors.sapphireBlue),
            label: 'Tài khoản',
          ),
        ];
      case UserRole.parent:
      default:
        return const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: ClassoColors.sapphireBlue),
            label: 'Trang chủ',
          ),
          NavigationDestination(
            icon: Icon(Icons.school_outlined),
            selectedIcon: Icon(Icons.school, color: ClassoColors.sapphireBlue),
            label: 'Điểm số',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications, color: ClassoColors.sapphireBlue),
            label: 'Thông báo',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: ClassoColors.sapphireBlue),
            label: 'Tài khoản',
          ),
        ];
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: authRepository,
      builder: (context, _) {
        final role = authRepository.session?.role;
        return Scaffold(
          body: navigationShell,
          bottomNavigationBar: NavigationBar(
            selectedIndex: navigationShell.currentIndex,
            backgroundColor: Colors.white,
            indicatorColor: ClassoColors.sapphireBlue.withValues(alpha: 0.14),
            onDestinationSelected: (index) {
              navigationShell.goBranch(
                index,
                initialLocation: index == navigationShell.currentIndex,
              );
            },
            destinations: _destinationsForRole(role),
          ),
        );
      },
    );
  }
}
