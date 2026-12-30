import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';

type Props = {
    visible: boolean;
    remaining: number;
    onClose: () => void;
    onCamera: () => void;
    onLibrary: () => void;
};

export function PhotoSourceSheet({
    visible,
    remaining,
    onClose,
    onCamera,
    onLibrary,
}: Props) {
    const insets = useSafeAreaInsets();
    const canPick = remaining > 0;
    const remainingLabel = `${remaining} photo${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''} sur 5`;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" />

                <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
                    <View style={styles.handle} />

                    <View style={styles.header}>
                        <View style={styles.headerIcon}>
                            <Ionicons name="images-outline" size={22} color={colors.navy} />
                        </View>
                        <View style={styles.headerText}>
                            <Text style={styles.title}>Ajouter des photos</Text>
                            <Text style={styles.subtitle}>
                                {canPick ? remainingLabel : 'Limite de 5 photos atteinte'}
                            </Text>
                        </View>
                        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
                            <Ionicons name="close" size={22} color={colors.textMuted} />
                        </Pressable>
                    </View>

                    <Pressable
                        onPress={onCamera}
                        disabled={!canPick}
                        style={({ pressed }) => [
                            styles.option,
                            pressed && styles.optionPressed,
                            !canPick && styles.optionDisabled,
                        ]}
                    >
                        <View style={[styles.optionIcon, { backgroundColor: '#FFF7ED' }]}>
                            <Ionicons name="camera" size={22} color={colors.orange} />
                        </View>
                        <View style={styles.optionText}>
                            <Text style={styles.optionTitle}>Prendre une photo</Text>
                            <Text style={styles.optionSubtitle}>Ouvrir l’appareil photo</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
                    </Pressable>

                    <Pressable
                        onPress={onLibrary}
                        disabled={!canPick}
                        style={({ pressed }) => [
                            styles.option,
                            pressed && styles.optionPressed,
                            !canPick && styles.optionDisabled,
                        ]}
                    >
                        <View style={[styles.optionIcon, { backgroundColor: '#EEF2FF' }]}>
                            <Ionicons name="images" size={22} color={colors.navy} />
                        </View>
                        <View style={styles.optionText}>
                            <Text style={styles.optionTitle}>Choisir dans la galerie</Text>
                            <Text style={styles.optionSubtitle}>
                                {canPick
                                    ? `Sélectionner jusqu’à ${remaining} photo${remaining > 1 ? 's' : ''}`
                                    : 'Aucune photo supplémentaire'}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
                    </Pressable>

                    <Pressable
                        onPress={onClose}
                        style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.cancelText}>Annuler</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 18,
        paddingTop: 10,
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#CBD5E1',
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#EEF2FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerText: { flex: 1 },
    title: { fontSize: 17, fontWeight: '700', color: colors.navy },
    subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
        marginBottom: 10,
    },
    optionPressed: { backgroundColor: '#EEF2FF' },
    optionDisabled: { opacity: 0.45 },
    optionIcon: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionText: { flex: 1 },
    optionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    optionSubtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

    cancelBtn: {
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 6,
    },
    cancelText: { fontSize: 15, fontWeight: '700', color: colors.navy },
    pressed: { opacity: 0.8 },
});