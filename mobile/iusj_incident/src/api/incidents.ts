import * as FileSystem from 'expo-file-system/legacy';
import { ApiError, api, getToken } from '@/api/client';

const GENERIC_ERROR_MESSAGE = 'Une erreur est survenue. Réessaie.';

export type IncidentPhoto = {
    id: number;
    url: string;
};

export interface Incident {
    id: number;
    reference: string;
    title: string;
    detail: string;
    priority: string;
    status: string;
    status_label: string;
    category: { id: number; name: string } | null;
    room: {
        id: number;
        number: string;
        floor: string | null;
        building: string;
        label: string;
    } | null;
    equipment: { id: number; name: string } | null;
    photos: IncidentPhoto[];
    has_image: boolean;
    created_at: string | null;
}
export type IncidentHistoryEvent = {
    key: string;
    title: string;
    description: string | null;
    date: string | null;
    done: boolean;
};

export type IncidentDetail = Incident & {
    history: IncidentHistoryEvent[];
};

export type RoomOption = {
    id: number;
    number: string;
    label: string;
};

export type FloorOption = {
    id: number;
    number: string;
    label: string;
    rooms: RoomOption[];
};

export type BuildingOption = {
    id: number;
    name: string;
    floors: FloorOption[];
};

export type EquipmentOption = {
    id: number;
    name: string;
    room_id: number | null;
    category_id: number | null;
};

export type CategoryOption = {
    id: number;
    name: string;
};

export type IncidentFormData = {
    buildings: BuildingOption[];
    equipment: EquipmentOption[];
    categories: CategoryOption[];
    default_room_id: number | null;
};

export type IncidentFilters = {
    status?: 'new' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
};

export type IncidentCreationBody = {
    title: string;
    detail?: string;
    priority?: '0' | '1' | '2' | '3';
    equipment_id?: number;
    category_id?: number;
    images_base64?: string[];
};

type IncidentListResponse = {
    items: Incident[];
    total: number;
    limit: number;
    offset: number;
};

export async function fetchIncident(id: number) {
    return api<IncidentDetail>(`/api/incident/${id}`, { method: 'GET', auth: true });
}

export async function downloadIncidentPhoto(photo: IncidentPhoto): Promise<string> {
    const cacheDir = FileSystem.cacheDirectory;
    if (!cacheDir) {
        console.error('[API] Téléchargement photo impossible — cache indisponible', { photoId: photo.id });
        throw new ApiError('photo_cache_unavailable', GENERIC_ERROR_MESSAGE, 0);
    }

    const dir = `${cacheDir}incident-photos/`;
    const fileUri = `${dir}photo-${photo.id}.jpg`;

    try {
        const dirInfo = await FileSystem.getInfoAsync(dir);
        if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
        }

        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (fileInfo.exists && fileInfo.size > 0) {
            return fileUri;
        }

        const token = await getToken();
        const headers: Record<string, string> = { 'X-Odoo-Database': 'iusjc' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const result = await FileSystem.downloadAsync(
            `${process.env.EXPO_PUBLIC_API_URL ?? ''}${photo.url}`,
            fileUri,
            { headers }
        );

        if (result.status !== 200) {
            await FileSystem.deleteAsync(fileUri, { idempotent: true });
            console.error('[API] Téléchargement photo refusé', { photoId: photo.id, status: result.status });
            throw new ApiError('photo_error', GENERIC_ERROR_MESSAGE, result.status);
        }

        return result.uri;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.error('[API] Téléchargement photo impossible', { photoId: photo.id, error });
        await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
        throw new ApiError('network_error', GENERIC_ERROR_MESSAGE, 0);
    }
}

export async function fetchMyIncidents(filters?: IncidentFilters) {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    const query = params.toString();
    return api<IncidentListResponse>(`/api/incident${query ? `?${query}` : ''}`, { method: 'GET', auth: true });
}

export async function fetchIncidentForm() {
    return api<IncidentFormData>('/api/incident/form', { method: 'GET', auth: true });
}

export async function createIncident(body: IncidentCreationBody) {
    return api<Incident>('/api/incident', { method: 'POST', body, auth: true });
}