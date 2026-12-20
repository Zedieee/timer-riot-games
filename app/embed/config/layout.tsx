import PublicSiteLayout from '../../components/PublicSiteLayout';

export default function EmbedConfigLayout({ children }: { children: React.ReactNode }) {
  return <PublicSiteLayout ads={false}>{children}</PublicSiteLayout>;
}
