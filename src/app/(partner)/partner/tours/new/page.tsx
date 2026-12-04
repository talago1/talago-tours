import { permanentRedirect } from 'next/navigation';

export default function LegacyPartnerNewTourRedirect() {
  permanentRedirect('/supplier/listings/new');
}
