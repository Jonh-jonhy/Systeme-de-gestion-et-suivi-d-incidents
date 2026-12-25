import {Tabs} from 'expo-router'
import {Ionicons} from "@expo/vector-icons"

export default function RootLayout(){
    return (
        <Tabs screenOptions={{
            tabBarActiveTintColor: '#00164E'
        }}>
            <Tabs.Screen name="index" options={{
                title: 'interventions',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'construct': 'construct-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="historique" options={{
                title: 'Historique',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'time': 'time-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="notifications" options={{
                title: 'notification',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'notifications': 'notifications-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="profil" options={{
                title: 'profil',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'person': 'person-outline'} size={size} color={color as string}/>
            }}/>
        </Tabs>
    );
}