import { redirect } from 'next/navigation';

export default function AdminSettingsAiRedirectPage() {
  redirect('/admin/settings?tab=ai');
}
