export type UserRole = 
  | 'ceo'
  | 'admin'
  | 'production_manager'
  | 'warehouse'
  | 'driver'
  | 'pos_leader'
  | 'b2b_client'
  | 'logistics';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ceo: 'PREZES',
  admin: 'ADMINISTRATOR',
  production_manager: 'PRODUKCJA',
  warehouse: 'MAGAZYN',
  driver: 'KIEROWCA',
  pos_leader: 'PUNKT SPRZEDAŻY',
  b2b_client: 'KLIENT B2B',
  logistics: 'LOGISTYKA',
};

export const ROLE_ROUTES: Record<UserRole, string> = {
  ceo: '/admin',
  admin: '/admin',
  production_manager: '/production',
  warehouse: '/warehouse',
  driver: '/logistics',
  pos_leader: '/pos',
  b2b_client: '/b2b',
  logistics: '/logistics',
};
