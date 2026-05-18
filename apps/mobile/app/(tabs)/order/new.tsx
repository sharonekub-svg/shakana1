import { Redirect, type Href, useLocalSearchParams } from 'expo-router';

export default function OrderNewTabRedirect() {
  const params = useLocalSearchParams();
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') {
      query.set(key, value);
    }
  }

  const suffix = query.toString();
  const href = (suffix ? `/new-order?${suffix}` : '/new-order') as Href;
  return <Redirect href={href} />;
}
