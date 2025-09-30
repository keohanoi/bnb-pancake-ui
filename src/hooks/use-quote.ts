import { useState, useEffect, useMemo } from 'react';
import { usePublicClient } from 'wagmi';
import { parseUnits, formatUnits, Address, createPublicClient, http } from 'viem';
import { u2u } from '@/lib/wagmi';
import { PANCAKE_CONTRACTS, U2U_RPC_URLS } from '@/constants/contracts';
import { QUOTER_V2_ABI } from '@/lib/abi/quoter-v2';
import { Token, WBNB, NATIVE_TOKEN } from '@/constants/tokens';

interface QuoteParams {
  tokenIn?: Token;
  tokenOut?: Token;
  amountIn: string;
}

interface QuoteResult {
  amountOut: string;
  priceImpact: number;
  loading: boolean;
  error: string | null;
}

const FEE_TIERS = [100, 500, 2500, 10000]; // 0.01%, 0.05%, 0.25%, 1%

export function useQuote({ tokenIn, tokenOut, amountIn }: QuoteParams): QuoteResult {
  const [quote, setQuote] = useState<QuoteResult>({
    amountOut: '',
    priceImpact: 0,
    loading: false,
    error: null,
  });

  const publicClient = usePublicClient();

  // Create a standalone public client for quotes if wagmi client is not available
  const standaloneClient = useMemo(() => createPublicClient({
    chain: u2u,
    transport: http(U2U_RPC_URLS[0]),
  }), []);

  useEffect(() => {
    if (!tokenIn || !tokenOut || !amountIn || parseFloat(amountIn) <= 0) {
      setQuote({ amountOut: '', priceImpact: 0, loading: false, error: null });
      return;
    }

    const client = publicClient || standaloneClient;
    if (!client) {
      console.error('No client available for quotes');
      setQuote({ amountOut: '', priceImpact: 0, loading: false, error: 'No RPC client available' });
      return;
    }

    // Don't quote if tokens are the same
    if (tokenIn.address === tokenOut.address) {
      setQuote({ amountOut: '', priceImpact: 0, loading: false, error: 'Cannot swap same tokens' });
      return;
    }

    const getQuote = async () => {
      console.log('Getting quote for:', { tokenIn: tokenIn.symbol, tokenOut: tokenOut.symbol, amountIn });
      setQuote(prev => ({ ...prev, loading: true, error: null }));

      try {
        // Handle native BNB by using WBNB address for quotes
        const tokenInAddress = tokenIn.address === NATIVE_TOKEN.address
          ? WBNB.address
          : tokenIn.address;
        const tokenOutAddress = tokenOut.address === NATIVE_TOKEN.address
          ? WBNB.address
          : tokenOut.address;

        const amountInWei = parseUnits(amountIn, tokenIn.decimals);

        let bestQuote = null;
        let bestAmountOut = 0n;

        // Try different fee tiers to find the best quote
        for (const fee of FEE_TIERS) {
          try {
            console.log(`Trying fee tier ${fee} for ${tokenInAddress} -> ${tokenOutAddress}`);
            const result = await client.readContract({
              address: PANCAKE_CONTRACTS.QUOTER_V2 as Address,
              abi: QUOTER_V2_ABI,
              functionName: 'quoteExactInputSingle',
              args: [{
                tokenIn: tokenInAddress as Address,
                tokenOut: tokenOutAddress as Address,
                amountIn: amountInWei,
                fee,
                sqrtPriceLimitX96: 0n,
              }],
            });

            const [amountOut] = result;
            console.log(`Fee tier ${fee} returned:`, amountOut.toString());
            if (amountOut > bestAmountOut) {
              bestAmountOut = amountOut;
              bestQuote = { amountOut, fee };
            }
          } catch (err: any) {
            // Pool might not exist for this fee tier, continue to next
            console.log(`No pool for fee tier ${fee}:`, err?.message || err);
            console.log('Full error:', err);
          }
        }

        if (bestQuote && bestAmountOut > 0n) {
          const formattedAmountOut = formatUnits(bestAmountOut, tokenOut.decimals);
          console.log('Best quote found:', { formattedAmountOut, fee: bestQuote.fee });

          // Calculate price impact (simplified - this needs actual token prices)
          const inputValue = parseFloat(amountIn);
          const outputValue = parseFloat(formattedAmountOut);
          // This is a placeholder calculation - real price impact needs token USD prices
          const priceImpact = 0.1; // Default to 0.1% for now

          setQuote({
            amountOut: formattedAmountOut,
            priceImpact,
            loading: false,
            error: null,
          });
        } else {
          console.log('No valid quote found');
          setQuote({
            amountOut: '',
            priceImpact: 0,
            loading: false,
            error: 'No liquidity found - try a different token pair or amount',
          });
        }
      } catch (error: any) {
        console.error('Quote error:', error);
        let errorMessage = 'Failed to get quote';

        if (error?.message?.includes('insufficient')) {
          errorMessage = 'Insufficient liquidity for this trade';
        } else if (error?.message?.includes('revert')) {
          errorMessage = 'Invalid token pair or amount';
        } else if (error?.message?.includes('network')) {
          errorMessage = 'Network error - please check your connection';
        }

        setQuote({
          amountOut: '',
          priceImpact: 0,
          loading: false,
          error: errorMessage,
        });
      }
    };

    const timeoutId = setTimeout(getQuote, 800); // Debounce API calls
    return () => clearTimeout(timeoutId);
  }, [tokenIn, tokenOut, amountIn, publicClient, standaloneClient]);

  return quote;
}