import PublicSiteLayout from '@/app/components/PublicSiteLayout';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <PublicSiteLayout>{children}</PublicSiteLayout>;
}
