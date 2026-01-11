import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-6 px-4">
        <h1 className="text-6xl font-bold tracking-tight">LoRa Studio</h1>
        <p className="text-xl text-muted-foreground max-w-md">
          Manage and prepare your image datasets for LoRa training
        </p>
        <div className="pt-4">
          <Link href="/projects">
            <Button size="lg">Get Started</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
