import { useRouter } from 'next/router';
import Link from 'next/link';
import WalletConnect from '../shared/WalletConnect';

export default function Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isFullWidth = router.pathname === '/deathfun';

  return (
    <div className="relative min-h-screen">
      {/* --- Background Layers --- */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="scanline" />
      </div>

      {/* --- Foreground Content --- */}
      <div className="relative z-10">
        {/* --- Navbar --- */}
        <nav className="w-full h-20 border-b border-plasma-border flex items-center justify-between px-6 md:px-12 fixed top-0 left-0 right-0 z-50 bg-plasma-card/90 backdrop-blur-md">
          <Link href="/">
            <div className="flex items-center gap-3 group cursor-pointer">
              {/* 로고 (SVG) */}
              <div className="relative w-10 h-10">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative z-10 w-full h-full text-plasma-accent group-hover:text-white transition-colors duration-300">
                  <path d="M4 6H20V19H4V6Z" stroke="currentColor" strokeWidth="2" fill="none" />
                  <path d="M4 6H20V9H4V6Z" fill="currentColor" fillOpacity="0.2" />
                  <path d="M10 13H14V15H10V13Z" fill="currentColor" />
                </svg>
              </div>
              <span className="text-2xl font-display font-black tracking-tighter text-white group-hover:text-plasma-accent transition duration-300">
                MOREFUN
              </span>
            </div>
          </Link>

          {/* 지갑 버튼 */}
          <div className="relative group">
            <WalletConnect />
          </div>
        </nav>

        {/* --- Main Content --- */}
        <main className={`${isFullWidth ? 'pt-20' : 'pt-32 pb-20 px-6 max-w-7xl mx-auto'} min-h-screen`}>
          {children}
        </main>

        {/* --- Footer --- */}
        {!isFullWidth && (
          <footer className="border-t border-plasma-border py-12 text-center text-plasma-muted text-sm bg-plasma-card">
            <p className="mb-2 tracking-widest font-bold font-display">MOREFUN PROJECT © 2024</p>
            <p className="font-mono text-xs opacity-50 text-plasma-accent">BUILT ON MEMECORE TESTNET</p>
          </footer>
        )}
      </div>
    </div>
  );
}