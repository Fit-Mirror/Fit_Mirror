import { Link, NavLink, useLocation } from 'react-router-dom';
import { Activity, CalendarDays, Dumbbell, House, UserRound } from 'lucide-react';
import NotificationBell from '@/components/shared/NotificationBell';
import logo from '../../../mobile/assets/icon.png';

const TABS = [
  { path: '/', label: 'Home', Icon: House },
  { path: '/exercise', label: 'Exercise', Icon: Dumbbell },
  { path: '/plan', label: 'Plan', Icon: CalendarDays },
  { path: '/activity', label: 'Activity', Icon: Activity },
  { path: '/profile', label: 'Profile', Icon: UserRound },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background md:relative md:bg-background/95 md:backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 md:h-[74px]">
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <img src={logo} alt="" className="size-9 rounded-[10px] object-cover md:size-10" />
          <span className="font-space text-sm font-extrabold italic tracking-[.12em]">FIT MIRROR</span>
        </Link>
        <nav aria-label="Main navigation" className="fit-nav">
          {TABS.map(({ path, label, Icon }) => {
            const parent = (path === '/exercise' && pathname.startsWith('/workout/'))
              || (path === '/activity' && ['/challenge', '/achievements'].includes(pathname))
              || (path === '/profile' && ['/settings', '/pro', '/login'].includes(pathname));
            return (
              <NavLink key={path} to={path} end={path === '/'} className="fit-nav-link" data-parent={parent || undefined}>
                <span className="fit-nav-icon"><Icon size={19} aria-hidden="true" /></span>
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>
        <NotificationBell />
      </div>
    </header>
  );
}
