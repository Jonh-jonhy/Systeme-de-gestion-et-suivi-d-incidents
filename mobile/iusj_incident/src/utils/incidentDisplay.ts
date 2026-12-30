export type IncidentStatus = 'new' | 'assigned' | 'in_progress' | 'resolved' | 'closed';

export type StatusMeta = {
    label: string;
    dot: string;
    bg: string;
    text: string;
};

const STATUS_META: Record<IncidentStatus, StatusMeta> = {
    new: { label: 'Nouveau', dot: '#DC2626', bg: '#F3F4F6', text: '#475569' },
    assigned: { label: 'Affecté', dot: '#B45309', bg: '#DBEAFE', text: '#1D4ED8' },
    in_progress: { label: 'En cours', dot: '#EA580C', bg: '#FFEDD5', text: '#C2410C' },
    resolved: { label: 'Résolu', dot: '#15803D', bg: '#DCFCE7', text: '#15803D' },
    closed: { label: 'Clôturé', dot: '#64748B', bg: '#F1F5F9', text: '#475569' },
};

export function getStatusMeta(status: string): StatusMeta {
    return STATUS_META[status as IncidentStatus] ?? STATUS_META.new;
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function formatShortDate(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatRelativeDate(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const diffDays = Math.round((today - day) / 86400000);
    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    return formatShortDate(iso);
}