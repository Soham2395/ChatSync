'use client';
import React from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MenuToggleIcon } from '@/components/ui/menu-toggle-icon';
import { useScroll } from '@/components/ui/use-scroll';
import { createPortal } from 'react-dom';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';
import { MessageCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function Header() {
    const [open, setOpen] = React.useState(false);
    const scrolled = useScroll(10);
    const router = useRouter();

    const links = [
        { label: 'Features', href: '#features' },
        { label: 'About', href: '#about' },
    ];

    React.useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [open]);

    return (
        <header
            className={cn('sticky top-0 z-50 w-full border-b border-transparent', {
                'bg-background/95 supports-[backdrop-filter]:bg-background/50 border-border backdrop-blur-lg':
                    scrolled,
            })}
        >
            <nav className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
                <a href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-rose-600">
                        <MessageCircle className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-lg font-bold tracking-tight">ChatSync</span>
                </a>

                <div className="hidden items-center gap-2 md:flex">
                    {links.map((link) => (
                        <a key={link.label} className={buttonVariants({ variant: 'ghost' })} href={link.href}>
                            {link.label}
                        </a>
                    ))}
                    <SignedOut>
                        <SignInButton mode="modal">
                            <Button variant="outline" className="cursor-pointer">Sign In</Button>
                        </SignInButton>
                        <SignInButton mode="modal">
                            <Button className="cursor-pointer bg-gradient-to-r from-orange-500 to-rose-600 text-white hover:brightness-110">Get Started</Button>
                        </SignInButton>
                    </SignedOut>
                    <SignedIn>
                        <Button className="cursor-pointer" onClick={() => router.push('/chat')}>Open Chat</Button>
                        <UserButton afterSignOutUrl="/" />
                    </SignedIn>
                </div>

                <Button
                    size="icon"
                    variant="outline"
                    onClick={() => setOpen(!open)}
                    className="md:hidden"
                    aria-expanded={open}
                    aria-controls="mobile-menu"
                    aria-label="Toggle menu"
                >
                    <MenuToggleIcon open={open} className="size-5" duration={300} />
                </Button>
            </nav>

            <MobileMenu open={open} className="flex flex-col justify-between gap-2">
                <div className="grid gap-y-2">
                    {links.map((link) => (
                        <a
                            key={link.label}
                            className={buttonVariants({
                                variant: 'ghost',
                                className: 'justify-start',
                            })}
                            href={link.href}
                        >
                            {link.label}
                        </a>
                    ))}
                </div>
                <div className="flex flex-col gap-2">
                    <SignedOut>
                        <SignInButton mode="modal">
                            <Button variant="outline" className="w-full cursor-pointer bg-transparent">Sign In</Button>
                        </SignInButton>
                        <SignInButton mode="modal">
                            <Button className="w-full cursor-pointer bg-gradient-to-r from-orange-500 to-rose-600 text-white">Get Started</Button>
                        </SignInButton>
                    </SignedOut>
                    <SignedIn>
                        <Button className="w-full cursor-pointer" onClick={() => router.push('/chat')}>Open Chat</Button>
                    </SignedIn>
                </div>
            </MobileMenu>
        </header>
    );
}

type MobileMenuProps = React.ComponentProps<'div'> & {
    open: boolean;
};

function MobileMenu({ open, children, className, ...props }: MobileMenuProps) {
    if (!open || typeof window === 'undefined') return null;

    return createPortal(
        <div
            id="mobile-menu"
            className={cn(
                'bg-background/95 supports-[backdrop-filter]:bg-background/50 backdrop-blur-lg',
                'fixed top-14 right-0 bottom-0 left-0 z-40 flex flex-col overflow-hidden border-y md:hidden',
            )}
        >
            <div
                data-slot={open ? 'open' : 'closed'}
                className={cn(
                    'data-[slot=open]:animate-in data-[slot=open]:zoom-in-97 ease-out',
                    'size-full p-4',
                    className,
                )}
                {...props}
            >
                {children}
            </div>
        </div>,
        document.body,
    );
}
