# Historical author review

Historical message rows expose `author_id`, but the current adapter still hydrates authors through a raw `profiles` relation. A safe historical representation must be defined from already-authorized message metadata before this caller can be certified. Live profile/presence hydration after a block remains forbidden. Status: BLOCKED.
