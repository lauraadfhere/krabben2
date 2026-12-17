import type {Metadata} from 'next';

export const metadata: Metadata = {
  robots: {index: false, follow: false}
};

export const instant = false;

export default function AccountLayout({children}: {children: React.ReactNode}) {
  return children;
}
