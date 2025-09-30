import { useState } from 'react';
import { useAccount, useWalletClient, usePublicClient } from 'wagmi';
import { parseUnits, Address, encodeFunctionData } from 'viem';
import { PANCAKE_CONTRACTS } from '@/constants/contracts';
import { SMART_ROUTER_ABI } from '@/lib/abi/smart-router';
import { ERC20_ABI } from '@/lib/abi/erc20';
import { Token, NATIVE_TOKEN, WBNB } from '@/constants/tokens';

interface SwapParams {
  tokenIn: Token;
  tokenOut: Token;
  amountIn: string;
  amountOutMinimum: string;
  slippage: number;
  deadline: number; // minutes
  fee: number; // fee tier
}

interface SwapState {
  isSwapping: boolean;
  needsApproval: boolean;
  isApproving: boolean;
  error: string | null;
  txHash: string | null;
}

export function useSwap() {
  const [state, setState] = useState<SwapState>({
    isSwapping: false,
    needsApproval: false,
    isApproving: false,
    error: null,
    txHash: null,
  });

  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const publicClient = usePublicClient();

  const checkApproval = async (token: Token, amount: string): Promise<boolean> => {
    if (!address || !publicClient || token.address === NATIVE_TOKEN.address) {
      return true; // Native tokens don't need approval
    }

    try {
      const allowance = await publicClient.readContract({
        address: token.address as Address,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [address, PANCAKE_CONTRACTS.SMART_ROUTER as Address],
      });

      const amountWei = parseUnits(amount, token.decimals);
      return allowance >= amountWei;
    } catch (error) {
      console.error('Error checking approval:', error);
      return false;
    }
  };

  const approveToken = async (token: Token, amount: string): Promise<boolean> => {
    if (!walletClient || !address || token.address === NATIVE_TOKEN.address) {
      return true;
    }

    setState(prev => ({ ...prev, isApproving: true, error: null }));

    try {
      const amountWei = parseUnits(amount, token.decimals);

      const hash = await walletClient.writeContract({
        address: token.address as Address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [PANCAKE_CONTRACTS.SMART_ROUTER as Address, amountWei],
      });

      // Wait for transaction confirmation
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }

      setState(prev => ({ ...prev, isApproving: false }));
      return true;
    } catch (error) {
      console.error('Approval failed:', error);
      setState(prev => ({
        ...prev,
        isApproving: false,
        error: 'Token approval failed. Please try again.'
      }));
      return false;
    }
  };

  const executeSwap = async (params: SwapParams): Promise<void> => {
    if (!walletClient || !address || !publicClient) {
      setState(prev => ({ ...prev, error: 'Wallet not connected' }));
      return;
    }

    setState(prev => ({ ...prev, isSwapping: true, error: null, txHash: null }));

    try {
      const { tokenIn, tokenOut, amountIn, amountOutMinimum, deadline, fee } = params;

      // Handle native BNB swaps
      const tokenInAddress = tokenIn.address === NATIVE_TOKEN.address
        ? WBNB.address
        : tokenIn.address;
      const tokenOutAddress = tokenOut.address === NATIVE_TOKEN.address
        ? WBNB.address
        : tokenOut.address;

      const amountInWei = parseUnits(amountIn, tokenIn.decimals);
      const amountOutMinWei = parseUnits(amountOutMinimum, tokenOut.decimals);
      const deadlineTimestamp = BigInt(Math.floor(Date.now() / 1000) + deadline * 60);

      // Check and handle approval for ERC20 tokens
      if (tokenIn.address !== NATIVE_TOKEN.address) {
        const hasApproval = await checkApproval(tokenIn, amountIn);
        if (!hasApproval) {
          setState(prev => ({ ...prev, needsApproval: true }));
          const approved = await approveToken(tokenIn, amountIn);
          if (!approved) {
            setState(prev => ({ ...prev, isSwapping: false, needsApproval: false }));
            return;
          }
          setState(prev => ({ ...prev, needsApproval: false }));
        }
      }

      // Prepare swap parameters
      const swapParams = {
        tokenIn: tokenInAddress as Address,
        tokenOut: tokenOutAddress as Address,
        fee,
        recipient: address,
        amountIn: amountInWei,
        amountOutMinimum: amountOutMinWei,
        sqrtPriceLimitX96: 0n,
      };

      let txHash: string;

      if (tokenIn.address === NATIVE_TOKEN.address) {
        // Swapping from native BNB
        txHash = await walletClient.writeContract({
          address: PANCAKE_CONTRACTS.SMART_ROUTER as Address,
          abi: SMART_ROUTER_ABI,
          functionName: 'exactInputSingle',
          args: [swapParams],
          value: amountInWei,
        });
      } else if (tokenOut.address === NATIVE_TOKEN.address) {
        // Swapping to native BNB (requires multicall with unwrapWETH9)
        const swapData = encodeFunctionData({
          abi: SMART_ROUTER_ABI,
          functionName: 'exactInputSingle',
          args: [swapParams],
        });

        const unwrapData = encodeFunctionData({
          abi: SMART_ROUTER_ABI,
          functionName: 'unwrapWETH9',
          args: [amountOutMinWei, address],
        });

        txHash = await walletClient.writeContract({
          address: PANCAKE_CONTRACTS.SMART_ROUTER as Address,
          abi: SMART_ROUTER_ABI,
          functionName: 'multicall',
          args: [[swapData, unwrapData]],
        });
      } else {
        // Standard ERC20 to ERC20 swap
        txHash = await walletClient.writeContract({
          address: PANCAKE_CONTRACTS.SMART_ROUTER as Address,
          abi: SMART_ROUTER_ABI,
          functionName: 'exactInputSingle',
          args: [swapParams],
        });
      }

      setState(prev => ({ ...prev, txHash }));

      // Wait for transaction confirmation
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

      if (receipt.status === 'success') {
        setState(prev => ({
          ...prev,
          isSwapping: false,
          error: null,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isSwapping: false,
          error: 'Transaction failed. Please try again.',
        }));
      }
    } catch (error: any) {
      console.error('Swap failed:', error);
      setState(prev => ({
        ...prev,
        isSwapping: false,
        error: error?.message || 'Swap failed. Please try again.',
      }));
    }
  };

  const resetState = () => {
    setState({
      isSwapping: false,
      needsApproval: false,
      isApproving: false,
      error: null,
      txHash: null,
    });
  };

  return {
    ...state,
    executeSwap,
    resetState,
  };
}