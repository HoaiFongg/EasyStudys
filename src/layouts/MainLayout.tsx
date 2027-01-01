import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import { Header } from '../components/Header';
import { Footer } from '../components/layout/Footer';
import { NavKey } from '../router/routes';

interface MainLayoutProps {
  activeNav: NavKey;
  dueCount: number;
  currentAccount: UserAccount | null;
  showNotebookBg?: boolean;
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  activeNav,
  dueCount,
  currentAccount,
  showNotebookBg = false,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col relative">
      {showNotebookBg && <div aria-hidden="true" className="home-notebook-bg" />}
      <Header
        activeNav={activeNav}
        dueCount={dueCount}
        currentAccount={currentAccount}
      />
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
};
