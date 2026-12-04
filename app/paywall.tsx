import { Redirect } from 'expo-router';

import { PaywallCard } from '../src/components/PaywallCard';
import { Screen } from '../src/components/Screen';
import { useApp } from '../src/context/AppContext';

export default function PaywallScreen() {
  const { hasAccess } = useApp();
  if (hasAccess) return <Redirect href="/today" />;
  return <Screen><PaywallCard /></Screen>;
}
