export interface Incident {
    id: number;
    title: string;
    detail: string;
    priority: string;
    status: string;
    status_label: string;
    room: { id: number; number: string; building: string; label: string } | null;
    equipment: { id: number; name: string } | null;
    has_image: boolean;
    created_at: string | null;
}