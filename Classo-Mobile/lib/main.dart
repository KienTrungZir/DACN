import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'data/repositories/auth_repository.dart';
import 'data/repositories/portal_repository.dart';
import 'data/services/classo_api_client.dart';
import 'ui/core/app_router.dart';
import 'ui/core/classo_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ClassoMobileApp());
}

class ClassoMobileApp extends StatefulWidget {
  const ClassoMobileApp({super.key});

  @override
  State<ClassoMobileApp> createState() => _ClassoMobileAppState();
}

class _ClassoMobileAppState extends State<ClassoMobileApp> {
  late final ClassoApiClient _apiClient;
  late final AuthRepository _authRepository;
  late final PortalRepository _portalRepository;
  late final RouterConfig<Object> _router;

  @override
  void initState() {
    super.initState();
    _apiClient = ClassoApiClient();
    _authRepository = AuthRepository(apiClient: _apiClient);
    _portalRepository = PortalRepository(apiClient: _apiClient);
    _router = createAppRouter(
      authRepository: _authRepository,
      portalRepository: _portalRepository,
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Classo — Sổ Liên Lạc Điện Tử',
      debugShowCheckedModeBanner: false,
      theme: ClassoTheme.light,
      routerConfig: _router,
      locale: const Locale('vi', 'VN'),
      supportedLocales: const [
        Locale('vi', 'VN'),
        Locale('en', 'US'),
      ],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
    );
  }
}
