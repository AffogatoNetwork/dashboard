import React, { JSX } from 'react';
import SideBar from './SideBar';

/** App shell: top bar + drawer on phones, side rail from md up. */
function Dashboard({ children }: { children: JSX.Element }) {
  return (
    <div className="fixed inset-0 flex flex-col bg-base-100 md:flex-row">
      <SideBar />
      <main className="relative min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[2460px] p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
