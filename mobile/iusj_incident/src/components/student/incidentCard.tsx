import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Incident } from '@/api/incidents';
import { colors } from '@/theme/colors';
import { formatRelativeDate, formatShortDate, getStatusMeta } from '@/utils/incidentDisplay';

type Props = {
    incident: Incident;
    onPress?: () => void;
    relativeDate?: boolean;
};

export function IncidentCard({ incident, onPress, relativeDate = false }: Props) {
    const meta = getStatusMeta(incident.status);
    const roomLabel = incident.room ? `Chambre ${incident.room.number}` : 'Chambre inconnue';
    const dateLabel = relativeDate ? formatRelativeDate(incident.created_at) : formatShortDate(incident.created_at);
    const metaLabel = [roomLabel, dateLabel].filter(Boolean).join(' · ');

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        >
            <View style={[styles.dot, { backgroundColor: meta.dot }]} />
            <View style={styles.content}>
                <Text style={styles.title} numberOfLines={1}>{incident.title}</Text>
                <Text style={styles.subtitle} numberOfLines={1}>{metaLabel}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                <Text style={[styles.badgeText, { color: meta.text }]}>{meta.label}</Text>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 10,
    },
    cardPressed: { opacity: 0.75 },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
    content: { flex: 1, marginRight: 8 },
    title: { fontSize: 15, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
    badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
    badgeText: { fontSize: 11, fontWeight: '700' },
});