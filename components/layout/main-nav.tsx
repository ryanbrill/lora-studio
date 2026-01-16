'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function MainNav() {
  const pathname = usePathname();

  const links = [
    { href: '/projects', label: 'Projects' },
    { href: '/libraries', label: 'Photo Libraries' },
    { href: '/settings', label: 'Settings' },
  ];

  return (
    <nav className="border-b">
      <div className="container-wide">
        <div className="flex h-16 items-center gap-8">
          <Link href="/" className="font-semibold text-lg">
            LoRa Studio
          </Link>
          <div className="flex gap-6">
            {links.map((link) => {
              const isActive = pathname === link.href || pathname?.startsWith(link.href + '/');
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-medium transition-colors hover:text-primary pb-1 border-b-2 ${
                    isActive
                      ? 'text-foreground border-foreground'
                      : 'text-muted-foreground border-transparent'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
