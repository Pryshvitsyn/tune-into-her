import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { testBuildSuffix } from '../src/storage/testBuild';

const archive = readFileSync('scripts/upload-testflight-ios.sh', 'utf8');
const project = readFileSync('ios/TuneIntoHer.xcodeproj/project.pbxproj', 'utf8');

describe('internal archive configuration', () => {
  it('uses build 8 with its own sandbox namespace and keeps the original production keys', () => {
    expect(project.match(/CURRENT_PROJECT_VERSION = 8;/g)).toHaveLength(2);
    expect(project).toContain('EXPO_PUBLIC_TESTFLIGHT_BUILD');
    expect(testBuildSuffix('sandbox', '8')).toBe('.testflight.8');
    expect(testBuildSuffix('sandbox', '7')).not.toBe(testBuildSuffix('sandbox', '8'));
    expect(testBuildSuffix('production', '8')).toBe('');
  });
  it('checks the internal configuration and stops before upload by default', () => {
    expect(spawnSync('bash', ['-n', 'scripts/upload-testflight-ios.sh']).status).toBe(0);
    const guard = archive.indexOf('if [[ "${1:---archive-only}" != --upload ]]');
    const upload = archive.indexOf('xcodebuild -exportArchive');
    expect(guard).toBeGreaterThan(archive.indexOf('plist_value CFBundleVersion'));
    expect(upload).toBeGreaterThan(guard);
    expect(archive.slice(guard, upload)).toContain('exit 0');
    expect(archive).toContain('export EXPO_PUBLIC_CONTENT_MODE=choice-v1');
    expect(archive).toContain('export EXPO_PUBLIC_DISTRIBUTION=internal');
    expect(archive).toContain('export EXPO_PUBLIC_BILLING_ENVIRONMENT=sandbox');
    expect(archive).toContain('node scripts/check-ios-trial.mjs');
    expect(archive).toContain('<key>testFlightInternalTestingOnly</key><true/>');
  });
  it('blocks the candidate at the production release check', () => {
    const check = spawnSync(process.execPath, ['scripts/release-check.mjs'], {
      env: { NODE_ENV: 'test', EXPO_PUBLIC_CONTENT_MODE: 'choice-v1', EXPO_PUBLIC_DISTRIBUTION: 'internal' }, encoding: 'utf8',
    });
    expect(check.status).toBe(1);
    expect(check.stderr).toContain('Internal editorial preview cannot be used for production');
  });
});
