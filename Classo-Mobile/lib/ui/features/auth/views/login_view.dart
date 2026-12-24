import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/services/classo_api_client.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../core/classo_theme.dart';

class LoginView extends StatefulWidget {
  const LoginView({super.key, required this.authRepository});

  final AuthRepository authRepository;

  @override
  State<LoginView> createState() => _LoginViewState();
}

class _LoginViewState extends State<LoginView> {
  final _phoneController = TextEditingController(text: '0900000004');
  final _passwordController = TextEditingController(text: 'Password@123');
  bool _isLoading = false;
  String? _errorText;

  @override
  void dispose() {
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleLogin() async {
    setState(() {
      _isLoading = true;
      _errorText = null;
    });
    try {
      await widget.authRepository.login(
        phone: _phoneController.text,
        password: _passwordController.text,
      );
    } on ApiException catch (e) {
      setState(() => _errorText = e.message);
    } catch (_) {
      setState(
        () => _errorText =
            'Không kết nối được Backend API. Bạn có thể dùng chế độ Demo bên dưới.',
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: ClassoColors.deepNavy,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      CircleAvatar(
                        radius: 24,
                        backgroundColor: ClassoColors.sapphireBlue,
                        child: Icon(Icons.school, color: Colors.white, size: 28),
                      ),
                      SizedBox(width: 12),
                      Flexible(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'CLASSO',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 24,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.2,
                              ),
                            ),
                            Text(
                              'Sổ Liên Lạc Điện Tử Thông Minh',
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Đăng nhập tài khoản',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: ClassoColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 4),
                          const Text(
                            'Dành cho Phụ huynh & Học sinh Trường Tiểu học Kim Đồng',
                            style: TextStyle(fontSize: 12, color: ClassoColors.textSecondary),
                          ),
                          const SizedBox(height: 16),
                          TextField(
                            controller: _phoneController,
                            keyboardType: TextInputType.phone,
                            decoration: const InputDecoration(
                              labelText: 'Số điện thoại',
                              prefixIcon: Icon(Icons.phone_outlined),
                            ),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _passwordController,
                            obscureText: true,
                            decoration: const InputDecoration(
                              labelText: 'Mật khẩu',
                              prefixIcon: Icon(Icons.lock_outline),
                            ),
                          ),
                          if (_errorText != null) ...[
                            const SizedBox(height: 12),
                            Text(
                              _errorText!,
                              style: const TextStyle(
                                color: ClassoColors.rose,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                          const SizedBox(height: 16),
                          FilledButton(
                            onPressed: _isLoading ? null : _handleLogin,
                            style: FilledButton.styleFrom(
                              backgroundColor: ClassoColors.sapphireBlue,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: _isLoading
                                ? const SizedBox(
                                    height: 18,
                                    width: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Text(
                                    'Đăng nhập',
                                    style: TextStyle(fontWeight: FontWeight.bold),
                                  ),
                          ),
                          const SizedBox(height: 16),
                          const Divider(),
                          const SizedBox(height: 8),
                          const Text(
                            'Điền nhanh tài khoản DB thật (Mật khẩu: Password@123)',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: ClassoColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            alignment: WrapAlignment.center,
                            children: [
                              ActionChip(
                                label: const Text('BGH', style: TextStyle(fontSize: 11)),
                                onPressed: () {
                                  _phoneController.text = '0900000002';
                                  _passwordController.text = 'Password@123';
                                },
                              ),
                              ActionChip(
                                label: const Text('Giáo viên', style: TextStyle(fontSize: 11)),
                                onPressed: () {
                                  _phoneController.text = '0900000003';
                                  _passwordController.text = 'Password@123';
                                },
                              ),
                              ActionChip(
                                label: const Text('Phụ huynh (DB)', style: TextStyle(fontSize: 11)),
                                onPressed: () {
                                  _phoneController.text = '0900000004';
                                  _passwordController.text = 'Password@123';
                                },
                              ),
                              ActionChip(
                                label: const Text('Học sinh (DB)', style: TextStyle(fontSize: 11)),
                                onPressed: () {
                                  _phoneController.text = '0900000005';
                                  _passwordController.text = 'Password@123';
                                },
                              ),
                              ActionChip(
                                label: const Text('Y tế trường', style: TextStyle(fontSize: 11)),
                                onPressed: () {
                                  _phoneController.text = '0900000006';
                                  _passwordController.text = 'Password@123';
                                },
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          const Text(
                            'Hoặc trải nghiệm nhanh (Chế độ Demo)',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: ClassoColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () =>
                                      widget.authRepository.loginDemo(UserRole.parent),
                                  icon: const Icon(Icons.family_restroom, size: 18),
                                  label: const Text('Phụ huynh'),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () =>
                                      widget.authRepository.loginDemo(UserRole.student),
                                  icon: const Icon(Icons.backpack_outlined, size: 18),
                                  label: const Text('Học sinh'),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
