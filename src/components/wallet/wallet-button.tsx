'use client';

import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useBalance } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Copy, ExternalLink, LogOut, Wallet } from 'lucide-react';
import { formatNumber, truncateAddress } from '@/lib/utils';
import { formatUnits } from 'viem';

export function WalletButton() {
  const { address, isConnected } = useAccount();
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const { data: balance } = useBalance({
    address,
  });

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // You could add a toast notification here
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        mounted,
      }) => {
        const ready = mounted;
        const connected = ready && account && chain;

        return (
          <div
            {...(!ready && {
              'aria-hidden': true,
              style: {
                opacity: 0,
                pointerEvents: 'none',
                userSelect: 'none',
              },
            })}
          >
            {(() => {
              if (!connected) {
                return (
                  <Button
                    onClick={openConnectModal}
                    variant="pancake"
                    className="flex items-center gap-2"
                  >
                    <Wallet className="w-4 h-4" />
                    Connect Wallet
                  </Button>
                );
              }

              if (chain.unsupported) {
                return (
                  <Button
                    onClick={openChainModal}
                    variant="destructive"
                    className="flex items-center gap-2"
                  >
                    ⚠️ Wrong Network
                  </Button>
                );
              }

              return (
                <div className="flex items-center gap-2">
                  {/* Network Indicator */}
                  <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/50 text-sm">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    {chain.name}
                  </div>

                  {/* Account Button */}
                  <Dialog open={accountModalOpen} onOpenChange={setAccountModalOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                          {account.displayName?.charAt(0) || '?'}
                        </div>
                        <span className="hidden sm:inline">
                          {account.displayName || truncateAddress(account.address)}
                        </span>
                        {balance && (
                          <span className="hidden md:inline text-muted-foreground">
                            {formatNumber(parseFloat(formatUnits(balance.value, balance.decimals)), 4)} {balance.symbol}
                          </span>
                        )}
                      </Button>
                    </DialogTrigger>

                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Account</DialogTitle>
                      </DialogHeader>

                      <div className="space-y-4">
                        {/* Account Info */}
                        <div className="flex items-center gap-3 p-4 rounded-lg bg-secondary/20">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                            {account.displayName?.charAt(0) || '?'}
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold">
                              {account.displayName || 'Unknown'}
                            </div>
                            <div className="text-sm text-muted-foreground font-mono">
                              {truncateAddress(account.address)}
                            </div>
                          </div>
                        </div>

                        {/* Balance */}
                        {balance && (
                          <div className="p-4 rounded-lg bg-secondary/20">
                            <div className="text-sm text-muted-foreground mb-1">Balance</div>
                            <div className="text-lg font-semibold">
                              {formatNumber(parseFloat(formatUnits(balance.value, balance.decimals)), 6)} {balance.symbol}
                            </div>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="space-y-2">
                          <Button
                            variant="outline"
                            className="w-full justify-start"
                            onClick={() => copyToClipboard(account.address)}
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copy Address
                          </Button>

                          <Button
                            variant="outline"
                            className="w-full justify-start"
                            onClick={() => window.open(`https://u2uscan.xyz/address/${account.address}`, '_blank')}
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            View on U2UScan
                          </Button>

                          <Button
                            variant="outline"
                            className="w-full justify-start text-destructive hover:text-destructive"
                            onClick={() => {
                              setAccountModalOpen(false);
                              // Call disconnect if available
                              openAccountModal();
                            }}
                          >
                            <LogOut className="w-4 h-4 mr-2" />
                            Disconnect
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}