import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { createIncident, fetchIncidentForm, type IncidentFormData } from '@/api/incidents';
import { PhotoSourceSheet } from '@/components/student/photoSourceSheet';
import { SelectField } from '@/components/student/selectField';
import { colors } from '@/theme/colors';

const TOTAL_STEPS = 3;
const MAX_PHOTOS = 5;
const GENERIC_ERROR_MESSAGE = 'Une erreur est survenue. Réessaie.';

type Step = 1 | 2 | 3;
type Priority = '0' | '1' | '2' | '3';

type PickedImage = {
    id: string;
    uri: string;
    name: string;
    type: string;
    size?: number;
};

const PRIORITIES: { key: Priority; label: string; bg: string; text: string }[] = [
    { key: '0', label: 'Basse', bg: '#DCFCE7', text: '#15803D' },
    { key: '1', label: 'Moyenne', bg: '#FEF9C3', text: '#854D0E' },
    { key: '2', label: 'Haute', bg: '#FFEDD5', text: '#C2410C' },
    { key: '3', label: 'Urgente', bg: '#FEE2E2', text: '#B91C1C' },
];

function formatFileSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export default function DeclareScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [step, setStep] = useState<Step>(1);

    const [formData, setFormData] = useState<IncidentFormData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    // Étape 1/3 : localisation
    const [buildingId, setBuildingId] = useState<number | null>(null);
    const [floorId, setFloorId] = useState<number | null>(null);
    const [roomId, setRoomId] = useState<number | null>(null);

    // Étape 2/3 : détails
    const [equipmentId, setEquipmentId] = useState<number | null>(null);
    const [categoryId, setCategoryId] = useState<number | null>(null);
    const [priority, setPriority] = useState<Priority>('1');
    const [title, setTitle] = useState('');

    // Étape 3/3 : description et photos
    const [description, setDescription] = useState('');
    const [images, setImages] = useState<PickedImage[]>([]);
    const [sourceSheetVisible, setSourceSheetVisible] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let actif = true;

        (async () => {
            setLoading(true);
            setError(false);
            try {
                const data = await fetchIncidentForm();
                if (!actif) return;
                setFormData(data);

                // Préremplissage avec la chambre de l'étudiant
                let foundBuildingId: number | null = null;
                let foundFloorId: number | null = null;
                let foundRoomId: number | null = null;
                if (data.default_room_id) {
                    for (const building of data.buildings) {
                        for (const floor of building.floors) {
                            const room = floor.rooms.find((r) => r.id === data.default_room_id);
                            if (room) {
                                foundBuildingId = building.id;
                                foundFloorId = floor.id;
                                foundRoomId = room.id;
                                break;
                            }
                        }
                        if (foundRoomId) break;
                    }
                }
                setBuildingId(foundBuildingId);
                setFloorId(foundFloorId);
                setRoomId(foundRoomId);
            } catch {
                if (actif) {
                    setFormData(null);
                    setError(true);
                }
            } finally {
                if (actif) setLoading(false);
            }
        })();

        return () => { actif = false; };
    }, [reloadKey]);

    // --- Étape 1 : sélections en cascade ---
    const selectedBuilding = useMemo(
        () => formData?.buildings.find((b) => b.id === buildingId) ?? null,
        [formData, buildingId]
    );
    const selectedFloor = useMemo(
        () => selectedBuilding?.floors.find((f) => f.id === floorId) ?? null,
        [selectedBuilding, floorId]
    );
    const selectedRoom = useMemo(
        () => selectedFloor?.rooms.find((r) => r.id === roomId) ?? null,
        [selectedFloor, roomId]
    );

    const buildingOptions = useMemo(
        () => (formData?.buildings ?? []).map((b) => ({ id: b.id, label: b.name })),
        [formData]
    );
    const floorOptions = useMemo(
        () => (selectedBuilding?.floors ?? []).map((f) => ({ id: f.id, label: f.label })),
        [selectedBuilding]
    );
    const roomOptions = useMemo(
        () => (selectedFloor?.rooms ?? []).map((r) => ({ id: r.id, label: r.label })),
        [selectedFloor]
    );

    // --- Étape 2 : équipements et catégories ---
    const availableEquipment = useMemo(
        () => (formData?.equipment ?? []).filter(
            (item) => roomId === null || item.room_id === null || item.room_id === roomId
        ),
        [formData, roomId]
    );
    const selectedEquipment = useMemo(
        () => availableEquipment.find((item) => item.id === equipmentId) ?? null,
        [availableEquipment, equipmentId]
    );
    const selectedCategory = useMemo(
        () => (formData?.categories ?? []).find((item) => item.id === categoryId) ?? null,
        [formData, categoryId]
    );

    const equipmentOptions = useMemo(
        () => [
            { id: 0, label: 'Aucun équipement' },
            ...availableEquipment.map((item) => ({ id: item.id, label: item.name })),
        ],
        [availableEquipment]
    );
    const categoryOptions = useMemo(
        () => (formData?.categories ?? []).map((item) => ({ id: item.id, label: item.name })),
        [formData]
    );

    const canContinueStep1 = buildingId !== null && floorId !== null && roomId !== null;

    const onBack = () => {
        if (submitting) return;
        if (step === 3) setStep(2);
        else if (step === 2) setStep(1);
        else router.back();
    };

    const onNext = () => {
        if (step === 1) {
            if (!canContinueStep1) {
                Alert.alert('Localisation incomplète', 'Sélectionne un bâtiment, un étage et une chambre.');
                return;
            }
            setStep(2);
            return;
        }

        if (step === 2) {
            if (!categoryId) {
                Alert.alert('Catégorie requise', 'Sélectionne une catégorie pour l’incident.');
                return;
            }
            if (!title.trim()) {
                Alert.alert('Titre requis', 'Saisis un titre pour l’incident.');
                return;
            }
            setStep(3);
        }
    };

    const appendAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
        setImages((previous) => {
            const next = [...previous];
            for (const asset of assets) {
                if (next.length >= MAX_PHOTOS) break;
                next.push({
                    id: `${Date.now()}-${next.length}-${asset.uri}`,
                    uri: asset.uri,
                    name: asset.fileName ?? `photo_${next.length + 1}.jpg`,
                    type: asset.mimeType ?? 'image/jpeg',
                    size: asset.fileSize,
                });
            }
            return next;
        });
    };

    const pickImages = async (source: 'camera' | 'library') => {
        const remaining = MAX_PHOTOS - images.length;
        if (remaining <= 0) {
            Alert.alert('Limite atteinte', `Vous pouvez joindre au maximum ${MAX_PHOTOS} photos.`);
            return;
        }

        try {
            const permission = source === 'camera'
                ? await ImagePicker.requestCameraPermissionsAsync()
                : await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                Alert.alert(
                    'Autorisation requise',
                    source === 'camera'
                        ? 'Autorise l’accès à l’appareil photo pour joindre une photo.'
                        : 'Autorise l’accès à la galerie pour joindre des photos.'
                );
                return;
            }

            let result: ImagePicker.ImagePickerResult;
            if (source === 'camera') {
                result = await ImagePicker.launchCameraAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 0.5,
                });
            } else {
                result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsMultipleSelection: true,
                    selectionLimit: remaining,
                    quality: 0.5,
                });
            }

            if (result.canceled || !result.assets?.length) return;
            appendAssets(result.assets.slice(0, remaining));
        } catch (error) {
            console.error('[Déclaration] Sélection de photos impossible', error);
            Alert.alert('Photos indisponibles', GENERIC_ERROR_MESSAGE);
        }
    };

    const openPicker = (source: 'camera' | 'library') => {
        setSourceSheetVisible(false);
        setTimeout(() => {
            void pickImages(source);
        }, 350);
    };

    const removeImage = (id: string) => {
        setImages((previous) => previous.filter((item) => item.id !== id));
    };

    const onSubmit = async () => {
        if (submitting) return;
        if (!formData || !categoryId || !title.trim()) {
            Alert.alert('Formulaire incomplet', 'Reviens aux étapes précédentes pour compléter les informations.');
            return;
        }
        if (!description.trim()) {
            Alert.alert('Description requise', 'Décris brièvement le problème rencontré.');
            return;
        }

        setSubmitting(true);
        try {
            const imagesBase64: string[] = [];
            for (const item of images) {
                const base64 = await FileSystem.readAsStringAsync(item.uri, { encoding: 'base64' });
                imagesBase64.push(base64);
            }

            const created = await createIncident({
                title: title.trim(),
                detail: description.trim(),
                priority,
                equipment_id: equipmentId ?? undefined,
                category_id: categoryId,
                images_base64: imagesBase64,
            });

            router.replace({
                pathname: '/student/confirmation',
                params: {
                    id: String(created.id),
                    reference: created.reference || `INC-${String(created.id).padStart(3, '0')}`,
                    room: created.room?.number ?? '',
                    floor: created.room?.floor ?? '',
                },
            });
        } catch (error) {
            console.error('[Déclaration] Échec de l’envoi de l’incident', error);
            const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
            Alert.alert('Envoi impossible', message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View style={styles.screen}>
            <View style={[styles.header, { paddingTop: insets.top }]}>
                <View style={styles.headerRow}>
                    <Pressable
                        onPress={onBack}
                        hitSlop={10}
                        style={[styles.backBtn, submitting && styles.nextBtnDisabled]}
                        disabled={submitting}
                        accessibilityLabel="Retour"
                    >
                        <Ionicons name="arrow-back" size={24} color={colors.white} />
                    </Pressable>
                    <Text style={styles.headerTitle}>Déclarer un incident</Text>
                    <View style={styles.stepPill}>
                        <Text style={styles.stepPillText}>Étape {step}/{TOTAL_STEPS}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.progressTrack}>
                <View
                    style={[
                        styles.progressFill,
                        { width: `${Math.round((step / TOTAL_STEPS) * 100)}%` },
                    ]}
                />
            </View>

            {error && (
                <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>Hors connexion</Text>
                    <Pressable onPress={() => setReloadKey((k) => k + 1)} hitSlop={8}>
                        <Text style={styles.offlineAction}>Réessayer</Text>
                    </Pressable>
                </View>
            )}

            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    {step === 1 && (
                        <>
                            <Pressable
                                style={({ pressed }) => [styles.scanBtn, pressed && styles.pressed]}
                                onPress={() => Alert.alert('Scanner un QR code', 'L’écran de scan arrive à une prochaine étape.')}
                            >
                                <Ionicons name="qr-code-outline" size={20} color={colors.navy} />
                                <Text style={styles.scanText}>Scanner un QR code</Text>
                            </Pressable>

                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Localisation</Text>

                                {loading ? (
                                    <Text style={styles.stateText}>Chargement des localisations…</Text>
                                ) : !formData ? (
                                    <Text style={styles.stateText}>Impossible de charger les localisations. Réessaie.</Text>
                                ) : (
                                    <>
                                        <SelectField
                                            label="Bâtiment"
                                            value={selectedBuilding?.name ?? null}
                                            placeholder="Choisir un bâtiment"
                                            options={buildingOptions}
                                            onSelect={(option) => {
                                                setBuildingId(option.id);
                                                setFloorId(null);
                                                setRoomId(null);
                                                setEquipmentId(null);
                                            }}
                                        />
                                        <SelectField
                                            label="Étage"
                                            value={selectedFloor?.label ?? null}
                                            placeholder="Choisir un étage"
                                            options={floorOptions}
                                            disabled={!selectedBuilding}
                                            onSelect={(option) => {
                                                setFloorId(option.id);
                                                setRoomId(null);
                                                setEquipmentId(null);
                                            }}
                                        />
                                        <SelectField
                                            label="Chambre"
                                            value={selectedRoom?.label ?? null}
                                            placeholder="Choisir une chambre"
                                            options={roomOptions}
                                            disabled={!selectedFloor}
                                            onSelect={(option) => {
                                                setRoomId(option.id);
                                                setEquipmentId(null);
                                            }}
                                        />
                                    </>
                                )}
                            </View>
                        </>
                    )}

                    {step === 2 && (
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Détails</Text>

                            <SelectField
                                label="Équipement concerné (optionnel)"
                                value={selectedEquipment?.name ?? null}
                                placeholder="Aucun équipement"
                                options={equipmentOptions}
                                onSelect={(option) => {
                                    if (option.id === 0) {
                                        setEquipmentId(null);
                                        return;
                                    }
                                    setEquipmentId(option.id);
                                    const equipment = availableEquipment.find((item) => item.id === option.id);
                                    if (equipment?.category_id) setCategoryId(equipment.category_id);
                                }}
                            />

                            <SelectField
                                label="Catégorie"
                                value={selectedCategory?.name ?? null}
                                placeholder="Choisir une catégorie"
                                options={categoryOptions}
                                onSelect={(option) => setCategoryId(option.id)}
                            />

                            <Text style={styles.fieldLabel}>Priorité</Text>
                            <View style={styles.priorityRow}>
                                {PRIORITIES.map((item) => {
                                    const selected = priority === item.key;
                                    return (
                                        <Pressable
                                            key={item.key}
                                            onPress={() => setPriority(item.key)}
                                            style={[
                                                styles.priorityChip,
                                                { backgroundColor: item.bg },
                                                selected && styles.priorityChipSelected,
                                            ]}
                                        >
                                            <Text style={[styles.priorityText, { color: item.text }]}>
                                                {item.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <Text style={styles.fieldLabel}>Titre</Text>
                            <TextInput
                                style={styles.titleInput}
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Ex. Ventilateur en panne"
                                placeholderTextColor={colors.textLight}
                                maxLength={120}
                            />
                        </View>
                    )}

                    {step === 3 && (
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Description et photo</Text>

                            <Text style={styles.fieldLabel}>Description (3 lignes max)</Text>
                            <TextInput
                                style={styles.descriptionInput}
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Décris le problème rencontré…"
                                placeholderTextColor={colors.textLight}
                                multiline
                                numberOfLines={3}
                                maxLength={300}
                                textAlignVertical="top"
                            />

                            <Pressable
                                onPress={() => setSourceSheetVisible(true)}
                                disabled={submitting || images.length >= MAX_PHOTOS}
                                style={({ pressed }) => [
                                    styles.photoBtn,
                                    (submitting || images.length >= MAX_PHOTOS) && styles.nextBtnDisabled,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Ionicons name="camera-outline" size={20} color={colors.navy} />
                                <Text style={styles.photoBtnText}>Joindre une photo</Text>
                                <View style={styles.photoCountPill}>
                                    <Text style={styles.photoCountText}>{images.length}/{MAX_PHOTOS}</Text>
                                </View>
                            </Pressable>

                            {images.map((item) => (
                                <View key={item.id} style={styles.photoRow}>
                                    <Image source={{ uri: item.uri }} style={styles.photoThumb} />
                                    <View style={styles.photoMeta}>
                                        <Text style={styles.photoName} numberOfLines={1}>{item.name}</Text>
                                        {item.size ? (
                                            <Text style={styles.photoSize}>{formatFileSize(item.size)}</Text>
                                        ) : null}
                                    </View>
                                    <Pressable
                                        onPress={() => removeImage(item.id)}
                                        disabled={submitting}
                                        hitSlop={10}
                                        accessibilityLabel="Retirer la photo"
                                    >
                                        <Ionicons name="close" size={22} color={colors.textMuted} />
                                    </Pressable>
                                </View>
                            ))}

                            {images.length >= MAX_PHOTOS && (
                                <Text style={styles.photoLimitText}>
                                    Limite de {MAX_PHOTOS} photos atteinte.
                                </Text>
                            )}
                        </View>
                    )}
                </ScrollView>

                {step < 3 ? (
                    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                        {step === 2 && (
                            <Pressable
                                onPress={onBack}
                                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                            >
                                <Text style={styles.secondaryText}>Retour</Text>
                            </Pressable>
                        )}
                        <Pressable
                            onPress={onNext}
                            disabled={loading || error}
                            style={({ pressed }) => [
                                styles.nextBtn,
                                (loading || error) && styles.nextBtnDisabled,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={styles.nextText}>Suivant</Text>
                            <Ionicons name="arrow-forward" size={18} color={colors.text} />
                        </Pressable>
                    </View>
                ) : (
                    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                        <Pressable
                            onPress={onSubmit}
                            disabled={submitting}
                            style={({ pressed }) => [
                                styles.nextBtn,
                                submitting && styles.nextBtnDisabled,
                                pressed && styles.pressed,
                            ]}
                        >
                            {submitting && <ActivityIndicator size="small" color={colors.text} />}
                            <Text style={styles.nextText}>
                                {submitting ? 'Envoi en cours…' : 'Envoyer l’incident'}
                            </Text>
                        </Pressable>
                    </View>
                )}
            </KeyboardAvoidingView>

            <PhotoSourceSheet
                visible={sourceSheetVisible && !submitting}
                remaining={MAX_PHOTOS - images.length}
                onClose={() => setSourceSheetVisible(false)}
                onCamera={() => openPicker('camera')}
                onLibrary={() => openPicker('library')}
            />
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
    stepPill: { backgroundColor: '#DBEAFE', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, marginRight: 4 },
    stepPillText: { color: colors.navy, fontSize: 12, fontWeight: '700' },

    progressTrack: {
        height: 4,
        backgroundColor: '#E2E8F0',
        borderRadius: 2,
        marginHorizontal: 16,
        marginTop: 10,
        marginBottom: 12,
        overflow: 'hidden',
    },
    progressFill: { height: 4, backgroundColor: colors.orange, borderRadius: 2 },

    offlineBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.offlineBg,
        paddingHorizontal: 16,
        paddingVertical: 7,
    },
    offlineText: { fontSize: 12, fontWeight: '600', color: colors.offlineText },
    offlineAction: { fontSize: 12, fontWeight: '700', color: colors.offlineText },

    container: { flex: 1 },
    flex: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 2, paddingBottom: 24 },

    scanBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        height: 48,
    },
    scanText: { color: colors.navy, fontSize: 14, fontWeight: '700' },

    card: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        padding: 16,
        marginTop: 14,
        paddingBottom: 20,
    },
    cardTitle: { color: colors.navy, fontSize: 16, fontWeight: '700', marginBottom: 2 },
    stateText: { color: colors.textMuted, fontSize: 13, marginTop: 14 },

    fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.text, marginTop: 12, marginBottom: 6 },
    priorityRow: { flexDirection: 'row', gap: 8 },
    priorityChip: {
        flex: 1,
        height: 40,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    priorityChipSelected: { borderColor: colors.navy },
    priorityText: { fontSize: 12, fontWeight: '700' },
    titleInput: {
        height: 46,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        fontSize: 14,
        color: colors.text,
        backgroundColor: colors.card,
    },

    descriptionInput: {
        minHeight: 92,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        lineHeight: 20,
        color: colors.text,
        backgroundColor: colors.card,
    },
    photoBtn: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 48,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        marginTop: 16,
    },
    photoBtnText: { color: colors.navy, fontSize: 14, fontWeight: '700' },
    photoCountPill: {
        position: 'absolute',
        right: 12,
        backgroundColor: '#EEF2FF',
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    photoCountText: { color: colors.navy, fontSize: 11, fontWeight: '700' },
    photoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 10,
        marginTop: 12,
    },
    photoThumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.background },
    photoMeta: { flex: 1 },
    photoName: { fontSize: 14, fontWeight: '600', color: colors.text },
    photoSize: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    photoLimitText: { fontSize: 12, color: colors.textMuted, marginTop: 8, textAlign: 'center' },

    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 10,
        backgroundColor: colors.background,
    },
    secondaryBtn: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryText: { color: colors.navy, fontSize: 15, fontWeight: '700' },
    nextBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.orange,
        height: 48,
        borderRadius: 12,
    },
    nextBtnDisabled: { opacity: 0.45 },
    nextText: { color: colors.text, fontSize: 15, fontWeight: '700' },
    pressed: { opacity: 0.8 },
});