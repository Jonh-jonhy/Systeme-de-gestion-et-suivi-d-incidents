import {Tabs} from 'expo-router'
import {Ionicons} from "@expo/vector-icons"

export default function RootLayout(){
    return (
        <Tabs screenOptions={{
            tabBarActiveTintColor: '#00164E'
        }}>
            <Tabs.Screen name="index" options={{
                title: 'tableau',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'grid': 'grid-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="incidents" options={{
                title: 'incidents',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'warning': 'warning-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="intervention" options={{
                title: 'interventions',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'construct': 'construct-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="profil" options={{
                title: 'profil',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'person': 'person-outline'} size={size} color={color as string}/>
            }}/>
        </Tabs>
    );
}