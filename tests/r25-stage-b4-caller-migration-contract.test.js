/**
 * R2_5 Stage B4 — caller migration contract (static source scan).
 *
 * These assertions are the executable version of the raw-dependency scan: the
 * migrated callers may only reach cross-user profile/presence data through the
 * `r25_safe_*` adapters, and the only raw `profiles` edge left is the
 * self-only `profile_getOwn` path.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

const MIGRATED = [
  'src/services/userService.js',
  'src/services/chatStatesService.js',
  'src/services/supabaseBaulService.js',
  'src/services/supabaseOpinService.js',
  'src/services/esenciasService.js',
  'src/services/analyticsService.js',
  'src/services/eventosService.js',
  'src/services/badgeService.js',
  'src/services/supabasePrivateChatService.js',
  'src/components/baul/BaulPromoCard.jsx',
];

describe('R2_5 Stage B4 caller migration', () => {
  it('no migrated caller reads the raw profiles table', () => {
    MIGRATED.forEach((file) => {
      expect(read(file), file).not.toMatch(/\.from\(['"]profiles['"]\)/);
    });
  });

  it('no browser module subscribes to raw profiles or room_presence realtime', () => {
    const files = fs.readdirSync(path.join(process.cwd(), 'src'), { recursive: true })
      .filter((entry) => /\.(js|jsx)$/.test(entry))
      .map((entry) => `src/${String(entry).replaceAll('\\', '/')}`);
    files.forEach((file) => {
      const source = read(file);
      expect(source, file).not.toMatch(/table:\s*['"]room_presence['"]/);
      expect(source, file).not.toMatch(/table:\s*['"]profiles['"]/);
    });
  });

  it('no module selects raw presence columns cross-user', () => {
    const presence = read('src/services/supabasePresenceService.js');
    expect(presence).not.toContain('selectPresence');
    expect(presence).not.toMatch(/from\('room_presence'\)\.select/);
    expect(presence).toContain('getSafePresenceList');
    expect(presence).toContain('subscribeSafePolling');
    expect(presence).toContain('SAFE_PRESENCE_POLL_MS = 30 * 1000');
  });

  it('keeps the self-only profile_getOwn path guarded', () => {
    const profileService = read('src/services/supabaseProfileService.js');
    expect(profileService).toContain('assertSelfProfileAccess');
    expect(profileService).toContain("throw new Error('PROFILE_SELF_ONLY')");
    expect(profileService).toContain('const PROFILE_SELECT');
    expect(profileService).not.toMatch(/from\('profiles'\)\s*\n?\s*\.select\('\*'\)/);
    expect(profileService).toContain('.select(PROFILE_SELECT)');
  });

  it('hydrates historical authors through the safe surface with a neutral fallback', () => {
    const chat = read('src/services/supabaseChatService.js');
    expect(chat).toContain("const selectMessage = '*'");
    expect(chat).not.toContain('author:profiles');
    expect(chat).toContain('resolveHistoricalAuthor');
    expect(chat).toContain('resolveHistoricalAuthors');
    expect(chat).toContain('authorAvailable');

    const privateChat = read('src/services/supabasePrivateChatService.js');
    expect(privateChat).toContain('HISTORICAL_AUTHOR_UNAVAILABLE_TEXT');
    expect(privateChat).toContain('getSafeProfileMap');
    expect(privateChat).not.toMatch(/from\(['"]profiles['"]\)/);
  });

  it('the cross-user private-chat window uses the safe public profile', () => {
    const windowSrc = read('src/components/chat/PrivateChatWindowV2.jsx');
    expect(windowSrc).not.toContain('getSupabaseProfile');
    expect(windowSrc).toContain('getPublicProfileById');
  });
});
