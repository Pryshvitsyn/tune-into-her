import { expect, it } from 'vitest';

import { testBuildSuffix } from '../src/storage/testBuild';

it('isolates successive sandbox archives while preserving the production namespace', () => {
  expect(testBuildSuffix('sandbox', '4')).toBe('.testflight.4');
  expect(testBuildSuffix('sandbox', '5')).toBe('.testflight.5');
  expect(testBuildSuffix('production', '4')).toBe('');
  expect(testBuildSuffix('sandbox', undefined)).toBe('');
});
