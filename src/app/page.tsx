import { SwapInterface } from '@/components/swap/swap-interface';

export default function Home() {
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4">
          Trade with Confidence
        </h1>
        <p className="text-lg text-muted-foreground">
          Swap tokens on U2U Network with the best prices and minimal fees
        </p>
      </div>

      <SwapInterface />
    </main>
  );
}