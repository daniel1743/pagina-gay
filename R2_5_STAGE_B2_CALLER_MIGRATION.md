# Caller migration

The safe list gateway is implemented locally and tested. Full caller migration is not certified yet: `userService`, discovery and top-participants still contain legacy raw reads in the production application source. Private chat and historical author hydration also require adapters that preserve history without live cross-user reads. No raw fallback was added.
