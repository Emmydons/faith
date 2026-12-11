import { redirect } from 'next/navigation';

// Admins and customers sign in through the same role-aware login page.
export default function AdminLoginRedirect() {
  redirect('/auth/login');
}
