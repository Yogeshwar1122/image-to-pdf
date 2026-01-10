import { FileText } from 'lucide-react';
import Link from 'next/link';

export function Header() {
  return (
    <header className="bg-card border-b sticky top-0 z-10">
      <div className="container mx-auto flex items-center gap-3 p-4">
        <div className="bg-primary text-primary-foreground p-2 rounded-lg">
          <FileText className="h-6 w-6" />
        </div>
        <Link href="/" className="text-2xl font-bold tracking-tight">
          ATS Resume Analyzer
        </Link>
      </div>
    </header>
  );
}
