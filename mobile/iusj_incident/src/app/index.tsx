import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { user } = useAuth();
  console.log('INDEX user =', JSON.stringify(user));
  if (!user) return <Redirect href="/login" />;
  const target = `/${user.role}`;
  console.log('INDEX redirige vers', target);
  return <Redirect href={target as any} />;
}