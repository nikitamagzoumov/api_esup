export interface CasAttributes {
  'cas:mail': [string];
  'cas:displayName': [string];
  'cas:uid': [string];
  'cas:clientIpAddress': [string];
  // ... ajoute ce dont tu as besoin
}

export interface CasSuccess {
  'cas:user': [string];
  'cas:attributes': [CasAttributes];
}

export interface CasResponse {
  'cas:serviceResponse': {
    'cas:authenticationSuccess': [CasSuccess];
  };
}