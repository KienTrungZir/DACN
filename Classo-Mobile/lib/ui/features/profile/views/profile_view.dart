import 'package:flutter/material.dart';
import '../../../data/repositories/auth_repository.dart';
import '../../../domain/models/auth_session.dart';
import '../../core/classo_theme.dart';

class ProfileView extends StatelessWidget {
  const ProfileView({super.key, required this.authRepository});

  final AuthRepository authRepository;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: authRepository,
      builder: (context, _) {
        final session = authRepository.session;
        return Scaffold(
          appBar: AppBar(title: const Text('Tài khoản & Cài đặt')),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: ClassoColors.sapphireBlue,
                    child: Icon(Icons.person, color: Colors.white),
                  ),
                  title: Text(
                    session?.fullName ?? 'Người dùng Classo',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    '${session?.role.displayLabel ?? ''} · ${session?.schoolName ?? ''}',
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Column(
                  children: [
                    ListTile(
                      leading: const Icon(Icons.swap_horiz, color: ClassoColors.indigo),
                      title: const Text('Chuyển sang giao diện Phụ huynh (Demo)'),
                      onTap: () => authRepository.switchDemoRole(UserRole.parent),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.backpack_outlined, color: ClassoColors.emerald),
                      title: const Text('Chuyển sang giao diện Học sinh (Demo)'),
                      onTap: () => authRepository.switchDemoRole(UserRole.student),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              OutlinedButton.icon(
                onPressed: authRepository.logout,
                style: OutlinedButton.styleFrom(
                  foregroundColor: ClassoColors.rose,
                  side: const BorderSide(color: ClassoColors.rose),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                icon: const Icon(Icons.logout),
                label: const Text('Đăng xuất', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        );
      },
    );
  }
}
