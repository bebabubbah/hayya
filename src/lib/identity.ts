// Who "me" is in this tab. A demo persona is picked by role; a person signed in with their own account is a
// resident (role "member") whose id is their account id. The store sets this when someone signs in, and every
// identity lookup (currentUserId, viewerFor) reads it.

let activeAccountId: string | null = null;

export function setActiveAccountId(id: string | null) {
  activeAccountId = id;
}

export function getActiveAccountId() {
  return activeAccountId;
}
