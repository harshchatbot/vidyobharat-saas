import { StudioPage } from '@/components/studio/StudioPage';
import { HOME } from '@/components/studio/content';
import { buildMetadata } from '@/lib/seo';

export const dynamic = 'force-static';
export const metadata = { ...buildMetadata(HOME), title: { absolute: HOME.title } };

export default function HomePage() {
  return <StudioPage page={HOME} />;
}
