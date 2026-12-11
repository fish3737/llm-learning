import React from 'react';
import { Star } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';

interface NavbarProps {
  activeRoute: 'portfolio' | 'map' | 'lesson';
  onNavigate: (route: 'portfolio' | 'map') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate }) => {
  return (
    <header className="sticky top-3 z-40 px-4">
      <div className="apple-glass-pill mx-auto flex max-w-4xl items-center justify-between rounded-full px-4 py-2 sm:px-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onNavigate('portfolio')}
            className="text-sm font-semibold tracking-tight text-[#1d1d1f] hover:opacity-70 transition"
          >
            {siteConfig.author.name}
          </button>

          <nav className="flex items-center rounded-full bg-black/[0.045] p-0.5 text-xs">
            <button
              onClick={() => onNavigate('portfolio')}
              className={`rounded-full px-3.5 py-1 transition ${
                activeRoute === 'portfolio'
                  ? 'bg-white font-medium text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              关于与作品集
            </button>
            <button
              onClick={() => onNavigate('map')}
              className={`rounded-full px-3.5 py-1 transition ${
                activeRoute !== 'portfolio'
                  ? 'bg-white font-medium text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              算法教学图谱
            </button>
          </nav>
        </div>

        <a
          href={siteConfig.starRepo.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-[#1d1d1f] px-3 py-1.5 text-[11px] font-medium text-white shadow-sm transition hover:bg-black/80"
        >
          <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
          <span>GitHub Star</span>
        </a>
      </div>
    </header>
  );
};
