import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav';
import { useSettings } from '@/lib/SettingsContext';

export default function AppLayout() {
  const { pathname } = useLocation();
  const { bgColors, bgEnabled } = useSettings();
  const immersive = pathname.startsWith('/try/') || pathname.startsWith('/result/');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {bgEnabled && <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" style={{
        background: `radial-gradient(ellipse at 10% 10%, ${bgColors[0]}33, transparent 55%), radial-gradient(ellipse at 90% 60%, ${bgColors[1]}33, transparent 60%), radial-gradient(ellipse at 65% 5%, ${bgColors[2]}26, transparent 45%)`,
      }} />}
      {!immersive && <BottomNav />}
      <main id="main-content" className={immersive ? 'min-w-0' : 'min-w-0 pb-24 md:pb-8'}>
        <Outlet />
      </main>
    </div>
  );
}
