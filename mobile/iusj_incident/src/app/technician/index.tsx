import { View, Text, Button } from 'react-native';
import { useAuth } from '../../context/AuthContext';

export default function Home() {
  const { user, signOut } = useAuth();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
      <Text>Espace technicien : {user?.name}</Text>
      <Button title="Se déconnecter" onPress={signOut} />
    </View>
  );
}