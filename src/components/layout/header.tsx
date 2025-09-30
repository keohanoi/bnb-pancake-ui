'use client';

import { WalletButton } from '@/components/wallet/wallet-button';

export function Header() {
  return (
    <header className="border-b border-border bg-background/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Brand */}
          <div className="flex items-center space-x-2">
            <div className="text-2xl font-bold gradient-text">
              🥞 PancakeSwap
            </div>
          </div>

          {/* Navigation - can be expanded later */}
          <nav className="hidden md:flex items-center space-x-6">
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
              Swap
            </a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
              Liquidity
            </a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
              Pools
            </a>
          </nav>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-3">
            <WalletButton />
          </div>
        </div>
      </div>
    </header>
  );
}