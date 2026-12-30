import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { fetchMyIncidents, type Incident } from '@/api/incidents';
import { IncidentCard } from '@/components/student/incidentCard';
import { colors } from '@/theme/colors';

export default function Home() {
    const { user } = useAuth();
    const router = useRouter();
    const [incidents, setIncidents] = useState<Incident[]>([]);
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
                    const data = await fetchMyIncidents();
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
        }, [reloadKey])
    );

    const nbNouveaux = incidents.filter((i) => i.status === 'new').length;
    const nbEnCours = incidents.filter((i) => i.status === 'assigned' || i.status === 'in_progress').length;
    const nbResolus = incidents.filter((i) => i.status === 'resolved').length;

    const prenom = user?.name?.trim().split(/\s+/)[0] ?? '';
    const chambre = user?.room ?? incidents.find((i) => i.room)?.room?.number;
    const etage = incidents.find((i) => i.room?.floor)?.room?.floor;
    const sousTitre = [
        chambre ? `Chambre ${chambre}` : null,
        etage ? `Étage ${etage}` : null,
    ].filter(Boolean).join(' · ');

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
                <Text style={styles.greeting}>Bonjour, {prenom}</Text>
                {sousTitre.length > 0 && <Text style={styles.subtitle}>{sousTitre}</Text>}

                <Pressable
                    style={({ pressed }) => [styles.declareBtn, pressed && styles.pressed]}
                    onPress={() => router.push('/student/declare')}
                >
                    <Ionicons name="add-circle-outline" size={20} color={colors.text} />
                    <Text style={styles.declareText}>Déclarer un incident</Text>
                </Pressable>

                <View style={styles.kpis}>
                    <View style={styles.kpiCard}>
                        <Text style={[styles.kpiValue, { color: colors.navy }]}>
                            {loading ? '…' : nbNouveaux}
                        </Text>
                        <Text style={styles.kpiLabel}>Nouveaux</Text>
                    </View>
                    <View style={styles.kpiCard}>
                        <Text style={[styles.kpiValue, { color: colors.warning }]}>
                            {loading ? '…' : nbEnCours}
                        </Text>
                        <Text style={styles.kpiLabel}>En cours</Text>
                    </View>
                    <View style={styles.kpiCard}>
                        <Text style={[styles.kpiValue, { color: colors.success }]}>
                            {loading ? '…' : nbResolus}
                        </Text>
                        <Text style={styles.kpiLabel}>Résolus</Text>
                    </View>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Derniers incidents</Text>
                    <Pressable onPress={() => router.navigate('/student/incidents')} hitSlop={8}>
                        <Text style={styles.seeAll}>Tout voir</Text>
                    </Pressable>
                </View>

                {loading ? (
                    <Text style={styles.stateText}>Chargement des incidents…</Text>
                ) : incidents.length === 0 ? (
                    <Text style={styles.stateText}>Aucun incident pour le moment.</Text>
                ) : (
                    incidents.slice(0, 3).map((incident) => (
                        <IncidentCard key={incident.id} incident={incident} relativeDate />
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

    greeting: { fontSize: 24, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },

    declareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.orange,
        borderRadius: 12,
        height: 48,
        marginTop: 14,
    },
    pressed: { opacity: 0.8 },
    declareText: { fontSize: 15, fontWeight: '700', color: colors.text },

    kpis: { flexDirection: 'row', gap: 10, marginTop: 14 },
    kpiCard: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 14,
    },
    kpiValue: { fontSize: 22, fontWeight: '700' },
    kpiLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 18,
        marginBottom: 10,
    },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    seeAll: { fontSize: 13, fontWeight: '600', color: colors.navy },

    stateText: { textAlign: 'center', color: colors.textMuted, marginTop: 20, fontSize: 13 },
});