import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect ,useRouter} from 'expo-router';
import { fetchMyIncidents, type Incident } from '@/api/incidents';
import { IncidentCard } from '@/components/student/incidentCard';
import { colors } from '@/theme/colors';

type Filter = 'all' | 'new' | 'assigned' | 'in_progress' | 'resolved';

const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Tous' },
    { key: 'new', label: 'Nouveau' },
    { key: 'assigned', label: 'Affecté' },
    { key: 'in_progress', label: 'En cours' },
    { key: 'resolved', label: 'Résolu' },
];

export default function IncidentsScreen() {
      const router = useRouter();
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [filter, setFilter] = useState<Filter>('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useFocusEffect(
        useCallback(() => {
            let actif = true;
            (async () => {
                setLoading(true);
                setError(false);
                try {
                    const data = await fetchMyIncidents(filter === 'all' ? undefined : { status: filter });
                    if (actif) setIncidents(data.items);
                } catch {
                    if (actif) {
                        setIncidents([]);
                        setError(true);
                    }
                } finally {
                    if (actif) setLoading(false);
                }
            })();
            return () => { actif = false; };
        }, [filter, reloadKey])
    );

    return (
        <View style={styles.screen}>
            {error && (
                <View style={styles.offlineBanner}>
                    <View style={styles.offlineLeft}>
                        <Ionicons name="cloud-offline-outline" size={16} color={colors.offlineText} />
                        <Text style={styles.offlineText}>Hors connexion</Text>
                    </View>
                    <Pressable onPress={() => setReloadKey((k) => k + 1)} hitSlop={8}>
                        <Text style={styles.offlineAction}>Réessayer</Text>
                    </Pressable>
                </View>
            )}

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
                    {FILTERS.map((item) => {
                        const active = filter === item.key;
                        return (
                            <Pressable
                                key={item.key}
                                onPress={() => setFilter(item.key)}
                                style={[styles.pill, active && styles.pillActive]}
                            >
                                <Text style={[styles.pillText, active && styles.pillTextActive]}>{item.label}</Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {loading ? (
                    <Text style={styles.stateText}>Chargement…</Text>
                ) : incidents.length === 0 ? (
                    <View style={styles.emptyBox}>
                        <Text style={styles.emptyText}>
                            {filter === 'all' ? 'Aucun incident pour le moment.' : 'Aucun incident avec ce statut.'}
                        </Text>
                    </View>
                ) : (
                                        incidents.map((incident) => (
                        <IncidentCard
                            key={incident.id}
                            incident={incident}
                            onPress={() => router.push({
                                pathname: '/student/incidentDetail',
                                params: { id: String(incident.id) },
                            })}
                        />
                    ))
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },

    offlineBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.offlineBg,
        paddingHorizontal: 16,
        paddingVertical: 7,
    },
    offlineLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    offlineText: { fontSize: 12, fontWeight: '600', color: colors.offlineText },
    offlineAction: { fontSize: 12, fontWeight: '700', color: colors.offlineText },

    filters: { gap: 8, paddingBottom: 16 },
    pill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
    },
    pillActive: { backgroundColor: colors.navy, borderColor: colors.navy },
    pillText: { fontSize: 12, fontWeight: '600', color: colors.text },
    pillTextActive: { color: colors.white },

    stateText: { textAlign: 'center', color: colors.textMuted, marginTop: 20, fontSize: 13 },
    emptyBox: {
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 24,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
});