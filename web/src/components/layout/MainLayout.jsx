import { Header } from './Header';

export function MainLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="p-6 lg:p-8 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  );
}
