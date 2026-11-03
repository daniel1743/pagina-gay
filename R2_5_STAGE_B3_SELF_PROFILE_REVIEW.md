# Self-profile review

`profile.getOwn` uses the authenticated user/profile path and includes fields needed for editing, including private/self metadata. It must remain separate from the cross-user safe projection. The local change migrated `getPublicProfileById` to `r25_safe_profile_read` after binding viewer identity through `auth.getUser()`. No cross-user self fields are widened. Status: SELF_ONLY_PATH_PRESERVED.
