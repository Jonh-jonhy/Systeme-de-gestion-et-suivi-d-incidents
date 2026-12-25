export type Role = 'student' | 'technician' | 'manager' | 'admin';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    matricule: string | null;
    room: string | null;
}