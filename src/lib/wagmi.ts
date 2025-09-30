import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { defineChain } from 'viem';
import { http } from 'wagmi';
import { U2U_RPC_URLS } from '@/constants/contracts';

// Define U2U chain configuration
export const u2u = defineChain({
  id: 39,
  name: 'U2U Network',
  nativeCurrency: {
    decimals: 18,
    name: 'U2U',
    symbol: 'U2U',
  },
  rpcUrls: {
    default: {
      http: U2U_RPC_URLS,
    },
  },
  blockExplorers: {
    default: {
      name: 'U2U Explorer',
      url: 'https://u2uscan.xyz',
    },
  },
});

export const wagmiConfig = getDefaultConfig({
  appName: 'PancakeSwap UI',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '2f5a6b8c9d1e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a',
  chains: [u2u],
  transports: {
    [u2u.id]: http(U2U_RPC_URLS[0]),
  },
  ssr: true,
});

export const chains = [u2u];