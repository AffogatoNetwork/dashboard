import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { signOut } from 'firebase/auth';
import {
  AiOutlineClose,
  AiOutlineMenu,
  AiOutlineMenuFold,
  AiOutlineMenuUnfold,
} from 'react-icons/ai';
import routes from '../config/routes';
import { APP_COMMIT, APP_VERSION } from '../config/version';
import { authData, UserData } from '../db/firebase';
import { useAuthContext } from '../states/AuthContext';
import { getCurrentCoopName } from '../utils/utils';
import CoopLogo from './common/CoopLogo';
import LangChooser from './common/LangChooser';
import { HomeIcon } from './icons/home';
import { ProfileIcon } from './icons/profile';
import { VerifiedIcon } from './icons/verified-icon';
import { LandscapeIcon } from './icons/landscape';
import { AgricultureIcon } from './icons/agriculture';
import { VoteIcon } from './icons/vote-icon';
import { LogOutIcon } from './icons/logout';
import { IconLogin } from './icons/login';

type MenuItem = {
  title: string;
  icon: React.ElementType;
  href: string;
};

/** Sidebar links for each cooperative. */
const getMenuItems = (company: string): MenuItem[] => {
  const home: MenuItem = { title: 'home', icon: HomeIcon, href: routes.home };

  if (company === 'CAFEPSA') {
    return [
      home,
      { title: 'producers profile', icon: ProfileIcon, href: routes.cafepsaFarmers },
      { title: 'module-farms', icon: LandscapeIcon, href: routes.cafepsaFarms },
      { title: 'coffe-batches-benefied', icon: AgricultureIcon, href: routes.cafepsaBatches },
      { title: 'certifications', icon: VerifiedIcon, href: routes.cafepsaCertification },
    ];
  }

  if (company === 'PROEXO') {
    return [
      home,
      { title: 'farmers', icon: ProfileIcon, href: routes.productores },
      { title: 'farms', icon: LandscapeIcon, href: routes.fincas },
      { title: 'coffe-batches-benefied', icon: AgricultureIcon, href: routes.cafepsaBatches },
      { title: 'certifications', icon: VerifiedIcon, href: routes.cafepsaCertification },
    ];
  }

  return [
    home,
    { title: 'farmers', icon: ProfileIcon, href: routes.productores },
    { title: 'farms', icon: LandscapeIcon, href: routes.fincas },
    { title: 'batches', icon: AgricultureIcon, href: routes.lotes },
    { title: 'certifications', icon: VerifiedIcon, href: routes.certificacion },
  ];
};

const TONES = {
  default: 'hover:bg-amber-50 hover:text-amber-900 focus-visible:ring-amber-500',
  muted: 'justify-center font-bold bg-gray-50 text-gray-600 hover:bg-amber-50 hover:text-amber-900 focus-visible:ring-amber-500',
  danger: 'justify-center font-bold bg-gray-50 text-gray-600 hover:bg-red-50 hover:text-red-700 focus-visible:ring-red-500',
};

type NavButtonProps = {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  collapsed: boolean;
  active?: boolean;
  tone?: keyof typeof TONES;
};

/** A sidebar row. Labels are always visible in the mobile drawer; on md+ they hide when the rail is collapsed. */
const NavButton = ({
  icon: Icon,
  label,
  onClick,
  collapsed,
  active = false,
  tone = 'default',
}: NavButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-current={active ? 'page' : undefined}
    className={[
      'flex min-h-12 w-full items-center gap-4 rounded-lg px-4 py-2 text-left text-sm font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2',
      TONES[tone],
      active ? 'border-l-4 border-amber-900 bg-amber-50 text-amber-900' : '',
      collapsed ? 'md:justify-center md:border-l-0 md:px-0' : '',
    ].join(' ')}
  >
    <span className="flex w-6 flex-shrink-0 items-center justify-center">
      <Icon />
    </span>
    <span className={`line-clamp-2 ${collapsed ? 'md:sr-only' : ''}`}>{label}</span>
  </button>
);

/** Rail starts collapsed on tablets and expanded on desktops. */
const DESKTOP_QUERY = '(min-width: 1024px)';

