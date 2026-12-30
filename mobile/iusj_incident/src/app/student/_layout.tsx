import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { colors } from '@/theme/colors';

type IconName = ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, color, focused }: { name: IconName; color: string; focused: boolean }) {
    return (
        <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
            <Ionicons name={name} size={22} color={color} />
        </View>
    );
}

export default function StudentLayout() {
    const router = useRouter();

    return (
        <Tabs
            screenOptions={{
                headerStyle: { backgroundColor: colors.navy },
                headerTintColor: colors.white,
                headerTitleStyle: { fontWeight: '700', fontSize: 18 },
                headerTitleAlign: 'left',
                headerShadowVisible: false,
                tabBarActiveTintColor: colors.navyDark,
                tabBarInactiveTintColor: colors.textMuted,
                tabBarStyle: styles.tabBar,
                tabBarLabelStyle: styles.tabLabel,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Accueil',
                    headerTitle: 'IUSJC Incidents',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'home' : 'home-outline'} color={color as string} focused={focused} />
                    ),
                    headerRight: () => (
                        <Pressable
                            onPress={() => router.push('/student/notifications')}
                            style={styles.headerButton}
                            hitSlop={10}
                            accessibilityLabel="Notifications"
                        >
                            <Ionicons name="notifications-outline" size={22} color={colors.white} />
                            <View style={styles.headerDot} />
                        </Pressable>
                    ),
                }}
            />
            <Tabs.Screen
                name="incidents"
                options={{
                    title: 'Mes incidents',
                    headerTitle: 'Mes incidents',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'warning' : 'warning-outline'} color={color as string} focused={focused} />
                    ),
                    headerRight: () => (
                        <Pressable
                           onPress={() => router.push('/student/declare')}
                            style={styles.headerButton}
                            hitSlop={10}
                            accessibilityLabel="Déclarer un incident"
                        >
                            <Ionicons name="add" size={26} color={colors.white} />
                        </Pressable>
                    ),
                }}
            />
            <Tabs.Screen
                name="notifications"
                options={{
                    title: 'Notifications',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'notifications' : 'notifications-outline'} color={color as string} focused={focused} />
                    ),
                }}
            />
            <Tabs.Screen
                name="profil"
                options={{
                    title: 'Profil',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'person' : 'person-outline'} color={color as string} focused={focused} />
                    ),
                }}
            />
                        <Tabs.Screen
                name="declare"
                options={{
                    href: null,
                    headerShown: false,
                    tabBarStyle: { display: 'none' },
                }}
            />
            <Tabs.Screen
                name="confirmation"
                options={{
                    href: null,
                    headerShown: false,
                    tabBarStyle: { display: 'none' },
                }}
            />

                        <Tabs.Screen
                name="incidentDetail"
                options={{
                    href: null,
                    headerShown: false,
                    tabBarStyle: { display: 'none' },
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    iconWrap: { width: 44, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    iconWrapActive: { backgroundColor: colors.activeTabBg },
    tabBar: { height: 64, paddingTop: 6, paddingBottom: 8, backgroundColor: colors.card, borderTopColor: '#E2E8F0' },
    tabLabel: { fontSize: 11, fontWeight: '600' },
    headerButton: { marginRight: 16, padding: 4 },
    headerDot: { position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.orange },
});