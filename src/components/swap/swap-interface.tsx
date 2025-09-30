'use client';

import { useState, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { useQuote } from '@/hooks/use-quote';
import { useSwap } from '@/hooks/use-swap';
import { formatNumber } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { TokenSelector } from './token-selector';
import { Token, POPULAR_TOKENS } from '@/constants/tokens';
import { ArrowUpDown, Settings } from 'lucide-react';

export function SwapInterface() {
  const { isConnected } = useAccount();
  const [fromToken, setFromToken] = useState<Token | undefined>(POPULAR_TOKENS[1]); // WBNB instead of native BNB
  const [toToken, setToToken] = useState<Token | undefined>(POPULAR_TOKENS[2]); // USDT
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [slippage, setSlippage] = useState('0.5');

  const handleSwapTokens = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount);
    setToAmount(fromAmount);
  };

  const { amountOut, priceImpact, loading, error } = useQuote({
    tokenIn: fromToken,
    tokenOut: toToken,
    amountIn: fromAmount,
  });

  const {
    isSwapping,
    needsApproval,
    isApproving,
    error: swapError,
    txHash,
    executeSwap,
    resetState,
  } = useSwap();

  useEffect(() => {
    if (amountOut) {
      // Don't format for input field - just use the raw number
      setToAmount(parseFloat(amountOut).toFixed(6));
    } else {
      setToAmount('');
    }
  }, [amountOut]);

  const handleFromAmountChange = (value: string) => {
    setFromAmount(value);
    resetState(); // Reset swap state when amount changes
  };

  const handleSwap = async () => {
    if (!fromToken || !toToken || !fromAmount || !amountOut) return;

    const slippageMultiplier = 1 - parseFloat(slippage) / 100;
    const amountOutMinimum = (parseFloat(amountOut) * slippageMultiplier).toString();

    await executeSwap({
      tokenIn: fromToken,
      tokenOut: toToken,
      amountIn: fromAmount,
      amountOutMinimum,
      slippage: parseFloat(slippage),
      deadline: 20, // 20 minutes
      fee: 2500, // 0.25% fee tier
    });
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="pancake-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Swap</h2>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="w-4 h-4" />
          </Button>
        </div>

        <div className="space-y-4">
          {/* From Token */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">From</label>
            <div className="p-4 rounded-xl border border-border bg-background/50">
              <div className="flex items-center justify-between mb-2">
                <Input
                  type="number"
                  placeholder="0.0"
                  value={fromAmount}
                  onChange={(e) => handleFromAmountChange(e.target.value)}
                  className="bg-transparent text-2xl font-semibold border-none p-0 h-auto focus-visible:ring-0"
                />
                <TokenSelector
                  selectedToken={fromToken}
                  onTokenSelect={setFromToken}
                />
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>$0.00</span>
                <span>Balance: --</span>
              </div>
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSwapTokens}
              className="h-10 w-10 rounded-xl border border-border bg-background hover:bg-secondary/50"
            >
              <ArrowUpDown className="w-5 h-5" />
            </Button>
          </div>

          {/* To Token */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">To</label>
            <div className="p-4 rounded-xl border border-border bg-background/50">
              <div className="flex items-center justify-between mb-2">
                {loading ? (
                  <div className="flex items-center gap-2 text-2xl font-semibold text-muted-foreground">
                    <Spinner size="sm" />
                    <span>Getting quote...</span>
                  </div>
                ) : (
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={toAmount}
                    disabled
                    className="bg-transparent text-2xl font-semibold border-none p-0 h-auto focus-visible:ring-0"
                  />
                )}
                <TokenSelector
                  selectedToken={toToken}
                  onTokenSelect={setToToken}
                />
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>$0.00</span>
                <span>Balance: --</span>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {(error || swapError) && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{error || swapError}</p>
            </div>
          )}

          {/* Transaction Hash */}
          {txHash && (
            <div className="p-3 rounded-xl bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800">
              <p className="text-sm text-green-700 dark:text-green-300">
                Transaction submitted!
                <a
                  href={`https://u2uscan.xyz/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-green-800 dark:hover:text-green-200"
                >
                  View on U2UScan
                </a>
              </p>
            </div>
          )}

          {/* Swap Info */}
          {fromAmount && toAmount && !error && (
            <div className="p-3 rounded-xl bg-secondary/20 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Price Impact</span>
                <span className={`${priceImpact > 5 ? 'text-destructive' : priceImpact > 2 ? 'text-yellow-500' : 'text-green-500'}`}>
                  {formatNumber(priceImpact, 2)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Slippage Tolerance</span>
                <span>{slippage}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Network Fee</span>
                <span>~$0.50</span>
              </div>
            </div>
          )}

          {/* Action Button */}
          <div className="mt-6">
            {!isConnected ? (
              <div className="p-4 rounded-xl bg-secondary/20 text-center">
                <p className="text-muted-foreground mb-2">Connect your wallet to start swapping</p>
                <p className="text-sm text-muted-foreground">Use the wallet button in the top-right corner</p>
              </div>
            ) : (
              <Button
                variant="pancake"
                className="w-full"
                disabled={!fromAmount || !toAmount || loading || !!error || isSwapping || isApproving}
                onClick={handleSwap}
              >
                {!fromAmount
                  ? 'Enter an amount'
                  : loading
                  ? 'Getting quote...'
                  : error
                  ? 'Invalid pair'
                  : isApproving
                  ? `Approving ${fromToken?.symbol}...`
                  : isSwapping
                  ? 'Swapping...'
                  : needsApproval
                  ? `Approve ${fromToken?.symbol}`
                  : 'Swap'
                }
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}