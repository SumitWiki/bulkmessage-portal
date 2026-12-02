import { LoginPage } from '../../components/LoginPage';
import type {
  BrandConfig,
  PortalMode,
  PublicUser,
  RuntimeDomainConfig,
} from '../../types';

interface LoginPageRouteProps {
  brand: BrandConfig;
  portalMode: PortalMode;
  runtimeConfig: RuntimeDomainConfig | null;
  onAuthenticated: (user: PublicUser, portalMode: PortalMode) => void;
}

export function LoginRoutePage({
  brand,
  portalMode,
  runtimeConfig,
  onAuthenticated,
}: LoginPageRouteProps) {
  return (
    <LoginPage
      brand={brand}
      portalMode={portalMode}
      runtimeConfig={runtimeConfig}
      onAuthenticated={onAuthenticated}
    />
  );
}
