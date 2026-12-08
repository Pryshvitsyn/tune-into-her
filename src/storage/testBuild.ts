// Set by Xcode while embedding the JS bundle. Production keeps its existing keys.
export function testBuildSuffix(environment?: string, build?: string): string {
  return environment === 'sandbox' && build && /^\d+$/.test(build) ? '.testflight.' + build : '';
}

export const internalBuild = process.env.EXPO_PUBLIC_TESTFLIGHT_BUILD;
export const buildSuffix = testBuildSuffix(process.env.EXPO_PUBLIC_BILLING_ENVIRONMENT, internalBuild);
