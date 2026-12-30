import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import {
    downloadIncidentPhoto,
    fetchIncident,
    type IncidentDetail,
    type IncidentHistoryEvent,
} from '@/api/incidents';
import { colors } from '@/theme/colors';
import { getStatusMeta } from '@/utils/incidentDisplay';

type Tab = 'infos' | 'suivi';

const TABS: { key: Tab; label: string }[] = [
    { key: 'infos', label: 'Infos' },
    { key: 'suivi', label: 'Suivi' },
];

const PRIORITY_META: Record<string, { label: string; bg: string; dot: string; text: string }> = {
    '0': { label: 'Basse', bg: '#DCFCE7', dot: '#16A34A', text: '#15803D' },
    '1': { label: 'Moyenne', bg: '#FEF9C3', dot: '#CA8A04', text: '#854D0E' },
    '2': { label: 'Haute', bg: '#FFEDD5', dot: '#EA580C', text: '#C2410C' },
    '3': { label: 'Urgente', bg: '#FEE2E2', dot: '#DC2626', text: '#B91C1C' },
};
const DEFAULT_PRIORITY = PRIORITY_META['0'];

const GENERIC_ERROR_MESSAGE = 'Une erreur est survenue. Réessaie.';
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

function formatDateTime(iso: string | null) {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()} à ${hours}h${minutes}`;
}

export default function IncidentDetailScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ id?: string }>();
    const rawId = typeof params.id === 'string' ? params.id : '';
    const incidentId = Number(rawId);

    const [incident, setIncident] = useState<IncidentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [tab, setTab] = useState<Tab>('infos');
    const [activePhoto, setActivePhoto] = useState(0);
    const [photoSources, setPhotoSources] = useState<Record<number, string>>({});
    const [photoErrors, setPhotoErrors] = useState<Record<number, boolean>>({});
    const [photoRetryKey, setPhotoRetryKey] = useState(0);

    useEffect(() => {
        let actif = true;

        (async () => {
            if (!Number.isInteger(incidentId) || incidentId <= 0) {
                setIncident(null);
                setError('Incident introuvable.');
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);
            try {
                const data = await fetchIncident(incidentId);
                if (!actif) return;
                setIncident(data);
                setActivePhoto(0);
                setPhotoErrors({});
            } catch (e) {
                console.error('[Détail incident] chargement impossible', e);
                if (!actif) return;
                setError(e instanceof ApiError && e.status === 404 ? e.message : GENERIC_ERROR_MESSAGE);
            } finally {
                if (actif) setLoading(false);
            }
        })();

        return () => { actif = false; };
    }, [incidentId, reloadKey]);

    useEffect(() => {
        const list = incident?.photos ?? [];
        if (list.length === 0) return;
        let actif = true;

        (async () => {
            const results = await Promise.all(list.map(async (photo) => {
                try {
                    const uri = await downloadIncidentPhoto(photo);
                    return { id: photo.id, uri, failed: false };
                } catch (e) {
                    console.error('[Détail incident] photo indisponible', { photoId: photo.id, error: e });
                    return { id: photo.id, uri: '', failed: true };
                }
            }));
            if (!actif) return;

            const nextSources: Record<number, string> = {};
            const nextErrors: Record<number, boolean> = {};
            for (const result of results) {
                if (result.failed) nextErrors[result.id] = true;
                else nextSources[result.id] = result.uri;
            }
            setPhotoSources((previous) => ({ ...previous, ...nextSources }));
            setPhotoErrors((previous) => {
                const next = { ...previous };
                for (const key of Object.keys(nextSources)) delete next[Number(key)];
                return { ...next, ...nextErrors };
            });
        })();

        return () => { actif = false; };
    }, [incident, photoRetryKey]);

    const photos = incident?.photos ?? [];
    const safePhotoIndex = photos.length > 0 ? Math.min(activePhoto, photos.length - 1) : 0;
    const statusMeta = incident ? getStatusMeta(incident.status) : getStatusMeta('new');
    const priorityMeta = incident ? (PRIORITY_META[incident.priority] ?? DEFAULT_PRIORITY) : DEFAULT_PRIORITY;

    const currentPhoto = photos.length > 0 ? photos[safePhotoIndex] : null;
    const currentPhotoUri = currentPhoto ? photoSources[currentPhoto.id] : undefined;
    const currentPhotoFailed = currentPhoto ? !!photoErrors[currentPhoto.id] : false;
    const currentPhotoLoading = !!currentPhoto && !currentPhotoUri && !currentPhotoFailed;

    const goToPhoto = (index: number) => {
        if (photos.length === 0) return;
        setActivePhoto(((index % photos.length) + photos.length) % photos.length);
    };

    const retryCurrentPhoto = () => {
        if (!currentPhoto) return;
        setPhotoErrors((previous) => {
            const next = { ...previous };
            delete next[currentPhoto.id];
            return next;
        });
        setPhotoRetryKey((key) => key + 1);
    };

    return (
        <View style={styles.screen}>
            <View style={[styles.header, { paddingTop: insets.top }]}>
                <View style={styles.headerRow}>
                    <Pressable
                        onPress={() => router.back()}
                        hitSlop={10}
                        style={styles.backBtn}
                        accessibilityLabel="Retour"
                    >
                        <Ionicons name="arrow-back" size={24} color={colors.white} />
                    </Pressable>
                    <Text style={styles.headerTitle} numberOfLines={1}>
                        detail de l'incident 
                    </Text>
                </View>
            </View>

            {error && incident && (
                <View style={styles.offlineBanner}>
                    <View style={styles.offlineLeft}>
                        <Ionicons name="cloud-offline-outline" size={16} color={colors.offlineText} />
                        <Text style={styles.offlineText}>Mise à jour impossible</Text>
                    </View>
                    <Pressable onPress={() => setReloadKey((k) => k + 1)} hitSlop={8}>
                        <Text style={styles.offlineAction}>Réessayer</Text>
                    </Pressable>
                </View>
            )}

            {loading && !incident ? (
                <View style={styles.stateBox}>
                    <ActivityIndicator size="large" color={colors.navy} />
                    <Text style={styles.stateText}>Chargement de l’incident…</Text>
                </View>
            ) : !incident ? (
                <View style={styles.stateBox}>
                    <Ionicons name="alert-circle-outline" size={40} color={colors.textMuted} />
                    <Text style={styles.stateTitle}>{error ?? 'Incident introuvable.'}</Text>
                    <Pressable
                        onPress={() => setReloadKey((k) => k + 1)}
                        style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.retryText}>Réessayer</Text>
                    </Pressable>
                </View>
            ) : (
                <ScrollView
                    style={styles.container}
                    contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
                >
                    <View style={styles.card}>
                        <Text style={styles.title}>{incident.title}</Text>
                        <View style={styles.pillsRow}>
                            <View style={[styles.statusPill, { backgroundColor: statusMeta.bg }]}>
                                <Text style={[styles.statusText, { color: statusMeta.text }]}>
                                    {statusMeta.label}
                                </Text>
                            </View>
                            <View style={[styles.priorityPill, { backgroundColor: priorityMeta.bg }]}>
                                <View style={[styles.priorityDot, { backgroundColor: priorityMeta.dot }]} />
                                <Text style={[styles.priorityText, { color: priorityMeta.text }]}>
                                    Priorité {priorityMeta.label}
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.tabs}>
                        {TABS.map((item) => {
                            const active = tab === item.key;
                            return (
                                <Pressable
                                    key={item.key}
                                    onPress={() => setTab(item.key)}
                                    style={[styles.tab, active && styles.tabActive]}
                                >
                                    <Text style={[styles.tabText, active && styles.tabTextActive]}>
                                        {item.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {tab === 'infos' ? (
                        <View style={styles.card}>
                            <View style={styles.infoRow}>
                                <Ionicons name="location-outline" size={22} color={colors.navy} />
                                <View style={styles.infoText}>
                                    <Text style={styles.infoLabel}>Localisation</Text>
                                    <Text style={styles.infoValue}>
                                        {incident.room?.label ?? 'Non renseignée'}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.infoRow}>
                                <Ionicons name="construct-outline" size={22} color={colors.navy} />
                                <View style={styles.infoText}>
                                    <Text style={styles.infoLabel}>Équipement</Text>
                                    <Text style={styles.infoValue}>
                                        {incident.equipment?.name ?? 'Aucun équipement'}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.descriptionBlock}>
                                <Text style={styles.infoLabel}>Description</Text>
                                <Text style={styles.descriptionText}>
                                    {incident.detail?.trim() ? incident.detail : 'Aucune description fournie.'}
                                </Text>
                            </View>

                            {photos.length > 0 ? (
                                <View style={styles.gallery}>
                                    <View style={styles.galleryHeader}>
                                        <Text style={styles.infoLabel}>Photos</Text>
                                        <Text style={styles.galleryCount}>
                                            {safePhotoIndex + 1}/{photos.length}
                                        </Text>
                                    </View>

                                    <View style={styles.mainImageWrap}>
                                        {currentPhotoUri && currentPhoto ? (
                                            <Image
                                                key={currentPhotoUri}
                                                source={{ uri: currentPhotoUri }}
                                                style={styles.mainImage}
                                                resizeMode="contain"
                                                onError={(event) => {
                                                    console.error('[Détail incident] affichage photo impossible', {
                                                        photoId: currentPhoto.id,
                                                        error: event.nativeEvent,
                                                    });
                                                    setPhotoErrors((previous) => ({
                                                        ...previous,
                                                        [currentPhoto.id]: true,
                                                    }));
                                                }}
                                            />
                                        ) : null}
                                        {currentPhotoLoading && (
                                            <View style={styles.imageOverlay} pointerEvents="none">
                                                <ActivityIndicator color={colors.navy} />
                                            </View>
                                        )}
                                        {currentPhotoFailed && (
                                            <View style={styles.imageOverlay}>
                                                <Ionicons name="image-outline" size={30} color={colors.textMuted} />
                                                <Text style={styles.imageErrorText}>Photo indisponible</Text>
                                                <Pressable
                                                    onPress={retryCurrentPhoto}
                                                    style={({ pressed }) => [
                                                        styles.photoRetryBtn,
                                                        pressed && styles.pressed,
                                                    ]}
                                                >
                                                    <Text style={styles.photoRetryText}>Réessayer</Text>
                                                </Pressable>
                                            </View>
                                        )}
                                        {photos.length > 1 && (
                                            <>
                                                <Pressable
                                                    onPress={() => goToPhoto(safePhotoIndex - 1)}
                                                    hitSlop={8}
                                                    style={({ pressed }) => [
                                                        styles.carouselArrow,
                                                        styles.carouselArrowLeft,
                                                        pressed && styles.pressed,
                                                    ]}
                                                    accessibilityLabel="Photo précédente"
                                                >
                                                    <Ionicons name="chevron-back" size={22} color={colors.white} />
                                                </Pressable>
                                                <Pressable
                                                    onPress={() => goToPhoto(safePhotoIndex + 1)}
                                                    hitSlop={8}
                                                    style={({ pressed }) => [
                                                        styles.carouselArrow,
                                                        styles.carouselArrowRight,
                                                        pressed && styles.pressed,
                                                    ]}
                                                    accessibilityLabel="Photo suivante"
                                                >
                                                    <Ionicons name="chevron-forward" size={22} color={colors.white} />
                                                </Pressable>
                                            </>
                                        )}
                                    </View>

                                    {photos.length > 1 && (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            contentContainerStyle={styles.thumbsRow}
                                        >
                                            {photos.map((photo, index) => {
                                                const active = index === safePhotoIndex;
                                                const uri = photoSources[photo.id];
                                                const failed = !!photoErrors[photo.id];
                                                return (
                                                    <Pressable
                                                        key={photo.id}
                                                        onPress={() => goToPhoto(index)}
                                                        style={[styles.thumbWrap, active && styles.thumbWrapActive]}
                                                        accessibilityLabel={`Afficher la photo ${index + 1}`}
                                                    >
                                                        {uri ? (
                                                            <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />
                                                        ) : (
                                                            <View style={styles.thumbPlaceholder}>
                                                                {failed ? (
                                                                    <Ionicons
                                                                        name="alert-circle-outline"
                                                                        size={18}
                                                                        color={colors.textLight}
                                                                    />
                                                                ) : (
                                                                    <ActivityIndicator size="small" color={colors.navy} />
                                                                )}
                                                            </View>
                                                        )}
                                                    </Pressable>
                                                );
                                            })}
                                        </ScrollView>
                                    )}

                                    <Text style={styles.photoCaption}>
                                        {photos.length > 1
                                            ? 'Touchez une miniature pour afficher la photo en grand.'
                                            : 'Photo jointe lors du signalement'}
                                    </Text>
                                </View>
                            ) : (
                                <View style={styles.noPhoto}>
                                    <Ionicons name="image-outline" size={20} color={colors.textMuted} />
                                    <Text style={styles.noPhotoText}>Aucune photo jointe à cet incident.</Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.card}>
                            {incident.history.length === 0 ? (
                                <Text style={styles.stateText}>Aucun suivi pour le moment.</Text>
                            ) : (
                                incident.history.map((event, index) => (
                                    <TimelineRow
                                        key={event.key}
                                        event={event}
                                        last={index === incident.history.length - 1}
                                    />
                                ))
                            )}
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
}

function TimelineRow({ event, last }: { event: IncidentHistoryEvent; last: boolean }) {
    return (
        <View style={styles.timelineRow}>
            <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, event.done ? styles.timelineDotDone : styles.timelineDotPending]}>
                    <Ionicons name={event.done ? 'checkmark' : 'time-outline'} size={13} color={colors.white} />
                </View>
                {!last && <View style={styles.timelineLine} />}
            </View>
            <View style={[styles.timelineContent, !last && styles.timelineContentSpaced]}>
                <Text style={styles.timelineTitle}>{event.title}</Text>
                {event.date ? <Text style={styles.timelineDate}>{formatDateTime(event.date)}</Text> : null}
                {event.description ? <Text style={styles.timelineDesc}>{event.description}</Text> : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },

    header: { backgroundColor: colors.navy },
    headerRow: {
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1, marginLeft: 4, color: colors.white, fontSize: 18, fontWeight: '700' },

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

    stateBox: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
        gap: 12,
    },
    stateText: { textAlign: 'center', color: colors.textMuted, fontSize: 13, marginTop: 2 },
    stateTitle: { textAlign: 'center', color: colors.text, fontSize: 15, fontWeight: '600' },
    retryBtn: {
        marginTop: 4,
        paddingHorizontal: 20,
        height: 42,
        borderRadius: 10,
        backgroundColor: colors.navy,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryText: { color: colors.white, fontSize: 14, fontWeight: '700' },

    container: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 16 },

    card: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        padding: 16,
        marginTop: 12,
    },
    title: { color: colors.text, fontSize: 19, fontWeight: '700', lineHeight: 25 },
    pillsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
    },
    statusPill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
    statusText: { fontSize: 12, fontWeight: '700' },
    priorityPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    priorityDot: { width: 6, height: 6, borderRadius: 3 },
    priorityText: { fontSize: 12, fontWeight: '700' },

    tabs: {
        flexDirection: 'row',
        backgroundColor: '#E9EDF4',
        borderRadius: 12,
        padding: 4,
        marginTop: 12,
    },
    tab: {
        flex: 1,
        height: 38,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabActive: {
        backgroundColor: colors.card,
        shadowColor: '#0F172A',
        shadowOpacity: 0.08,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
    },
    tabText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
    tabTextActive: { color: colors.navy, fontWeight: '700' },

    infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
    infoText: { flex: 1 },
    infoLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 3 },
    infoValue: { fontSize: 14, fontWeight: '500', color: colors.text, lineHeight: 20 },

    descriptionBlock: { marginBottom: 16 },
    descriptionText: { fontSize: 14, lineHeight: 21, color: colors.text, marginTop: 2 },

    gallery: { marginTop: 2 },
    galleryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    galleryCount: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
    mainImageWrap: {
        width: '100%',
        aspectRatio: 4 / 3,
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: '#E2E8F0',
    },
    mainImage: { width: '100%', height: '100%' },
    imageOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: 'rgba(226, 232, 240, 0.85)',
    },
    imageErrorText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },

    thumbsRow: { gap: 8, paddingTop: 10, paddingBottom: 2 },
    thumbWrap: {
        width: 64,
        height: 64,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: 'transparent',
        padding: 2,
        backgroundColor: '#E2E8F0',
        overflow: 'hidden',
        opacity: 0.65,
    },
    thumbWrapActive: { borderColor: colors.navy, opacity: 1 },
    thumb: { width: '100%', height: '100%', borderRadius: 8 },
    thumbPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    photoRetryBtn: {
        marginTop: 4,
        paddingHorizontal: 14,
        height: 32,
        borderRadius: 8,
        backgroundColor: colors.navy,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoRetryText: { color: colors.white, fontSize: 12, fontWeight: '700' },

    carouselArrow: {
        position: 'absolute',
        top: '50%',
        marginTop: -18,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    carouselArrowLeft: { left: 10 },
    carouselArrowRight: { right: 10 },

    photoCaption: { fontSize: 12, color: colors.textMuted, marginTop: 8 },

    noPhoto: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    noPhotoText: { flex: 1, fontSize: 13, color: colors.textMuted },

    timelineRow: { flexDirection: 'row', alignItems: 'stretch' },
    timelineRail: { width: 26, alignItems: 'center' },
    timelineDot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    timelineDotDone: { backgroundColor: colors.navy },
    timelineDotPending: { backgroundColor: colors.orange },
    timelineLine: { flex: 1, width: 2, backgroundColor: '#E2E8F0', marginVertical: 4 },
    timelineContent: { flex: 1, marginLeft: 10, paddingTop: 1 },
    timelineContentSpaced: { paddingBottom: 18 },
    timelineTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    timelineDate: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    timelineDesc: { fontSize: 13, color: colors.textMuted, marginTop: 4, lineHeight: 19 },

    pressed: { opacity: 0.8 },
});