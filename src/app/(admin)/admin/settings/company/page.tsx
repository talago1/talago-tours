import { redirect } from 'next/navigation';

export default function AdminSettingsCompanyRedirectPage() {
  redirect('/admin/settings?tab=company');
}
