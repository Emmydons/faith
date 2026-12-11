import { redirect } from 'next/navigation';

export default function AdminLoginRedirect() {
  // Server-side redirect happens before layout checks
  redirect('/auth/admin-login');
}
