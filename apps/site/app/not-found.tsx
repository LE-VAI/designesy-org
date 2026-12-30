import type { Metadata } from 'next';
import './waveb.css';
import './recovery.css';
import { Topbar } from './lib/topbar';
import { Footer } from './lib/footer';
import { NotFoundPanel } from './not-found-panel';

/* The root not-found may export metadata. The layout's template makes the tab
   read "Page not found · Designesy"; without this it showed the layout's
   default title. A missing page is not indexed and has no canonical: the
   layout's points at the home page. */
export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <>
      <Topbar />
      <main id="main-content" className="wb-page rec-page">
        <NotFoundPanel />
      </main>
      <Footer />
    </>
  );
}
