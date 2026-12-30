import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';

function buildRoomLabel(room?: string, floor?: string) {
    if (room && floor) return `la Chambre ${room} (Étage ${floor})`;
    if (room) return `la Chambre ${room}`;
    return 'votre chambre';
}

export default function ConfirmationScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ id?: string; reference?: string; room?: string; floor?: string }>();

    const id = typeof params.id === 'string' ? params.id : '';

    const reference = typeof params.reference === 'string' && params.reference
        ? params.reference
        : 'INC';
    const room = typeof params.room === 'string' ? params.room : '';
    const floor = typeof params.floor === 'string' ? params.floor : '';

    return (
        <View style={styles.screen}>
            <View style={styles.content}>
                <View style={styles.illustration}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={40} color={colors.orange} />
                    </View>
                    <Ionicons name="home" size={72} color={colors.orange} />
                </View>

                {/* <View style={styles.refPill}>
                    <Text style={styles.refText}>#{reference}</Text>
                </View> */}

                <Text style={styles.title}>Incident envoyé !</Text>
                <Text style={styles.message}>
                    Votre signalement pour {buildRoomLabel(room, floor)} a bien été enregistré et transmis à l’équipe technique.
                </Text>
            </View>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                              <Pressable
                    onPress={() => {
                        if (id) {
                            router.replace({
                                pathname: '/student/incidentDetail',
                                params: { id },
                            });
                        } else {
                            router.replace('/student/incidents');
                        }
                    }}
                    style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                    <Text style={styles.primaryText}>Suivre mon incident</Text>
                </Pressable>
                <Pressable
                    onPress={() => router.replace('/student')}
                    style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                    <Text style={styles.linkText}>Retour à l’accueil</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.card },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
    },
    illustration: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        width: 190,
        height: 160,
        borderRadius: 28,
        backgroundColor: '#F1F5F9',
    },
    checkCircle: {
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 6,
        borderColor: colors.navy,
        backgroundColor: colors.card,
        alignItems: 'center',
        justifyContent: 'center',
    },
    refPill: {
        backgroundColor: '#DCFCE7',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 5,
        marginTop: 18,
    },
    refText: { color: colors.success, fontSize: 13, fontWeight: '700' },
    title: {
        color: colors.navy,
        fontSize: 22,
        fontWeight: '700',
        marginTop: 12,
        textAlign: 'center',
    },
    message: {
        color: colors.textMuted,
        fontSize: 14,
        lineHeight: 21,
        marginTop: 10,
        textAlign: 'center',
    },
    footer: { paddingHorizontal: 20, paddingTop: 12 },
    primaryBtn: {
        height: 50,
        borderRadius: 12,
        backgroundColor: colors.orange,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryText: { color: colors.text, fontSize: 15, fontWeight: '700' },
    linkBtn: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
    linkText: { color: colors.navy, fontSize: 15, fontWeight: '700' },
    pressed: { opacity: 0.8 },
});