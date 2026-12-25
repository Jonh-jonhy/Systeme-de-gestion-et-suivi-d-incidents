import {Tabs} from 'expo-router'
import {Ionicons} from "@expo/vector-icons"

export default function RootLayout(){
    return (
        <Tabs screenOptions={{
            tabBarActiveTintColor: '#00164E'
        }}>
            <Tabs.Screen name="index" options={{
                title: 'structure',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'business': 'business-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="equipements" options={{
                title: 'equipement',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'archive': 'archive-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="utilisateurs" options={{
                title: 'utilisateurs',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'people': 'people-outline'} size={size} color={color as string}/>
            }}/>
            <Tabs.Screen name="profil" options={{
                title: 'profil',
                tabBarIcon: ({color, size, focused}) => <Ionicons name={focused ? 'person': 'person-outline'} size={size} color={color as string}/>
            }}/>
        </Tabs>
    );
}