export default function SideBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { authContext, authState } = useAuthContext();
  const [state] = authState;
  const auth = authData();

  const [menuItems] = useState(() => getMenuItems(getCurrentCoopName()));
  const [ownerAddress, setOwnerAddress] = useState('');
  const [userData, setUserData] = useState<any>({ name: '', email: '', photo: '' });
  const [isOpen, setIsOpen] = useState(false); // mobile drawer
  const [isCollapsed, setIsCollapsed] = useState(
    () => !window.matchMedia(DESKTOP_QUERY).matches,
  ); // md+ rail

  useEffect(() => {
    const loadProvider = async () => {
      if (state.provider != null) {
        const signer = state.provider.getSigner();
        const address = await signer.getAddress();
        setOwnerAddress(address);
        localStorage.setItem('addres', ownerAddress);
      }
      localStorage.setItem('addres', ownerAddress);
    };

    setUserData(UserData());
    loadProvider();
  }, []);

  // Close the mobile drawer with Escape.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const go = (path: string, options?: { replace?: boolean }) => {
    navigate(path, options);
    setIsOpen(false);
  };

  const logout = () => {
    signOut(auth)
      .then(() => {
        localStorage.removeItem('user');
        localStorage.removeItem('email');
        navigate('/');
      })
      .catch(() => { });

    authContext.signOut();
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex h-14 flex-shrink-0 items-center gap-3 border-b border-gray-100 bg-base-100 px-2 md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t('open-menu') as string}
          aria-expanded={isOpen}
          aria-controls="app-sidebar"
          className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-amber-50 hover:text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <AiOutlineMenu size={24} />
        </button>
        <div className="h-9 w-9 flex-shrink-0">
          <CoopLogo className="h-full w-full object-contain" />
        </div>
      </header>

      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />

      <aside
        id="app-sidebar"
        className={[
          // Mobile: off-canvas drawer
          'fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-gray-100 bg-base-100 shadow-xl transition-[transform,width,visibility] duration-300',
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
          // Tablet/desktop: in-flow rail
          'md:visible md:relative md:z-auto md:max-w-none md:flex-shrink-0 md:translate-x-0 md:shadow-none',
          isCollapsed ? 'md:w-20' : 'md:w-64',
        ].join(' ')}
      >
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label={t('close-menu') as string}
          className="absolute right-2 top-2 rounded-lg p-2 text-gray-500 transition-colors hover:bg-amber-50 hover:text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 md:hidden"
        >
          <AiOutlineClose size={20} />
        </button>
        <button
          type="button"
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          aria-label={(isCollapsed ? t('expand-sidebar') : t('collapse-sidebar')) as string}
          aria-expanded={!isCollapsed}
          aria-controls="app-sidebar"
          className={`absolute -right-3 ${isCollapsed ? 'top-14' : 'top-6'} z-10 hidden rounded-full border border-gray-200 bg-white p-1 text-gray-500 transition-all hover:text-amber-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 md:block`}
        >
          {isCollapsed ? <AiOutlineMenuUnfold size={20} /> : <AiOutlineMenuFold size={20} />}
        </button>

        <div className="flex justify-center p-4">
          <div className={`h-14 w-14 flex-shrink-0 ${isCollapsed ? 'md:h-10 md:w-10' : ''}`}>
            <CoopLogo className="h-full w-full object-contain" />
          </div>
        </div>

        <div className={`flex flex-col items-center px-4 text-center text-sm ${isCollapsed ? 'md:hidden' : ''}`}>
          {userData?.name && <p className="w-full truncate font-semibold">{userData.name}</p>}
          {userData?.email && <p className="w-full truncate text-xs text-gray-500">{userData.email}</p>}
          <button
            type="button"
            className="btn btn-xs btn-accent mt-2 text-white"
            onClick={() => go('/admin')}
          >
            {t('settings')}
          </button>
        </div>

        <nav aria-label={t('main-menu') as string} className="mt-4 flex-1 overflow-y-auto px-2">
          <ul className="flex flex-col gap-1">
            {menuItems.map((item) => (
              <li key={item.href}>
                <NavButton
                  icon={item.icon}
                  label={t(item.title) as string}
                  onClick={() => go(item.href)}
                  active={pathname === item.href}
                  collapsed={isCollapsed}
                />
              </li>
            ))}
            {ownerAddress && (
              <li>
                <NavButton
                  icon={VoteIcon}
                  label={t('add-batches') as string}
                  onClick={() => go(routes.create)}
                  active={pathname === routes.create}
                  collapsed={isCollapsed}
                />
              </li>
            )}
          </ul>
        </nav>

        <div className="px-2 pb-4 pt-2">
          {userData.name ? (
            <NavButton
              icon={LogOutIcon}
              label={t('logout') as string}
              onClick={logout}
              collapsed={isCollapsed}
              tone="danger"
            />
          ) : (
            <NavButton
              icon={IconLogin}
              label={t('login.access') as string}
              onClick={() => go(routes.login, { replace: true })}
              collapsed={isCollapsed}
              tone="muted"
            />
          )}
          <p
            className="mt-3 text-center text-[11px] tabular-nums text-gray-400"
            title={APP_COMMIT ? `${t('version')} ${APP_VERSION} (${APP_COMMIT})` : undefined}
          >
            v{APP_VERSION}
          </p>
        </div>
      </aside>

      {/* Keep the floating language bar from covering the open drawer on phones */}
      <div className={isOpen ? 'max-md:hidden' : ''}>
        <LangChooser />
      </div>
    </>
  );
}
