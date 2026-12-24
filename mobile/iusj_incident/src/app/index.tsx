import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

interface Task {
  id: string;
  title: string;
  category: 'Travail' | 'Personnel' | 'Urgent';
  completed: boolean;
  createdAt: string;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: '1',
      title: 'Configurer le build EAS Android',
      category: 'Travail',
      completed: true,
      createdAt: 'Aujourd’hui',
    },
    {
      id: '2',
      title: 'Vérifier les captures d’écran Google Play',
      category: 'Urgent',
      completed: false,
      createdAt: 'Aujourd’hui',
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Travail' | 'Personnel' | 'Urgent'>('Personnel');
  const [filter, setFilter] = useState<'Toutes' | 'En cours' | 'Terminées'>('Toutes');

  const addTask = () => {
    if (inputText.trim() === '') {
      Alert.alert('Champ vide', 'Veuillez saisir le titre d’une tâche.');
      return;
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title: inputText.trim(),
      category: selectedCategory,
      completed: false,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setTasks([newTask, ...tasks]);
    setInputText('');
  };

  const toggleTask = (id: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'En cours') return !task.completed;
    if (filter === 'Terminées') return task.completed;
    return true;
  });

  const completedCount = tasks.filter((t) => t.completed).length;

  const getCategoryColor = (category: Task['category']) => {
    switch (category) {
      case 'Urgent':
        return '#EF4444';
      case 'Travail':
        return '#3B82F6';
      default:
        return '#10B981';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content"  />

      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Tâches</Text>
        <Text style={styles.headerSubtitle}>
          {completedCount} sur {tasks.length} terminées
        </Text>
      </View>

      {/* Formulaire d'ajout */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inputSection}
      >
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ajouter une nouvelle tâche..."
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={addTask}
          />
          <TouchableOpacity style={styles.addButton} onPress={addTask}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Sélecteur de catégorie */}
        <View style={styles.categoryRow}>
          {(['Personnel', 'Travail', 'Urgent'] as const).map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                selectedCategory === cat && {
                  backgroundColor: getCategoryColor(cat),
                  borderColor: getCategoryColor(cat),
                },
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && { color: '#FFFFFF' },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </KeyboardAvoidingView>

      {/* Filtres */}
      <View style={styles.filterRow}>
        {(['Toutes', 'En cours', 'Terminées'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Liste des tâches */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Aucune tâche dans cette catégorie.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.taskCard}>
            <TouchableOpacity
              style={styles.taskInfo}
              onPress={() => toggleTask(item.id)}
            >
              <View
                style={[
                  styles.checkbox,
                  item.completed && styles.checkboxChecked,
                ]}
              >
                {item.completed && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <View style={styles.taskTexts}>
                <Text
                  style={[
                    styles.taskTitle,
                    item.completed && styles.taskTitleCompleted,
                  ]}
                >
                  {item.title}
                </Text>
                <View style={styles.metaRow}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: getCategoryColor(item.category) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: getCategoryColor(item.category) },
                      ]}
                    >
                      {item.category}
                    </Text>
                  </View>
                  <Text style={styles.timeText}>{item.createdAt}</Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteTask(item.id)}
            >
              <Text style={styles.deleteText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  inputSection: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addButton: {
    backgroundColor: '#2563EB',
    width: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '600',
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 8,
  },
  filterTab: {
    marginRight: 20,
    paddingBottom: 10,
  },
  filterTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTextActive: {
    color: '#2563EB',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  taskInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  checkmark: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  taskTexts: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  deleteButton: {
    padding: 8,
  },
  deleteText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 15,
  },
});
