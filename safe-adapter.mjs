export const SAFE_PROFILE_FIELDS = ['id','username','display_name','avatar_url','pronouns','age_range','bio','interests'];
export const FORBIDDEN_PROFILE_FIELDS = ['last_seen_at','role','verified','verified_state','is_guest','is_premium','is_active','updated_at','comuna'];
export const FORBIDDEN_PRESENCE_FIELDS = ['last_seen_at','in_private_with','comuna','chat_seeking_badge_key','chat_seeking_badge_label','raw_internal_presence'];
export function mapPresenceState(state) {
  return state === 'ACTIVE_NOW' ? 'online' : state === 'ACTIVE_RECENTLY' ? 'recent' : 'offline';
}
export function mapSafeProfile(row, presenceState='NO_STATUS') {
  const allowed = {}; for (const k of SAFE_PROFILE_FIELDS) if (Object.hasOwn(row,k)) allowed[k]=row[k];
  return { id: allowed.id, displayName: allowed.display_name ?? allowed.username ?? 'Usuario', bio: allowed.bio ?? null, city: null, photo: {kind:'none',alt:'',photoVersion:null}, presence: mapPresenceState(presenceState), canOpenProfile:true, canRequestPrivateChat:true, canStartPrivateChat:false, canBlock:true, canReport:true };
}
export function mapSafePresence(rows) { return rows.map(r=>({userId:r.user_id,presence:mapPresenceState(r.presence_state)})); }
export function mapHistoricalAuthor(message) { return { authorDisplayName: message.author_display_name ?? 'Usuario', authorAvatarPresentation:{kind:'none',alt:'',photoVersion:null}, authorProfileId:null, attribution:'historical_snapshot', canOpenAuthorProfile:false, canRequestPrivateChat:false, canStartPrivateChat:false }; }
export function paginate(items, cursor, limit) { const start=cursor ? Number(cursor) : 0; const page=items.slice(start,start+limit); return {items:page,nextCursor:start+page.length<items.length?String(start+page.length):null}; }
