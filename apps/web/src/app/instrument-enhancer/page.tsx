import { StudioPage } from '@/components/studio/StudioPage';
import { TOOLS } from '@/components/studio/content';
import { buildMetadata } from '@/lib/seo';

const page = TOOLS[1];
export const dynamic = 'force-static';
export const metadata = buildMetadata(page);

export default function Page() {
  return <StudioPage page={page} />;
}
