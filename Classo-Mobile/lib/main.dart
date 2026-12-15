import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'data/repositories/auth_repository.dart';
import 'data/repositories/portal_repository.dart';
import 'data/services/classo_api_client.dart';
import 'data/services/offline_cache_service.dart';
import 'data/services/push_notification_service.dart';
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
  late final OfflineCacheService _cacheService;
  late final PushNotificationService _pushService;
  late final AuthRepository _authRepository;
  late final PortalRepository _portalRepository;
  late final RouterConfig<Object> _router;

  @override
  void initState() {
    super.initState();
    _apiClient = ClassoApiClient();
    _cacheService = OfflineCacheService();
    _pushService = PushNotificationService(apiClient: _apiClient);
    _authRepository = AuthRepository(
      apiClient: _apiClient,
      cacheService: _cacheService,
      pushService: _pushService,
    );
    _portalRepository = PortalRepository(
      apiClient: _apiClient,
      cacheService: _cacheService,
    );
    _router = createAppRouter(
      authRepository: _authRepository,
      portalRepository: _portalRepository,
      cacheService: _cacheService,
      pushService: _pushService,
    );
    _authRepository.restoreSession();
    _pushService.loadPreferences();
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
