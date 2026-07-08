import { Redirect } from 'expo-router';

export default function Index() {
  // The root layout's NavigationGate will route based on auth/onboarding state.
  // We redirect to the first intro screen as a safe default landing.
  return <Redirect href="/(intro)/splash" />;
}
